// routes/uploads.js
const express = require("express");
const router = express.Router();
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const streamifier = require("streamifier");

// import your middleware (protect + authorizeRoles)
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// Cloudinary config (from env)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// memory storage to avoid disk usage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 }, // 200 MB
  fileFilter: (req, file, cb) => {
    const ok = file.mimetype.startsWith("image/") || file.mimetype.startsWith("video/");
    cb(ok ? null : new Error("Only images and videos allowed"), ok);
  },
});

// helper: upload buffer to cloudinary via stream
function uploadBufferToCloudinary(buffer, options = {}) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
}

/**
 * Local test path toggle:
 * - If USE_LOCAL_UPLOAD_PATH=true in .env, the route will *not* call Cloudinary.
 * - Instead it will return the pre-uploaded local sandbox path as the URL.
 * This helps in quick local testing when you want to map a local path to a URL in your tooling.
 *
 * The path below was provided from your session uploads:
 * "/mnt/data/A_digital_photograph_within_an_image_uploaded_to_C.png"
 */
const LOCAL_TEST_PATH = "/mnt/data/A_digital_photograph_within_an_image_uploaded_to_C.png";
const USE_LOCAL_UPLOAD = String(process.env.USE_LOCAL_UPLOAD_PATH || "false").toLowerCase() === "true";

/**
 * POST /api/uploads/media
 * Allowed roles: editor, admin, superadmin
 * multipart/form-data, key = files (multiple)
 */
router.post(
  "/media",
  protect,
  authorizeRoles("editor", "admin", "superadmin"),
  upload.array("files", 6),
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, message: "No files uploaded" });
      }

      const results = [];

      // If developer toggle enabled, return the local test path for each file (no Cloudinary call)
      if (USE_LOCAL_UPLOAD) {
        for (const file of req.files) {
          const isVideo = file.mimetype.startsWith("video/");
          results.push({
            kind: isVideo ? "video" : "image",
            // returning the local sandbox path (you mentioned you'll transform this to a URL)
            url: LOCAL_TEST_PATH,
            filename: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
            uploadedAt: new Date(),
            providerId: `local/${file.originalname}`,
          });
        }

        return res.json({ success: true, data: results });
      }

      // Normal (production) flow: upload each buffer to Cloudinary
      for (const file of req.files) {
        const isVideo = file.mimetype.startsWith("video/");
        const folder = (process.env.CLOUDINARY_UPLOAD_FOLDER || "way2news") + (isVideo ? "/videos" : "/images");

        const uploadOptions = {
          folder,
          resource_type: "auto", // auto = image or video
        };

        const r = await uploadBufferToCloudinary(file.buffer, uploadOptions);

        results.push({
          kind: isVideo ? "video" : "image",
          url: r.secure_url || r.url,
          filename: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          uploadedAt: new Date(),
          providerId: r.public_id, // cloudinary public id (useful for deletes/transforms)
        });
      }

      return res.json({ success: true, data: results });
    } catch (err) {
      console.error("uploads.media error:", err && err.message ? err.message : err);
      return res.status(500).json({ success: false, message: err.message || "Upload failed" });
    }
  }
);

module.exports = router;

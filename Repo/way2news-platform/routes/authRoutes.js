// routes/authRoutes.js
const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Middleware (match filename exactly)
const { protect, authorizeRoles } = require("../middleware/authmiddleware");

const router = express.Router();

/* ============================================================
   🔐 Generate JWT
============================================================ */
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
      isApproved: user.isApproved,
      isRejected: user.isRejected,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

/* ============================================================
   🟢 REGISTER USER / EDITOR (NOW WITH LOCATION OPTIONAL)
   ❌ superadmin cannot be created here
   ❌ admin cannot be created here
============================================================ */
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, location } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ message: "name, email and password are required" });
    }

    const normalizedEmail = (email || "").toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Public cannot create admins or superadmins
    if (role === "admin" || role === "superadmin") {
      return res.status(403).json({ message: "Admins or Super Admins cannot be self-created" });
    }

    const isEditor = role === "editor";

    const user = new User({
      name,
      email: normalizedEmail,
      password,
      role: role || "user",
      location: location || null,
      isApproved: isEditor ? false : true,
      isRejected: false,
    });

    await user.save();

    return res.status(201).json({
      message: isEditor ? "Editor registered successfully. Awaiting admin approval." : "User registered successfully.",
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* ============================================================
   🔑 PUBLIC LOGIN (user/editor/admin)
   ❌ SUPERADMIN CANNOT LOG IN HERE!
============================================================ */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = (email || "").toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    // ❌ Block superadmin from public login
    if (user.role === "superadmin") {
      return res.status(403).json({ message: "Super admin must login from the Admin Login Page" });
    }

    const match = await user.matchPassword(password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    const token = generateToken(user);

    return res.json({
      success: true,
      message: user.role === "editor" && !user.isApproved ? "Editor login — pending admin approval" : "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        location: user.location,
        isApproved: user.isApproved,
        isRejected: user.isRejected,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/* ============================================================
   👑 ADMIN LOGIN (admin + superadmin only)
   -> DEBUG LOGS ADDED: prints frontend payload and DB lookup
============================================================ */
router.post("/admin/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = (email || "").toLowerCase();

    // DEBUG: what frontend sent
    console.log("🔍 FRONTEND SENT:", { email, normalizedEmail });

    const user = await User.findOne({ email: normalizedEmail });

    // DEBUG: what DB returned
    console.log(
      "🔍 DB USER FOUND:",
      user
        ? {
            email: user.email,
            role: user.role,
            approved: user.isApproved,
          }
        : null
    );

    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const match = await user.matchPassword(password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    // Only admin and superadmin allowed
    if (!["admin", "superadmin"].includes(user.role)) {
      return res.status(403).json({ message: "Only admins can login from this page" });
    }

    const token = generateToken(user);

    return res.json({
      success: true,
      message: "Admin login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
      },
    });
  } catch (err) {
    console.log("🔥 ADMIN LOGIN ERROR:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

/* ============================================================
   👑 SUPERADMIN LOGIN (separate route if you want to use it)
   - Allows ONLY role === 'superadmin'
============================================================ */
router.post("/superadmin/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = (email || "").toLowerCase();

    console.log("🔍 SUPERADMIN FRONTEND SENT:", { email: normalizedEmail });

    const user = await User.findOne({ email: normalizedEmail });
    console.log("🔍 SUPERADMIN DB FOUND:", user ? { email: user.email, role: user.role } : null);

    if (!user || user.role !== "superadmin") {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const match = await user.matchPassword(password);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    const token = generateToken(user);

    return res.json({
      success: true,
      message: "Super admin login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
      },
    });
  } catch (err) {
    console.log("🔥 SUPERADMIN LOGIN ERROR:", err.message);
    return res.status(500).json({ error: err.message });
  }
});

/* ============================================================
   👑 SUPERADMIN CAN CREATE ADMINS
============================================================ */
router.post(
  "/superadmin/create-admin",
  protect,
  authorizeRoles("superadmin"),
  async (req, res) => {
    try {
      const { name, email, password, location } = req.body || {};

      if (!name || !email || !password || !location) {
        return res.status(400).json({
          message: "name, email, password, location required",
        });
      }

      const normalizedEmail = email.toLowerCase();
      const existing = await User.findOne({ email: normalizedEmail });

      if (existing) {
        return res.status(400).json({ message: "User already exists" });
      }

      const admin = new User({
        name,
        email: normalizedEmail,
        password,
        role: "admin",
        location,
        isApproved: true,
        isRejected: false,
      });

      await admin.save();

      return res.status(201).json({
        message: "Admin created successfully by Super Admin",
        admin,
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }
);

/* ============================================================
   👑 ADMIN: CREATE EDITOR (Auto-approved)
============================================================ */
router.post(
  "/admin/create-editor",
  protect,
  authorizeRoles("admin", "superadmin"),
  async (req, res) => {
    try {
      const { name, email, password, location } = req.body;

      if (!location) {
        return res.status(400).json({ message: "Location is required" });
      }

      const normalizedEmail = email.toLowerCase();
      const existing = await User.findOne({ email: normalizedEmail });

      if (existing) {
        return res.status(400).json({ message: "Editor already exists" });
      }

      const editor = new User({
        name,
        email: normalizedEmail,
        password,
        role: "editor",
        location,
        isApproved: true,
        isRejected: false,
      });

      await editor.save();

      return res.status(201).json({
        message: "Editor created successfully by admin",
        editor,
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }
);

module.exports = router;
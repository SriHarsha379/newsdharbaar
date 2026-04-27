// controllers/authController.js


const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sendSuccess = (res, payload, status = 200) => res.status(status).json({ success: true, data: payload });
const sendMessage = (res, message, status = 200) => res.status(status).json({ success: true, message });
const sendError = (res, message, status = 400) => res.status(status).json({ success: false, message });

/* ============================================================
   Generate JWT (Unified Payload)
   ============================================================ */
const generateToken = (user) => {
  const payload = {
    id: user._id,
    email: user.email,
    role: user.role,
    name: user.name,
    isApproved: !!user.isApproved,
    isRejected: !!user.isRejected,
  };

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.warn("JWT_SECRET is not set. Tokens will be signed with undefined secret.");
  }

  return jwt.sign(payload, secret || "dev-secret", { expiresIn: "30d" });
};

/* ============================================================
   REGISTER USER / EDITOR (Public)
   - Normal users auto-approved
   - Editor accounts require admin approval (isApproved: false)
   - Prevent admin creation from public route
   ============================================================ */
exports.registerUser = async (req, res) => {
  try {
    let { name, email, password, role } = req.body || {};

    if (!name || !email || !password) return sendError(res, "name, email and password are required", 400);

    email = String(email).trim().toLowerCase();
    name = String(name).trim();
    role = role ? String(role).trim() : "user";

    if (!EMAIL_RE.test(email)) return sendError(res, "Invalid email format", 400);

    // Block admin creation from public registration
    if (["admin", "superadmin"].includes(role)) {
      return sendError(res, "Admin accounts cannot be self-created", 403);
    }

    // Duplicate email
    const exists = await User.findOne({ email });
    if (exists) return sendError(res, "User already exists", 409);

    const hashedPassword = await bcrypt.hash(password, 10);
    const isEditor = role === "editor";

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      isApproved: isEditor ? false : true,
      isRejected: false,
      createdAt: new Date(),
    });

    const msg = isEditor
      ? "Editor registered successfully. Awaiting admin approval."
      : "User registered successfully.";

    return sendMessage(res, msg, 201);
  } catch (error) {
    console.error("registerUser Error:", error);
    return sendError(res, "Server error during registration", 500);
  }
};

/* ============================================================
   LOGIN USER / EDITOR (Public)
   - Blocks superadmin here (must use adminLogin)
   ============================================================ */
exports.loginUser = async (req, res) => {
  try {
    let { email, password } = req.body || {};
    if (!email || !password) return sendError(res, "Email and password are required", 400);

    email = String(email).trim().toLowerCase();

    const user = await User.findOne({ email });
    if (!user) return sendError(res, "Invalid credentials", 401);

    const match = await bcrypt.compare(password, user.password);
    if (!match) return sendError(res, "Invalid credentials", 401);

    // Prevent superadmin using public login
    if (user.role === "superadmin") {
      return sendError(res, "Super admin must login from the Admin login page", 403);
    }

    // Editor status checks
    if (user.role === "editor" && user.isRejected) {
      return sendError(res, "Your editor application was rejected by admin.", 403);
    }
    if (user.role === "editor" && !user.isApproved) {
      return sendError(res, "Your editor account is pending admin approval. Please wait.", 403);
    }

    const token = generateToken(user);

    return sendSuccess(res, {
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        isApproved: !!user.isApproved,
      },
    });
  } catch (error) {
    console.error("loginUser Error:", error);
    return sendError(res, "Server error during login", 500);
  }
};

/* ============================================================
   ADMIN LOGIN (Admin page) — allows admin + superadmin
   Use: POST /api/auth/admin/login
   ============================================================ */
exports.adminLogin = async (req, res) => {
  try {
    let { email, password } = req.body || {};
    if (!email || !password) return sendError(res, "Email and password are required", 400);

    email = String(email).trim().toLowerCase();

    const user = await User.findOne({ email });
    if (!user) return sendError(res, "Invalid credentials", 401);

    const match = await bcrypt.compare(password, user.password);
    if (!match) return sendError(res, "Invalid credentials", 401);

    // Only admin or superadmin allowed
    if (!["admin", "superadmin"].includes(user.role)) {
      return sendError(res, "Unauthorized: admin login only", 403);
    }

    // Defensive: block editor accounts here (if any)
    if (user.role === "editor") {
      if (user.isRejected) return sendError(res, "Editor application rejected", 403);
      if (!user.isApproved) return sendError(res, "Editor pending approval", 403);
    }

    const token = generateToken(user);

    return sendSuccess(res, {
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        isApproved: !!user.isApproved,
      },
    });
  } catch (error) {
    console.error("adminLogin Error:", error);
    return sendError(res, "Server error during admin login", 500);
  }
};

/* ============================================================
   GET ALL PENDING EDITORS (Admin)
   ============================================================ */
exports.getPendingEditors = async (req, res) => {
  try {
    const list = await User.find({
      role: "editor",
      isApproved: false,
      isRejected: false,
    }).select("-password -__v").lean();

    return sendSuccess(res, { pending: list });
  } catch (error) {
    console.error("getPendingEditors Error:", error);
    return sendError(res, "Failed to fetch pending editors", 500);
  }
};

/* ============================================================
   APPROVE EDITOR (Admin)
   ============================================================ */
exports.approveEditor = async (req, res) => {
  try {
    const editor = await User.findById(req.params.id);
    if (!editor) return sendError(res, "Editor not found", 404);
    if (editor.role !== "editor") return sendError(res, "User is not an editor", 400);
    if (editor.isApproved) return sendError(res, "Editor already approved", 400);

    editor.isApproved = true;
    editor.isRejected = false;
    await editor.save();

    return sendMessage(res, `${editor.email} approved successfully`, 200);
  } catch (error) {
    console.error("approveEditor Error:", error);
    return sendError(res, "Failed to approve editor", 500);
  }
};

/* ============================================================
   REJECT EDITOR (Admin)
   ============================================================ */
exports.rejectEditor = async (req, res) => {
  try {
    const editor = await User.findById(req.params.id);
    if (!editor) return sendError(res, "Editor not found", 404);
    if (editor.role !== "editor") return sendError(res, "User is not an editor", 400);

    editor.isApproved = false;
    editor.isRejected = true;
    await editor.save();

    return sendMessage(res, `${editor.email} rejected successfully`, 200);
  } catch (error) {
    console.error("rejectEditor Error:", error);
    return sendError(res, "Failed to reject editor", 500);
  }
};

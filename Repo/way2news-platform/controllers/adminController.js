// controllers/adminController.js
/**
 * Admin & Editor management controller
 * - getAllUsers
 * - getAllEditors
 * - getPendingEditors
 * - approveEditor
 * - rejectEditor
 * - createEditor
 * - createAdmin
 * - updateUserRole
 * - deleteUser
 *
 * Assumptions:
 * - req.user is populated by auth middleware and contains { _id, email, role }
 * - User model has fields: name, email, password, role, isApproved, isRejected, active, location, createdAt
 * - Activity model optional for activity logging (best-effort)
 */

const User = require("../models/User");
const Activity = require("../models/Activity"); // optional
const bcrypt = require("bcryptjs");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const send = (res, status, payload) => res.status(status).json({ success: status < 400, data: payload });

/* ==========================
   Helper: log activity (best-effort)
   ========================== */
async function logActivity(opt = {}) {
  try {
    if (!Activity) return;
    await Activity.create(opt);
  } catch (e) {
    // don't throw — best-effort
    console.warn("Activity log failed:", e?.message || e);
  }
}

/* ==========================
   1) Get all users
   ========================== */
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password -__v").lean();
    return send(res, 200, { users });
  } catch (error) {
    console.error("getAllUsers error:", error);
    return send(res, 500, { message: "Failed to fetch users" });
  }
};

/* ==========================
   2) Get all editors
   ========================== */
exports.getAllEditors = async (req, res) => {
  try {
    const editors = await User.find({ role: "editor" }).select("-password -__v").lean();
    return send(res, 200, { editors });
  } catch (error) {
    console.error("getAllEditors error:", error);
    return send(res, 500, { message: "Failed to fetch editors" });
  }
};

/* ==========================
   3) Get pending editors
   ========================== */
exports.getPendingEditors = async (req, res) => {
  try {
    const pending = await User.find({
      role: "editor",
      isApproved: false,
      isRejected: false,
    }).select("-password -__v").lean();

    return send(res, 200, { pending });
  } catch (error) {
    console.error("getPendingEditors error:", error);
    return send(res, 500, { message: "Failed to fetch pending editors" });
  }
};

/* ==========================
   4) Approve editor
   ========================== */
exports.approveEditor = async (req, res) => {
  try {
    const editor = await User.findById(req.params.id);
    if (!editor) return send(res, 404, { message: "Editor not found" });
    if (editor.role !== "editor") return send(res, 400, { message: "User is not an editor" });
    if (editor.isApproved) return send(res, 400, { message: "Editor already approved" });

    editor.isApproved = true;
    editor.isRejected = false;
    await editor.save();

    await logActivity({
      type: "editor_approved",
      message: `Editor approved: ${editor.email}`,
      user: req.user?._id,
      meta: { editorId: editor._id }
    });

    return send(res, 200, {
      message: `${editor.email} approved successfully`,
      user: {
        id: editor._id,
        name: editor.name,
        email: editor.email,
        role: editor.role,
        isApproved: editor.isApproved,
      },
    });
  } catch (error) {
    console.error("approveEditor error:", error);
    return send(res, 500, { message: "Failed to approve editor" });
  }
};

/* ==========================
   5) Reject editor
   ========================== */
exports.rejectEditor = async (req, res) => {
  try {
    const editor = await User.findById(req.params.id);
    if (!editor) return send(res, 404, { message: "Editor not found" });
    if (editor.role !== "editor") return send(res, 400, { message: "User is not an editor" });

    editor.isApproved = false;
    editor.isRejected = true;
    await editor.save();

    await logActivity({
      type: "editor_rejected",
      message: `Editor rejected: ${editor.email}`,
      user: req.user?._id,
      meta: { editorId: editor._id }
    });

    return send(res, 200, { message: `${editor.email} has been rejected` });
  } catch (error) {
    console.error("rejectEditor error:", error);
    return send(res, 500, { message: "Failed to reject editor" });
  }
};

/* ==========================
   6) Create editor (admin only) — auto-approved
   ========================== */
exports.createEditor = async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const emailRaw = req.body.email?.trim();
    const email = emailRaw?.toLowerCase();
    const password = req.body.password;

    if (!name || !email || !password) {
      return send(res, 400, { message: "All fields are required" });
    }
    if (!EMAIL_RE.test(email)) return send(res, 400, { message: "Invalid email format" });

    const existing = await User.findOne({ email });
    if (existing) return send(res, 409, { message: "Editor already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const editor = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "editor",
      isApproved: true,
      isRejected: false,
      createdAt: new Date(),
    });

    await logActivity({
      type: "editor_created",
      message: `Editor created: ${editor.email}`,
      user: req.user?._id,
      meta: { editorId: editor._id }
    });

    return send(res, 201, {
      message: "Editor created successfully",
      editor: {
        id: editor._id,
        name: editor.name,
        email: editor.email,
        role: editor.role,
        isApproved: true,
      },
    });
  } catch (error) {
    console.error("createEditor error:", error);
    if (error.code === 11000) return send(res, 409, { message: "Duplicate email" });
    return send(res, 500, { message: "Failed to create editor" });
  }
};

/* ==========================
   7) Create admin (superadmin only)
   ========================== */
exports.createAdmin = async (req, res) => {
  try {
    console.log("createAdmin called by:", req.user?.email || "unknown");

    const name = req.body.name?.trim();
    const emailRaw = req.body.email?.trim();
    const email = emailRaw?.toLowerCase();
    const password = req.body.password;
    const location = req.body.location?.trim() || "N/A";
    const role = req.body.role === "superadmin" ? "superadmin" : "admin";
    const active = typeof req.body.active === "boolean" ? req.body.active : true;

    if (!name || !email || !password) {
      return send(res, 400, { message: "name, email and password are required" });
    }
    if (!EMAIL_RE.test(email)) return send(res, 400, { message: "Invalid email format" });

    // Only superadmin can create superadmin
    if (role === "superadmin" && req.user?.role !== "superadmin") {
      return send(res, 403, { message: "Only superadmin can create another superadmin" });
    }

    const existing = await User.findOne({ email });
    if (existing) return send(res, 409, { message: "User with this email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const payload = {
      name,
      email,
      password: hashedPassword,
      location,
      role,
      active,
      createdAt: new Date(),
    };

    const admin = await User.create(payload);

    await logActivity({
      type: "admin_created",
      message: `Admin created: ${admin.email}`,
      user: req.user?._id,
      meta: { adminId: admin._id }
    });

    const adminSafe = admin.toObject();
    delete adminSafe.password;
    delete adminSafe.__v;

    return send(res, 201, { admin: adminSafe });
  } catch (err) {
    console.error("createAdmin error:", err);
    if (err.name === "ValidationError") return send(res, 400, { message: err.message, errors: err.errors });
    if (err.code === 11000) return send(res, 409, { message: "Duplicate key", keyValue: err.keyValue });
    return send(res, 500, { message: "Internal Server Error" });
  }
};

/* ==========================
   8) Update user role
   ========================== */
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!role) return send(res, 400, { message: "Role is required" });

    const user = await User.findById(req.params.id);
    if (!user) return send(res, 404, { message: "User not found" });

    // Prevent self-demotion
    if (user._id.toString() === req.user._id.toString() && role !== "admin") {
      return send(res, 400, { message: "Admin cannot demote themselves" });
    }

    // If trying to promote to superadmin, require actor to be superadmin
    if (role === "superadmin" && req.user?.role !== "superadmin") {
      return send(res, 403, { message: "Only superadmin can assign superadmin role" });
    }

    user.role = role;
    await user.save();

    await logActivity({
      type: "role_updated",
      message: `Role updated to ${user.role} for ${user.email}`,
      user: req.user?._id,
      meta: { userId: user._id }
    });

    return send(res, 200, { message: `Role updated to ${user.role} for ${user.email}` });
  } catch (error) {
    console.error("updateUserRole error:", error);
    return send(res, 500, { message: "Failed to update role" });
  }
};

/* ==========================
   9) Delete user
   ========================== */
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return send(res, 404, { message: "User not found" });

    await logActivity({
      type: "user_deleted",
      message: `User deleted: ${user.email}`,
      user: req.user?._id,
      meta: { userId: user._id }
    });

    return send(res, 200, { message: `${user.email} deleted successfully` });
  } catch (error) {
    console.error("deleteUser error:", error);
    return send(res, 500, { message: "Failed to delete user" });
  }
};

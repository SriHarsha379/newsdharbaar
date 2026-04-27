// controllers/superAdminController.js
/**
 * Super Admin controller
 * - listAdmins
 * - createAdmin
 * - updateAdmin
 * - deleteAdmin
 *
 * Assumptions:
 * - req.user is available (authenticated) and contains { _id, role }
 * - User model has fields: name, email, password, role, active, location, createdAt
 * - Activity model is optional (best-effort logging)
 *
 * Usage (example routes):
 *   router.get("/api/admins", authMiddleware, superAdminController.listAdmins);
 *   router.post("/api/admins", authMiddleware, superAdminController.createAdmin);
 *   router.put("/api/admins/:id", authMiddleware, superAdminController.updateAdmin);
 *   router.delete("/api/admins/:id", authMiddleware, superAdminController.deleteAdmin);
 */

const User = require("../models/User");
const Activity = require("../models/Activity"); // optional but recommended
const bcrypt = require("bcryptjs");

// simple email regex (good enough for validation here)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const send = (res, status, payload) => res.status(status).json({ success: status < 400, data: payload });

/**
 * GET /api/admins
 * Returns list of admin & superadmin users (without password).
 * Query params (optional): ?role=admin|superadmin
 */
exports.listAdmins = async (req, res) => {
  try {
    const roleFilter = req.query.role ? String(req.query.role) : null;
    const roles = roleFilter ? [roleFilter] : ["admin", "superadmin"];

    const admins = await User.find({ role: { $in: roles } })
      .select("-password -__v")
      .lean();

    return send(res, 200, admins);
  } catch (err) {
    console.error("listAdmins error:", err);
    return send(res, 500, { message: err.message || "Server error" });
  }
};

/**
 * POST /api/admins
 * body: { name, email, password, location?, generatePassword?: boolean, role?: "admin"|"superadmin" }
 * - Only authenticated users allowed (this endpoint should be protected by auth middleware + role check)
 * - Returns created admin (no password) and rawPassword if generated.
 */
exports.createAdmin = async (req, res) => {
  try {
    const body = req.body || {};

    const name = (body.name || "").toString().trim();
    const email = (body.email || "").toString().trim().toLowerCase();
    const password = body.password ? String(body.password) : "";
    const location = (body.location ?? "N/A").toString().trim() || "N/A";
    const role = body.role === "superadmin" ? "superadmin" : "admin"; // sanitize role
    const active = typeof body.active === "boolean" ? body.active : true;
    const generatePassword = !!body.generatePassword;

    console.log("createAdmin called. actor:", req.user?.email || "unknown", "body:", { name, email, role, active });

    // Basic validations
    if (!name) return send(res, 400, { message: "Name is required" });
    if (!email) return send(res, 400, { message: "Email is required" });
    if (!EMAIL_RE.test(email)) return send(res, 400, { message: "Invalid email format" });
    if (!password && !generatePassword) return send(res, 400, { message: "Password is required or set generatePassword flag" });

    // Prevent non-superadmin from creating superadmin
    if (role === "superadmin" && req.user?.role !== "superadmin") {
      return send(res, 403, { message: "Only superadmin can create another superadmin" });
    }

    // Duplicate check
    const existing = await User.findOne({ email });
    if (existing) return send(res, 409, { message: "User with this email already exists" });

    // create or generate password
    let rawPassword = password;
    if (!rawPassword && generatePassword) {
      const rand = Math.random().toString(36).slice(-8);
      rawPassword = `${rand}A1!`;
    }

    // hash password
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(rawPassword, salt);

    const payload = {
      name,
      email,
      password: hashed,
      location,
      role,
      active,
      createdAt: new Date(),
    };

    const newUser = new User(payload);
    await newUser.save();

    // best-effort activity log
    try {
      await Activity.create({
        type: "admin_created",
        message: `Admin created: ${newUser.email}`,
        user: req.user?._id,
        meta: { adminId: newUser._id }
      });
    } catch (e) {
      console.warn("Activity logging failed:", e.message || e);
    }

    const resp = {
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      active: newUser.active,
      location: newUser.location,
      createdAt: newUser.createdAt
    };

    return send(res, 201, { admin: resp, rawPassword: (body.generatePassword ? rawPassword : undefined) });
  } catch (err) {
    console.error("createAdmin error:", err);

    if (err.name === "ValidationError") {
      return res.status(400).json({ success: false, data: { message: err.message, errors: err.errors } });
    }

    if (err.code === 11000) {
      return res.status(409).json({ success: false, data: { message: "Duplicate key", keyValue: err.keyValue } });
    }

    return send(res, 500, { message: err.message || "Internal Server Error" });
  }
};

/**
 * PUT /api/admins/:id
 * body: { name?, email?, active?, location?, role? }
 * - Protect editing of superadmin: only superadmin can change another superadmin or assign role=superadmin
 */
exports.updateAdmin = async (req, res) => {
  try {
    const id = req.params.id;
    const { name, email, active, location, role } = req.body || {};

    const admin = await User.findById(id);
    if (!admin) return send(res, 404, { message: "Admin not found" });

    // Protect superadmin modification: require superadmin to modify another superadmin
    if (admin.role === "superadmin" && req.user?.role !== "superadmin") {
      return send(res, 403, { message: "Not allowed to modify a superadmin" });
    }

    // Prevent non-superadmin from promoting to superadmin
    if (role === "superadmin" && req.user?.role !== "superadmin") {
      return send(res, 403, { message: "Not allowed to assign superadmin role" });
    }

    if (name !== undefined) admin.name = String(name).trim();
    if (email !== undefined) {
      const e = String(email).trim().toLowerCase();
      if (!EMAIL_RE.test(e)) return send(res, 400, { message: "Invalid email format" });
      admin.email = e;
    }
    if (typeof active === "boolean") admin.active = active;
    if (location !== undefined) admin.location = String(location);
    if (role !== undefined) admin.role = role === "superadmin" ? "superadmin" : "admin";

    await admin.save();

    try {
      await Activity.create({
        type: "admin_updated",
        message: `Admin updated: ${admin.email}`,
        user: req.user?._id,
        meta: { adminId: admin._id }
      });
    } catch (e) {
      console.warn("Activity log failed:", e.message || e);
    }

    return send(res, 200, { admin: { _id: admin._id, name: admin.name, email: admin.email, role: admin.role, active: admin.active, location: admin.location } });
  } catch (err) {
    console.error("updateAdmin error:", err);
    return send(res, 500, { message: err.message || "Server error" });
  }
};

/**
 * DELETE /api/admins/:id
 * - Cannot delete a superadmin via this endpoint.
 */
exports.deleteAdmin = async (req, res) => {
  try {
    const id = req.params.id;
    const admin = await User.findById(id);
    if (!admin) return send(res, 404, { message: "Admin not found" });

    if (admin.role === "superadmin") {
      return send(res, 403, { message: "Cannot delete a superadmin" });
    }

    await User.findByIdAndDelete(id);

    try {
      await Activity.create({
        type: "admin_deleted",
        message: `Admin deleted: ${admin.email}`,
        user: req.user?._id,
        meta: { adminId: id }
      });
    } catch (e) {
      console.warn("Activity log failed:", e.message || e);
    }

    return send(res, 200, { message: "Admin deleted" });
  } catch (err) {
    console.error("deleteAdmin error:", err);
    return send(res, 500, { message: err.message || "Server error" });
  }
};

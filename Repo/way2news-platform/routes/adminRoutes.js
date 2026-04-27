// routes/admin.js
const express = require("express");
const router = express.Router();

const User = require("../models/User");
const News = require("../models/News"); // ✅ NEW: to count articles
const bcrypt = require("bcryptjs");
// NOTE: match the actual middleware filename (case-sensitive)
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

// Controller for other superadmin admin-management actions (list/update/delete)
const superAdminController = require("../controllers/superAdminController");

/* =====================================================
   📍 1️⃣ Fetch Pending Editors (Admin + SuperAdmin)
===================================================== */
router.get(
  "/pending-editors",
  protect,
  authorize("admin", "superadmin"),
  async (req, res) => {
    try {
      const pendingEditors = await User.find({
        role: "editor",
        isApproved: false,
        isRejected: { $ne: true },
      }).select("-password");

      res.status(200).json(pendingEditors);
    } catch (err) {
      console.error("❌ Error fetching pending editors:", err);
      res.status(500).json({ error: "Failed to fetch pending editors." });
    }
  }
);

/* =====================================================
   📍 2️⃣ Approve or Re-Approve Editor (Admin + SuperAdmin)
===================================================== */
router.put(
  "/approve-editor/:id",
  protect,
  authorize("admin", "superadmin"),
  async (req, res) => {
    try {
      const editor = await User.findById(req.params.id);
      if (!editor) {
        return res.status(404).json({ error: "Editor not found." });
      }

      editor.isApproved = true;
      editor.isRejected = false;

      await editor.save();

      res
        .status(200)
        .json({ message: "✅ Editor approved (or re-approved) successfully." });
    } catch (err) {
      console.error("❌ Error approving editor:", err);
      res.status(500).json({ error: "Failed to approve editor." });
    }
  }
);

/* =====================================================
   📍 3️⃣ Reject Editor Request (Admin + SuperAdmin)
===================================================== */
router.delete(
  "/cancel-editor/:id",
  protect,
  authorize("admin", "superadmin"),
  async (req, res) => {
    try {
      const editor = await User.findById(req.params.id);
      if (!editor) {
        return res.status(404).json({ error: "Editor not found." });
      }

      editor.isApproved = false;
      editor.isRejected = true;

      await editor.save();

      res
        .status(200)
        .json({ message: "❌ Editor request rejected (soft deleted)." });
    } catch (err) {
      console.error("❌ Error rejecting editor:", err);
      res.status(500).json({ error: "Failed to reject editor." });
    }
  }
);

/* =====================================================
   📍 4️⃣ Fetch All Users (Admin + SuperAdmin)
===================================================== */
router.get(
  "/all-users",
  protect,
  authorize("admin", "superadmin"),
  async (req, res) => {
    try {
      const users = await User.find({ role: "user" }).select("-password");
      res.status(200).json(users);
    } catch (err) {
      console.error("❌ Error fetching users:", err);
      res.status(500).json({ error: "Failed to fetch users." });
    }
  }
);

/* =====================================================
   📍 5️⃣ Fetch All Editors (Admin + SuperAdmin)
===================================================== */
router.get(
  "/all-editors",
  protect,
  authorize("admin", "superadmin"),
  async (req, res) => {
    try {
      const editors = await User.find({ role: "editor" }).select("-password");
      res.status(200).json(editors);
    } catch (err) {
      console.error("❌ Error fetching editors:", err);
      res.status(500).json({ error: "Failed to fetch editors." });
    }
  }
);

/* =====================================================
   📍 6️⃣ Approved Editors Only (Admin + SuperAdmin)
===================================================== */
router.get(
  "/approved-editors",
  protect,
  authorize("admin", "superadmin"),
  async (req, res) => {
    try {
      const approved = await User.find({
        role: "editor",
        $or: [{ isApproved: true }, { isApproved: true, isRejected: false }],
      }).select("-password");

      res.status(200).json(approved);
    } catch (err) {
      console.error("❌ Error fetching approved editors:", err);
      res.status(500).json({ error: "Failed to fetch approved editors." });
    }
  }
);

/* =====================================================
   📍 7️⃣ Rejected Editors (Admin + SuperAdmin)
===================================================== */
router.get(
  "/rejected-editors",
  protect,
  authorize("admin", "superadmin"),
  async (req, res) => {
    try {
      const rejected = await User.find({
        role: "editor",
        isRejected: true,
        isApproved: false,
      }).select("-password");

      res.status(200).json(rejected);
    } catch (err) {
      console.error("❌ Error fetching rejected editors:", err);
      res.status(500).json({ error: "Failed to fetch rejected editors." });
    }
  }
);

/* =====================================================
   📍 8️⃣ Delete User/Editor Permanently (Admin + SuperAdmin)
===================================================== */
router.delete(
  "/delete-user/:id",
  protect,
  authorize("admin", "superadmin"),
  async (req, res) => {
    try {
      const deletedUser = await User.findByIdAndDelete(req.params.id);

      if (!deletedUser) {
        return res.status(404).json({ error: "User not found." });
      }

      res.status(200).json({ message: "🗑️ Account permanently deleted." });
    } catch (err) {
      console.error("❌ Error deleting user:", err);
      res.status(500).json({ error: "Failed to delete user." });
    }
  }
);

/* =====================================================
   📍 9️⃣ Editors Status Summary (Admin + SuperAdmin)
===================================================== */
router.get(
  "/editor-summary",
  protect,
  authorize("admin", "superadmin"),
  async (req, res) => {
    try {
      const total = await User.countDocuments({ role: "editor" });
      const pending = await User.countDocuments({
        role: "editor",
        isApproved: false,
        isRejected: { $ne: true },
      });
      const approved = await User.countDocuments({
        role: "editor",
        isApproved: true,
      });
      const rejected = await User.countDocuments({
        role: "editor",
        isRejected: true,
      });

      res.status(200).json({
        total,
        pending,
        approved,
        rejected,
      });
    } catch (err) {
      console.error("❌ Error fetching summary:", err);
      res.status(500).json({ error: "Failed to fetch summary." });
    }
  }
);

/* =====================================================
   📊 🔟 Metrics for dashboards (Admin + SuperAdmin)
   GET /api/admin/metrics
===================================================== */
router.get(
  "/metrics",
  protect,
  authorize("admin", "superadmin"),
  async (req, res) => {
    try {
      const usersTotal = await User.countDocuments({});
      const usersActive = await User.countDocuments({ active: true });

      const editorsPending = await User.countDocuments({
        role: "editor",
        isApproved: false,
        isRejected: { $ne: true },
      });

      const articlesTotal = await News.countDocuments({});

      return res.status(200).json({
        usersTotal,
        usersActive,
        editorsPending,
        articlesTotal,
      });
    } catch (err) {
      console.error("❌ Error fetching admin metrics:", err);
      return res
        .status(500)
        .json({ error: "Failed to fetch admin dashboard metrics." });
    }
  }
);

/* =====================================================
   🔐 Superadmin: Manage Admins (list / create / update / delete)
   Only accessible to users with role "superadmin"
===================================================== */

// List all admins (superadmin only)
router.get(
  "/admins",
  protect,
  authorize("superadmin"),
  superAdminController.listAdmins
);

// Create a new admin — defensive hashing here to guarantee bcrypt storage
router.post(
  "/admins",
  protect,
  authorize("superadmin"),
  async (req, res) => {
    try {
      const { name, email, password, location } = req.body || {};

      if (!name || !email || !password) {
        return res
          .status(400)
          .json({ message: "name, email and password required" });
      }

      const normalizedEmail = (email || "").toLowerCase();
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing)
        return res.status(400).json({ message: "User already exists" });

      // Explicitly hash password to be defensive (ensures hashed password even if hooks are bypassed)
      const hashed = await bcrypt.hash(password, 10);

      const admin = new User({
        name,
        email: normalizedEmail,
        password: hashed,
        role: "admin",
        location: location || null,
        isApproved: true,
        isRejected: false,
      });

      await admin.save();

      return res.status(201).json({
        message: "Admin created successfully by Super Admin",
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          location: admin.location,
        },
      });
    } catch (err) {
      console.error("create-admin error:", err);
      return res.status(500).json({ error: err.message });
    }
  }
);

// Update admin (name, email, active)
router.put(
  "/admins/:id",
  protect,
  authorize("superadmin"),
  superAdminController.updateAdmin
);

// Delete admin (permanent) — cannot delete superadmin via controller logic
router.delete(
  "/admins/:id",
  protect,
  authorize("superadmin"),
  superAdminController.deleteAdmin
);

module.exports = router;

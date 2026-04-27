const express = require("express");
const router = express.Router();

// 📦 Middleware
const upload = require("../middleware/upload");

// 🔐 Auth middleware (use ONE consistently)
const { protect } = require("../middleware/authMiddleware");

// 🎮 Controllers
const {
  getProfile,
  updateProfile,
  deactivateAccount,
  deleteAccount,
  changePassword,
   getUserActivity,
  // 🔑 Handles current + new + confirm password
} = require("../controllers/userController");

/* ============================================================
   👤 USER PROFILE ROUTES
============================================================ */

/**
 * @route   GET /api/user/profile
 * @desc    Get logged-in user's profile
 * @access  Private
 */
router.get("/profile", protect, getProfile);

/**
 * @route   PUT /api/user/profile
 * @desc    Update user profile (name, avatar, language, DOB)
 * @access  Private
 */
router.put(
  "/profile",
  protect,
  upload.single("avatar"), // 📸 Profile image upload
  updateProfile
);

/* ============================================================
   🔐 PASSWORD MANAGEMENT
============================================================ */

/**
 * @route   PUT /api/user/change-password
 * @desc    Change password (current + new + confirm)
 * @access  Private
 *
 * Expected body:
 * {
 *   currentPassword,
 *   newPassword,
 *   confirmPassword
 * }
 */
router.put(
  "/change-password",
  protect,
  changePassword
);

/* ============================================================
   ⚠️ ACCOUNT ACTIONS
============================================================ */

/**
 * @route   PATCH /api/user/deactivate
 * @desc    Temporarily deactivate account
 * @access  Private
 */
router.patch("/deactivate", protect, deactivateAccount);

/**
 * @route   DELETE /api/user/delete
 * @desc    Permanently delete account
 * @access  Private
 */
router.delete("/delete", protect, deleteAccount);
router.get("/activity", protect, getUserActivity);


module.exports = router;

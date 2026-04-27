const User = require("../models/User");
const bcrypt = require("bcryptjs");
//const cloudinary = require("../scripts/check-cloudinary");


/* =============================
   👤 GET PROFILE
============================= */
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch profile" });
  }
};

/* =============================
   ✏️ UPDATE PROFILE
============================= */
exports.updateProfile = async (req, res) => {
  try {
    const { name, dateOfBirth, gender } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Update basic fields
    if (name) user.name = name;
    if (dateOfBirth) user.dateOfBirth = dateOfBirth;
    if (gender) user.gender = gender;

    // 📸 Avatar upload (Cloudinary)
    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: "avatars",
      });
      user.avatar = result.secure_url;
    }

    await user.save();
    res.json({ message: "Profile updated successfully", user });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({ message: "Profile update failed" });
  }
};

/* =============================
   ⏸️ DEACTIVATE ACCOUNT
============================= */
exports.deactivateAccount = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { isActive: false });
    res.json({ message: "Account deactivated successfully" });
  } catch (err) {
    res.status(500).json({ message: "Account deactivation failed" });
  }
};

/* =============================
   ❌ DELETE ACCOUNT
============================= */
exports.deleteAccount = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.user.id);
    res.json({ message: "Account deleted permanently" });
  } catch (err) {
    res.status(500).json({ message: "Account deletion failed" });
  }
};

/* ==================================
   🔐 CHANGE PASSWORD (WITH CONFIRM)
================================== */
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    /* 1️⃣ Validate input */
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: "Current, new, and confirm passwords are required",
      });
    }

    /* 2️⃣ Check new & confirm password match */
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: "New password and confirm password do not match",
      });
    }

    /* 3️⃣ Find logged-in user */
    const user = await User.findById(req.user.id).select("+password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    /* 4️⃣ Verify current password */
    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect",
      });
    }

    /* 5️⃣ Set new password
       ❗ DO NOT HASH HERE
       ✔ Pre-save hook will hash it
    */
    user.password = newPassword;

    /* 6️⃣ Save user */
    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({ message: "Password update failed" });
  }
  
};
exports.getUserActivity = async (req, res) => {
  res.json({
    reads: 0,
    likes: 0,
    comments: 0,
  });
};


require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");
const bcrypt = require("bcryptjs");

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    const email = "admin1@example.com";

    const existing = await User.findOne({ email });
    if (existing) {
      console.log("⚠️ Admin already exists");
      process.exit(0);
    }

    const hashed = await bcrypt.hash("Admin@123", 10);

    const admin = new User({
      name: "Admin1",
      email,
      password: hashed, // ✔ Correct hashed password
      role: "admin",
      isApproved: true
    });

    await admin.save();
    console.log("🎉 Admin created successfully!");
    console.log("📧 Email:", admin.email);
    console.log("🔑 Password:", "Admin@123");
    process.exit(0);
  } catch (err) {
    console.error("💥 Error:", err);
    process.exit(1);
  }
})();

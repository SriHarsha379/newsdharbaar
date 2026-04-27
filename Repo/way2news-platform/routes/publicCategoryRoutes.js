const express = require("express");
const router = express.Router();
const Category = require("../models/Category");

/* ============================================================
   🌍 PUBLIC: Fetch All Categories
============================================================ */
router.get("/", async (req, res) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 });
    res.json(categories);
  } catch (err) {
    console.error("❌ Error loading categories:", err.message);
    res.status(500).json({ message: "Failed to load categories" });
  }
});

module.exports = router;

// src/routes/languages.js
const express = require("express");
const router = express.Router();
const Language = require("../models/Language");

// GET /api/languages
router.get("/", async (req, res) => {
  try {
    const langs = await Language.find({}).sort({ name: 1 }).lean();
    res.json({ success: true, data: langs });
  } catch (err) {
    console.error("Failed to fetch languages:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;

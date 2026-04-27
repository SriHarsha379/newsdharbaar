// routes/adminLanguageRoutes.js
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const Language = require("../models/Language");

/* ============================================================
   🌐 CREATE LANGUAGE (Admin)
============================================================ */
router.post("/", protect, authorize("admin"), async (req, res) => {
  try {
    const { name, code } = req.body;

    if (!name || !code) {
      return res.status(400).json({ error: "Name and code are required" });
    }

    const exists = await Language.findOne({ code });
    if (exists) {
      return res.status(400).json({ error: "Language already exists" });
    }

    const lang = await Language.create({ name, code });

    res.status(201).json({
      message: "✅ Language created",
      lang,
    });
  } catch (err) {
    console.error("❌ Error creating language:", err);
    res.status(500).json({ error: "Failed to create language" });
  }
});

/* ============================================================
   🌐 GET ALL LANGUAGES (Admin)
============================================================ */
router.get("/", protect, authorize("admin"), async (req, res) => {
  try {
    const languages = await Language.find().sort({ createdAt: -1 });
    res.json(languages);
  } catch (err) {
    console.error("❌ Error fetching languages:", err);
    res.status(500).json({ error: "Failed to fetch languages" });
  }
});

/* ============================================================
   🌐 UPDATE LANGUAGE
============================================================ */
router.put("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const lang = await Language.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    if (!lang) {
      return res.status(404).json({ error: "Language not found" });
    }

    res.json({
      message: "✅ Language updated",
      lang,
    });
  } catch (err) {
    console.error("❌ Error updating language:", err);
    res.status(500).json({ error: "Failed to update language" });
  }
});

/* ============================================================
   🌐 DELETE LANGUAGE
============================================================ */
router.delete("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const lang = await Language.findByIdAndDelete(req.params.id);

    if (!lang) {
      return res.status(404).json({ error: "Language not found" });
    }

    res.json({ message: "🗑️ Language deleted" });
  } catch (err) {
    console.error("❌ Error deleting language:", err);
    res.status(500).json({ error: "Failed to delete language" });
  }
});

module.exports = router;

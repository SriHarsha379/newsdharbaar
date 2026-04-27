// routes/adminCategoryRoutes.js
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Category = require("../models/Category");
const News = require("../models/News");
const { protect, authorizeRoles } = require("../middleware/authmiddleware");

/* ============================================================
   📥 Create New Category (Admin Only)
   - use nameLower for duplicate checks
============================================================ */
router.post("/", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const { name, description, status } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: "Category name required" });
    }

    const trimmed = String(name).trim();
    const nameLower = trimmed.toLowerCase();

    // duplicate check
    const existing = await Category.findOne({ nameLower });
    if (existing) {
      return res.status(400).json({ success: false, message: "Category already exists" });
    }

    // create with nameLower included to satisfy model validation
    const category = await Category.create({
      name: trimmed,
      nameLower,                     // <-- IMPORTANT: keep synced with name
      description: description || "",
      status: status || "active",
    });

    return res.status(201).json({
      success: true,
      message: "Category created",
      data: category,
    });
  } catch (err) {
    console.error("❌ Error creating category:", err);
    if (err.code === 11000 && (err.keyValue?.nameLower || err.keyPattern?.nameLower)) {
      return res.status(400).json({ success: false, message: "Category already exists" });
    }
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ============================================================
   📜 Get All Categories (Admin Only)
   - supports ?q= & ?status=
============================================================ */
router.get("/", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const { q, status } = req.query;
    const filter = {};
    if (typeof status !== "undefined") filter.status = status;
    if (q && String(q).trim()) {
      const qtrim = String(q).trim().toLowerCase();
      filter.nameLower = { $regex: qtrim };
    }

    const categories = await Category.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (err) {
    console.error("❌ Error fetching categories:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ============================================================
   ✏️ Update Category (Admin Only)
   - case-insensitive duplicate check via nameLower
   - pre('findOneAndUpdate') in model keeps nameLower synced
============================================================ */
router.put("/:id", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const { name, description, status } = req.body;
    const id = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid category id" });
    }

    const updatePayload = {};
    if (typeof name !== "undefined") {
      const trimmed = String(name).trim();
      if (!trimmed) {
        return res.status(400).json({ success: false, message: "Category name cannot be empty" });
      }

      // check duplicate using nameLower
      const dup = await Category.findOne({
        _id: { $ne: id },
        nameLower: trimmed.toLowerCase(),
      });
      if (dup) return res.status(400).json({ success: false, message: "Another category with same name exists" });

      updatePayload.name = trimmed;
      // nameLower will be set by schema pre('findOneAndUpdate') if model handles it,
      // but we can also set it here to be safe:
      updatePayload.nameLower = trimmed.toLowerCase();
    }

    if (typeof description !== "undefined") updatePayload.description = description;
    if (typeof status !== "undefined") updatePayload.status = status;

    const updated = await Category.findByIdAndUpdate(id, updatePayload, { new: true });

    if (!updated) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    return res.json({
      success: true,
      message: "Category updated",
      data: updated,
    });
  } catch (err) {
    console.error("❌ Error updating category:", err);
    if (err.code === 11000 && (err.keyValue?.nameLower || err.keyPattern?.nameLower)) {
      return res.status(400).json({ success: false, message: "Another category with same name exists" });
    }
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ============================================================
   🗑️ Delete Category (Admin Only)
   - Prevent delete if any News references this category (by id, name, nameLower)
============================================================ */
router.delete("/:id", protect, authorizeRoles("admin"), async (req, res) => {
  try {
    const id = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid category id" });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    const orChecks = [{ category: category._id }, { category: category.name }];
    if (category.nameLower) orChecks.push({ category: category.nameLower });

    const total = await News.countDocuments({ $or: orChecks });

    if (total > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category. ${total} news item(s) are using this category.`,
      });
    }

    await Category.findByIdAndDelete(id);

    return res.json({
      success: true,
      message: "Category deleted",
    });
  } catch (err) {
    console.error("❌ Error deleting category:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;

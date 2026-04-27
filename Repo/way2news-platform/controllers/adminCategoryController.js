// controllers/adminCategoryController.js
const mongoose = require("mongoose");
const Category = require("../models/Category");
const News = require("../models/News");

/**
 * Minimal response helper to match your style
 */
const send = (res, status, payload) => res.status(status).json(payload);

/**
 * Helper: normalize a category name for storage/compare
 */
const normalizeName = (name) => (typeof name === "string" ? name.trim() : name);

/**
 * GET /api/admin/categories
 * Optional query params: ?q=searchText  ?status=active|inactive
 */
exports.getCategories = async (req, res) => {
  try {
    const { q, status } = req.query;
    const filter = {};

    if (typeof status !== "undefined") filter.status = status;

    if (q && String(q).trim()) {
      const qtrim = String(q).trim().toLowerCase();
      // search against nameLower for fast, case-insensitive search
      filter.nameLower = { $regex: qtrim };
    }

    const categories = await Category.find(filter).sort({ createdAt: -1 });
    return send(res, 200, { success: true, categories });
  } catch (err) {
    console.error("Get Categories Error:", err);
    return send(res, 500, { success: false, message: "Failed to fetch categories" });
  }
};

/**
 * POST /api/admin/categories
 */
exports.createCategory = async (req, res) => {
  try {
    const rawName = req.body.name;
    const name = normalizeName(rawName);
    const description = req.body.description || "";
    const status = req.body.status || "active";

    if (!name) return send(res, 400, { success: false, message: "Category name is required" });

    const nameLower = name.toLowerCase();

    // Case-insensitive duplicate check using nameLower
    const exists = await Category.findOne({ nameLower });
    if (exists) return send(res, 400, { success: false, message: "Category already exists" });

    const cat = await Category.create({ name, description, status });
    return send(res, 201, { success: true, message: "Category created", category: cat });
  } catch (err) {
    console.error("Create Category Error:", err);

    // duplicate-key race-condition (unique index on nameLower)
    if (err.code === 11000 && (err.keyValue?.nameLower || err.keyPattern?.nameLower)) {
      return send(res, 400, { success: false, message: "Category already exists" });
    }

    return send(res, 500, { success: false, message: "Failed to create category" });
  }
};

/**
 * PUT /api/admin/categories/:id
 */
exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return send(res, 400, { success: false, message: "Invalid category id" });
    }

    const { name: rawName, description, status } = req.body;
    const name = typeof rawName !== "undefined" ? normalizeName(rawName) : undefined;

    const category = await Category.findById(id);
    if (!category) return send(res, 404, { success: false, message: "Category not found" });

    // If name provided and changed, ensure no other category has same nameLower
    if (typeof name !== "undefined" && name !== category.name) {
      if (!name) return send(res, 400, { success: false, message: "Category name cannot be empty" });

      const dup = await Category.findOne({
        _id: { $ne: id },
        nameLower: name.toLowerCase(),
      });

      if (dup) return send(res, 400, { success: false, message: "Another category with same name exists" });

      category.name = name;
      // nameLower will be synchronized by pre-save hook in model
    }

    if (typeof description !== "undefined") category.description = description;
    if (typeof status !== "undefined") category.status = status;

    await category.save();
    return send(res, 200, { success: true, message: "Category updated", category });
  } catch (err) {
    console.error("Update Category Error:", err);

    if (err.code === 11000 && (err.keyValue?.nameLower || err.keyPattern?.nameLower)) {
      return send(res, 400, { success: false, message: "Another category with same name exists" });
    }

    return send(res, 500, { success: false, message: "Failed to update category" });
  }
};

/**
 * DELETE /api/admin/categories/:id
 *
 * Defensive: block delete if any News references this category (string or ObjectId)
 */
exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return send(res, 400, { success: false, message: "Invalid category id" });
    }

    const category = await Category.findById(id);
    if (!category) return send(res, 404, { success: false, message: "Category not found" });

    // Count news that reference this category by:
    // - ObjectId reference (category: <ObjectId>)
    // - legacy string equal to category.name
    // - legacy lowercase string equal to category.nameLower
    const orChecks = [
      { category: category._id },
      { category: category.name },
    ];

    if (category.nameLower) {
      orChecks.push({ category: category.nameLower });
    }

    const total = await News.countDocuments({ $or: orChecks });

    if (total > 0) {
      return send(res, 400, {
        success: false,
        message: `Cannot delete category. ${total} news item(s) are using this category. Reassign or delete them first.`,
      });
    }

    await category.deleteOne();
    return send(res, 200, { success: true, message: "Category deleted" });
  } catch (err) {
    console.error("Delete Category Error:", err);
    return send(res, 500, { success: false, message: "Failed to delete category" });
  }
};

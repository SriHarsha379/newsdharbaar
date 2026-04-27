const express = require("express");
const router = express.Router();

const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const {
  createArticle,
  updateArticle,
  deleteArticle,
  getMyArticles,
} = require("../controllers/editorController");

/* ============================================================
   📝 EDITOR ROUTES (Editor + Admin)
   - Create article
   - Update article
   - Delete article
   - View own articles
============================================================ */

// ➕ Create Article
router.post(
  "/articles",
  protect,
  authorizeRoles("editor", "admin"),
  createArticle
);

// ✏️ Update Article
router.put(
  "/articles/:id",
  protect,
  authorizeRoles("editor", "admin"),
  updateArticle
);

// 🗑️ Delete Article
router.delete(
  "/articles/:id",
  protect,
  authorizeRoles("editor", "admin"),
  deleteArticle
);

// 📄 Editor’s own articles
router.get(
  "/my-articles",
  protect,
  authorizeRoles("editor", "admin"),
  getMyArticles
);

module.exports = router;

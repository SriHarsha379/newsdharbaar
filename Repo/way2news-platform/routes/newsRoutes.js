// routes/newsRoutes.js
const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const newsController = require("../controllers/newsController");
/* ============================================================
   CONTROLLERS
============================================================ */
const {
  getMyArticles,
  getAllNews,
  getPublishedNews,
  getFilteredNews,
  createNews,
  updateNews,
  deleteNews,
  approveNews,
  rejectNews,
  // 🔥 BREAKING / HERO / GRID
   getSingleNews,
  getHeroBreakingNews,
  getGridNews,
  getBreakingNewsScroller,
  approveBreakingNews,
  getHeroNews,
  getAllBreakingNews,
  getBreakingNews,
  
  
  // ❤️ ENGAGEMENT
  toggleLike,
  toggleBookmark,
  registerShare,
} = require("../controllers/newsController");
/* =========================
   DEBUG (SAFE NOW)
========================= */
console.log({
  protect: typeof protect,
  toggleLike: typeof toggleLike,
  toggleBookmark: typeof toggleBookmark,
  registerShare: typeof registerShare,
});

/* ============================================================
   MIDDLEWARES
============================================================ */

const {
  authorize,
  onlyApprovedEditor,
} = require("../middleware/roleMiddleware");

/* ============================================================
   MODELS
============================================================ */
const Comment = require("../models/Comment");

/* ============================================================
   📰 PUBLIC NEWS ROUTES (ORDER MATTERS)
============================================================ */

router.get("/breaking", getBreakingNewsScroller);


// ⭐ HERO POST
// Top 5 articles — includes approved breaking news
router.get("/hero", getHeroBreakingNews);

// ⭐ GRID NEWS
// Remaining published articles
router.get("/grid", getGridNews);

// Published news list
router.get("/published", getPublishedNews);

/* ============================================================
   🛡️ ADMIN ONLY ROUTES
============================================================ */

// Get all news (admin dashboard)
router.get("/all", protect, authorize("admin"), getAllNews);


router.put("/:id/approve", protect, authorize("admin"), approveNews);

// Reject news
router.put("/:id/reject", protect, authorize("admin"), rejectNews);

// 🔥 Approve BREAKING NEWS (Hero eligibility)
router.put(
  "/:id/breaking/approve",
  protect,
  authorize("admin"),
  approveBreakingNews
);

/* ============================================================
   ✍️ EDITOR / ADMIN ROUTES
============================================================ */

// My articles
router.get(
  "/my/articles",
  protect,
  authorize("admin", "editor"),
  onlyApprovedEditor,
  getMyArticles
);

// Create article
router.post(
  "/",
  protect,
  authorize("admin", "editor"),
  onlyApprovedEditor,
  createNews
);

// Update article
router.put(
  "/:id",
  protect,
  authorize("admin", "editor"),
  onlyApprovedEditor,
  updateNews
);

// Delete article
router.delete(
  "/:id",
  protect,
  authorize("admin", "editor"),
  onlyApprovedEditor,
  deleteNews
);

/* ============================================================
   🧵 THREADED COMMENTS
============================================================ */

// Get comments tree
router.get("/:id/comments", protect, async (req, res) => {
  try {
    const comments = await Comment.find({ postId: req.params.id })
      .populate("author", "name email")
      .sort({ createdAt: 1 })
      .lean();

    const map = {};
    comments.forEach((c) => (map[c._id] = { ...c, replies: [] }));

    const tree = [];
    comments.forEach((c) => {
      if (c.parentId && map[c.parentId]) {
        map[c.parentId].replies.push(map[c._id]);
      } else {
        tree.push(map[c._id]);
      }
    });

    res.json({ success: true, comments: tree });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Add comment
router.post("/:id/comments", protect, async (req, res) => {
  try {
    const { text, parentId } = req.body;
    if (!text || !String(text).trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Text required" });
    }

    const comment = await Comment.create({
      postId: req.params.id,
      parentId: parentId || null,
      author: req.user._id,
      authorName: req.user.name || req.user.email,
      text: String(text).trim(),
    });

    const News = require("../models/News");
    await News.findByIdAndUpdate(req.params.id, {
      $inc: { commentsCount: 1 },
    });

    res.status(201).json({ success: true, comment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete comment
router.delete("/:id/comments/:commentId", protect, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment)
      return res.status(404).json({ success: false, message: "Not found" });

    const isOwner = String(comment.author) === String(req.user._id);
    const isAdmin = ["admin", "superadmin"].includes(req.user.role);

    if (!isOwner && !isAdmin)
      return res.status(403).json({ success: false, message: "Not allowed" });

    await comment.deleteOne();
    res.json({ success: true, message: "Comment deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Like comment
router.post("/:id/comments/:commentId/like", protect, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment)
      return res.status(404).json({ success: false, message: "Not found" });

    const alreadyLiked = (comment.likedBy || []).includes(req.user._id);

    if (alreadyLiked) {
      comment.likedBy = comment.likedBy.filter(
        (u) => String(u) !== String(req.user._id)
      );
      comment.likes = Math.max(0, comment.likes - 1);
    } else {
      comment.likedBy.push(req.user._id);
      comment.likes += 1;
    }

    await comment.save();
    res.json({ success: true, likes: comment.likes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/* ============================================================
   📄 SINGLE & FILTERED NEWS
============================================================ */


router.get("/", getFilteredNews);
// HERO SECTION (MAX 5)
router.get("/hero", getHeroNews);
router.get("/breaking/all", getAllBreakingNews);
router.get("/breaking", getBreakingNews);


/* ============================================================
   ❤️ ENGAGEMENT
============================================================ */
router.get("/:id", getSingleNews);



router.post("/:id/like", protect, toggleLike);
router.post("/:id/bookmark", protect, toggleBookmark);
router.post("/:id/share", protect, registerShare);
router.get("/news", newsController.getAllNews);

module.exports = router;

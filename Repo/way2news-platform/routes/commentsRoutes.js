const express = require("express");
const router = express.Router();
const commentsController = require("../controllers/commentsController");
const { protect } = require("../middleware/authMiddleware");

// Create main comment
router.post("/", protect, commentsController.createComment);

// Get all comments (public)
router.get("/", commentsController.getComments);

// Edit comment
router.patch("/:id", protect, commentsController.editComment);

// Delete comment
router.delete("/:id", protect, commentsController.deleteComment);

// Like / Unlike
router.post("/:id/like", protect, commentsController.toggleLike);

// ⭐ ADD THIS — Reply route
router.post("/:id/reply", protect, commentsController.replyToComment);

module.exports = router;

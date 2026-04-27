const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const News = require("../models/News"); // needed for article owner check

/**
 * POST /api/comments
 * body: { newsId | postId, text, content?, parentId? }
 */
exports.createComment = async (req, res, next) => {
  try {
    const { newsId, postId, text, content, parentId } = req.body || {};
    const bodyText = (text || content || "").trim();
    const nid = newsId || postId;

    if (!nid || !mongoose.Types.ObjectId.isValid(nid)) {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing newsId/postId",
      });
    }
    if (!bodyText) {
      return res.status(400).json({
        success: false,
        message: "Comment text required",
      });
    }

    const comment = await Comment.create({
      news: nid,
      postId: nid,
      text: bodyText,
      parentId: parentId || null,
      author: req.user?._id || null,
      authorName: req.user?.name || req.body.authorName || "Anonymous",
      ip: req.ip,
      userAgent: req.get("User-Agent") || "",
    });

    return res.status(201).json({ success: true, data: comment });
  } catch (err) {
    next(err);
  }
};

/**
 * GET THREADED COMMENTS
 * Returns nested comments with replies[]
 */
exports.getComments = async (req, res, next) => {
  try {
    const newsId = req.query.newsId || req.query.postId || req.params.newsId;
    if (!newsId || !mongoose.Types.ObjectId.isValid(newsId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing newsId/postId",
      });
    }

    // Fetch article to get article owner (needed for permission check)
    const article = await News.findById(newsId).select("author").lean();
    const articleOwnerId = article ? String(article.author) : null;

    // 1. Fetch all comments (flat list)
    const comments = await Comment.find({
      $or: [{ news: newsId }, { postId: newsId }],
    })
      .populate("author", "name email")
      .sort({ createdAt: 1 })
      .lean();

    // 2. Build threaded structure
    const map = {};
    const roots = [];

    comments.forEach((c) => {
      c.replies = [];
      c.articleOwnerId = articleOwnerId; // attach for delete rules on frontend
      map[c._id] = c;
    });

    comments.forEach((c) => {
      if (c.parentId) {
        const parent = map[c.parentId];
        if (parent) parent.replies.push(c);
        else roots.push(c); // orphan fallback
      } else {
        roots.push(c);
      }
    });

    return res.json({ success: true, data: roots });
  } catch (err) {
    next(err);
  }
};

exports.editComment = async (req, res, next) => {
  try {
    const id = req.params.id;
    const { text, content } = req.body || {};
    const bodyText = (text || content || "").trim();
    if (!bodyText)
      return res.status(400).json({
        success: false,
        message: "Empty text",
      });

    const comment = await Comment.findById(id);
    if (!comment)
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });

    comment.text = bodyText;
    await comment.save();
    return res.json({ success: true, data: comment });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE COMMENT (FINAL RULE)
 * ✔ Article Owner can delete ANY comment
 * ✔ Any other user can delete ONLY their own comment
 */
exports.deleteComment = async (req, res, next) => {
  try {
    const id = req.params.id;
    const userId = String(req.user?._id);

    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    // Fetch article for article owner
    const articleId = comment.news || comment.postId;
    const article = await News.findById(articleId);

    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      });
    }

    const articleOwnerId = String(article.author);
    const commentOwnerId = String(comment.author);

    // RULE:
    // 1. Article Owner → can delete ANY comment
    // 2. Anyone else → ONLY their own comment
    if (userId !== articleOwnerId && userId !== commentOwnerId) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete this comment",
      });
    }

    // Delete comment + its direct replies
    await Comment.deleteMany({ $or: [{ _id: id }, { parentId: id }] });

    return res.json({
      success: true,
      message: "Comment deleted successfully",
    });
  } catch (err) {
    next(err);
  }
};

exports.toggleLike = async (req, res, next) => {
  try {
    const id = req.params.id;
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({
        success: false,
        message: "Login required to like",
      });

    const comment = await Comment.findById(id);
    if (!comment)
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });

    const idx = comment.likedBy.findIndex(
      (u) => String(u) === String(userId)
    );
    if (idx === -1) {
      comment.likedBy.push(userId);
      comment.likes = (comment.likes || 0) + 1;
    } else {
      comment.likedBy.splice(idx, 1);
      comment.likes = Math.max(0, (comment.likes || 1) - 1);
    }
    await comment.save();
    return res.json({
      success: true,
      data: { likes: comment.likes, likedBy: comment.likedBy },
    });
  } catch (err) {
    next(err);
  }
};


/**
 * ⭐ ADD REPLY SUPPORT
 * POST /api/comments/:id/reply
 */
exports.replyToComment = async (req, res, next) => {
  try {
    const parentId = req.params.id;
    const { text, content } = req.body;

    const replyText = (text || content || "").trim();
    if (!replyText) {
      return res.status(400).json({
        success: false,
        message: "Reply text required",
      });
    }

    const parent = await Comment.findById(parentId);
    if (!parent) {
      return res.status(404).json({
        success: false,
        message: "Parent comment not found",
      });
    }

    const reply = await Comment.create({
      news: parent.news,
      postId: parent.postId,
      parentId: parentId,
      text: replyText,
      author: req.user?._id || null,
      authorName: req.user?.name || "Anonymous",
      ip: req.ip,
      userAgent: req.get("User-Agent") || "",
    });

    return res.status(201).json({
      success: true,
      message: "Reply added successfully",
      data: reply,
    });
  } catch (err) {
    next(err);
  }
};

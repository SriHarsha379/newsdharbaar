// Get all comments (nested) for an article
router.get("/:id/comments", protect, async (req, res) => {
  try {
    const comments = await Comment.find({ postId: req.params.id })
      .sort({ createdAt: 1 });

    // Convert flat list → tree
    const map = {};
    comments.forEach(c => (map[c._id] = { ...c._doc, replies: [] }));

    const tree = [];
    comments.forEach(c => {
      if (c.parentId) {
        map[c.parentId]?.replies.push(map[c._id]);
      } else {
        tree.push(map[c._id]);
      }
    });

    res.json({ success: true, comments: tree });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Add comment or reply
router.post("/:id/comments", protect, async (req, res) => {
  try {
    const { text, parentId } = req.body;

    if (!text.trim()) {
      return res.status(400).json({ success: false, message: "Text required" });
    }

    const comment = await Comment.create({
      postId: req.params.id,
      parentId: parentId || null,
      author: req.user._id,
      authorName: req.user.name || req.user.email,
      text,
    });

    res.json({ success: true, comment });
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

    const isOwner = comment.author.toString() === req.user._id.toString();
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

    const alreadyLiked = comment.likedBy.includes(req.user._id);

    if (alreadyLiked) {
      comment.likedBy.pull(req.user._id);
      comment.likes--;
    } else {
      comment.likedBy.push(req.user._id);
      comment.likes++;
    }

    await comment.save();

    res.json({ success: true, likes: comment.likes, liked: !alreadyLiked });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

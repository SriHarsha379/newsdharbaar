// models/Comment.js
const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    // Reference to the News document (article)
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "News", index: true },
    news: { type: mongoose.Schema.Types.ObjectId, ref: "News", index: true },

    // Threaded replies support
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",
      default: null,
      index: true,
    },

    // Content + author
    text: { type: String, required: true },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    authorName: { type: String, default: "Anonymous" },

    // Reactions / likes
    likes: { type: Number, default: 0 },
    likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Optional metadata
    ip: String,
    userAgent: String,

    // Soft delete support (for future)
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

// indexes for fast lookup
commentSchema.index({ postId: 1, createdAt: 1 });
commentSchema.index({ news: 1, createdAt: 1 });
commentSchema.index({ parentId: 1 });

module.exports = mongoose.model("Comment", commentSchema);

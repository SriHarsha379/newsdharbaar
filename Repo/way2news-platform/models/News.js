// models/News.js
const mongoose = require("mongoose");

/* =====================================================
   Allowed fields for pending editor edits
===================================================== */
const ALLOWED_PENDING_EDIT_FIELDS = [
  "title",
  "summary",
  "content",
  "imageUrl",
  "category",
  "language",
];

/* =====================================================
   Status history schema (audit trail)
===================================================== */
const statusHistorySchema = new mongoose.Schema(
  {
    from: {
      type: String,
      enum: ["draft", "pending", "published", "rejected", "scheduled"],
      required: true,
    },
    to: {
      type: String,
      enum: ["draft", "pending", "published", "rejected", "scheduled"],
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reason: { type: String },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

/* =====================================================
   MAIN NEWS SCHEMA
===================================================== */
const newsSchema = new mongoose.Schema(
  {
    /* ---------------- BASIC CONTENT ---------------- */
    title: { type: String, required: true, trim: true },

    summary: { type: String, trim: true },
    content: { type: String },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    language: { type: String, required: true, default: "en" },
    // ✅ SAME IMAGE FIELD USED EVERYWHERE
    imageUrl: {
      type: String,
      required: false,
    },

    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    /* ---------------- WORKFLOW STATUS ---------------- */
    status: {
      type: String,
      enum: ["draft", "pending", "published", "rejected", "scheduled"],
      default: "pending",
    },

    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    publishedAt: { type: Date },
    scheduledAt: { type: Date },

    history: { type: [statusHistorySchema], default: [] },

    /* ---------------- PENDING EDITS ---------------- */
    pendingEdits: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    pendingBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    pendingAt: { type: Date },

    /* =================================================
       🔥 BREAKING NEWS / HERO POST (NEW ADDITION)
       =================================================
       isBreakingNews     → Editor marks article as breaking
       breakingApproved   → Admin approves → shows in Hero Post
    ================================================= */
    isBreakingNews: {
      type: Boolean,
      default: false,
    },
    breakingAt: {
      type: Date,
    },

    breakingApproved: {
      type: Boolean,
      default: false,
    },

    /* ---------------- ANALYTICS ---------------- */
    views: { type: Number, default: 0 },
    impressions: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    bookmarks: { type: Number, default: 0 },

    likes: { type: Number, default: 0 },
    likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    bookmarkedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true },
);

/* =====================================================
   INDEXES (for performance)
===================================================== */
newsSchema.index({ status: 1, publishedAt: -1 });
newsSchema.index({ scheduledAt: 1 });
newsSchema.index({ breakingApproved: 1, publishedAt: -1 });

/* =====================================================
   HELPERS
===================================================== */
function isObjectId(val) {
  return (
    val &&
    mongoose.Types.ObjectId.isValid(val) &&
    String(new mongoose.Types.ObjectId(val)) === String(val)
  );
}

/* =====================================================
   PRE-SAVE HOOK
===================================================== */
newsSchema.pre("save", function (next) {
  // Normalize language
  if (typeof this.language === "object") {
    if (this.language.name) this.language = this.language.name;
    else if (this.language.code) this.language = this.language.code;
    else if (this.language._id) this.language = String(this.language._id);
  } else {
    this.language = String(this.language || "en").trim();
  }

  // Auto set publish dates
  if (this.isModified("status")) {
    const now = new Date();
    if (this.status === "published") {
      this.publishedAt = this.publishedAt || now;
      this.approvedAt = this.approvedAt || now;
    }
  }

  next();
});

/* =====================================================
   INSTANCE METHODS (ADMIN ACTIONS)
===================================================== */
newsSchema.methods.markApproved = async function (adminUserId, reason) {
  const prev = this.status;

  this.status = "published";
  this.approvedBy = adminUserId;
  this.approvedAt = new Date();
  this.publishedAt = this.publishedAt || new Date();

  // 🔥 BREAKING NEWS FINAL AUTHORITY (ADMIN ONLY)
  if (this.isBreakingNews === true) {
    this.breakingApproved = true;
    this.breakingAt = new Date();
  } else {
    this.breakingApproved = false;
  }

  this.history.push({
    from: prev,
    to: "published",
    changedBy: adminUserId,
    reason: reason || "Approved by admin",
    at: new Date(),
  });

  this.pendingEdits = undefined;
  this.pendingBy = undefined;
  this.pendingAt = undefined;

  return this.save();
};

newsSchema.methods.markRejected = async function (adminUserId, reason) {
  const prev = this.status;

  this.status = "rejected";

  this.history.push({
    from: prev,
    to: "rejected",
    changedBy: adminUserId,
    reason,
    at: new Date(),
  });

  return this.save();
};

newsSchema.methods.applyPendingEdits = async function (adminUserId, reason) {
  if (!this.pendingEdits) throw new Error("No pending edits");

  const prev = this.status;

  for (const key of Object.keys(this.pendingEdits)) {
    if (ALLOWED_PENDING_EDIT_FIELDS.includes(key)) {
      this[key] = this.pendingEdits[key];
    }
  }

  this.pendingEdits = undefined;
  this.pendingBy = undefined;
  this.pendingAt = undefined;

  this.status = "published";
  this.approvedBy = adminUserId;
  this.approvedAt = new Date();
  this.publishedAt = this.publishedAt || new Date();

  this.history.push({
    from: prev,
    to: "published",
    changedBy: adminUserId,
    reason,
    at: new Date(),
  });

  return this.save();
};

module.exports = mongoose.model("News", newsSchema);

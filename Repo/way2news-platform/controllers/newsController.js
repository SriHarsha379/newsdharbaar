// controllers/newsController.js
const mongoose = require("mongoose");
const News = require("../models/News");
const Category = require("../models/Category");
const Language = require("../models/Language"); // optional but nice to have for lookups
const Comment = require("../models/Comment"); // <-- added: support legacy Comment collection
const User = require("../models/User");


/* ============================================================
   📌 Helpers
============================================================ */
const sendResponse = (res, status, message, data = null) => {
  return res.status(status).json({
    success: status < 400,
    message,
    data,
  });
};

const handleError = (res, err) => {
  console.error(err);
  return sendResponse(res, 500, err.message || "Internal server error");
};

// small util — escape user input for safe regex
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// allowed fields an editor/admin can update (whitelist)
const ALLOWED_UPDATES = ["title", "summary", "content", "imageUrl", "category", "language", "tags"];

/* ============================================================
   Category resolving helpers (unchanged)
============================================================ */
const resolveCategoryInput = async (categoryInput) => {
  if (categoryInput === null || typeof categoryInput === "undefined") return null;

  const raw = String(categoryInput).trim();
  if (!raw) return null;

  if (mongoose.Types.ObjectId.isValid(raw)) {
    const catById = await Category.findById(raw);
    if (catById) {
      if (catById.status !== "active") return { invalidInactive: true, cat: catById };
      return catById._id;
    }
    // fall through to try by name
  }

  const catByName = await Category.findOne({ name: new RegExp(`^${raw}$`, "i") });
  if (catByName) {
    if (catByName.status !== "active") return { invalidInactive: true, cat: catByName };
    return catByName._id;
  }

  // legacy: keep as string
  return raw;
};

/* ============================================================
   safePopulateCategory (no-op if category stored as string)
============================================================ */
const safePopulateCategory = async (doc) => {
  if (!doc) return doc;
  try {
    // this will populate when category is ObjectId — if category is string,
    // .populate will either be a no-op or throw; we ignore errors.
    await doc.populate("category", "name");
  } catch (e) {
    // ignore populate failures (e.g., category is string)
  }
  return doc;
};

/* ============================================================
   safePopulateLanguage
   - converts a string -> ObjectId when appropriate
   - attempts to populate language (name, code)
   - defensive: won't throw if populate fails
============================================================ */
const safePopulateLanguage = async (doc) => {
  if (!doc) return doc;
  try {
    // If stored as a string that is a valid ObjectId, convert to ObjectId so populate works
    if (doc.language && typeof doc.language === "string") {
      if (mongoose.Types.ObjectId.isValid(doc.language)) {
        // replace the string id with an ObjectId instance temporarily so populate can work
        doc.language = new mongoose.Types.ObjectId(doc.language);
      }
    }

    // Try populating language (will be a no-op if language is a plain string)
    await doc.populate("language", "name code");
  } catch (e) {
    // If populate fails, don't break everything — just warn
    console.warn("⚠️ language populate failed:", e.message);
  }
  return doc;
};

/* ============================================================
   Combined helper to populate both safely
============================================================ */
const safePopulateBoth = async (doc) => {
  if (!doc) return doc;
  await safePopulateCategory(doc);
  await safePopulateLanguage(doc);
  return doc;
};
/* const {
  approveBreakingNews,
  getHeroBreakingNews,
  getGridNews,
  registerShare,
  
} = require("../controllers/newsController"); */


/* ============================================================
   1️⃣ GET My Articles (admin/editor)
============================================================ */
exports.getMyArticles = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || "1"));
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit || "20")));
    const skip = (page - 1) * limit;

    const [articles, total] = await Promise.all([
      News.find({ author: req.user._id })
        .populate("author", "name email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      News.countDocuments({ author: req.user._id }),
    ]);

    // populate category + language for each doc where applicable
    await Promise.all(articles.map((a) => safePopulateBoth(a)));

    return sendResponse(res, 200, "My articles fetched successfully", {
      items: articles,
      meta: { page, limit, total },
    });
  } catch (err) {
    return handleError(res, err);
  }
};

/* ============================================================
   2️⃣ GET All News — Admin only
============================================================ */
exports.getAllNews = async (req, res) => {
  try {
    const { status, category, language } = req.query;
    const filter = {};

    /* ================= STATUS ================= */
    if (status) filter.status = status;

    /* ================= LANGUAGE ================= */
    if (language && language !== "All") {
      filter.language = {
        $regex: "^" + language + "$",
        $options: "i",
      };
    }

    /* ================= CATEGORY ================= */
    if (category && category !== "All") {
      const catParam = String(category).trim();

      // CASE 1: News stored category as STRING (General, Sports)
      filter.category = {
        $regex: "^" + catParam + "$",
        $options: "i",
      };

      // CASE 2: If stored as ObjectId (future safe)
      if (mongoose.Types.ObjectId.isValid(catParam)) {
        filter.$or = [
          { category: catParam },
          {
            category: {
              $regex: "^" + catParam + "$",
              $options: "i",
            },
          },
        ];
      }
    }

    /* ================= FETCH ================= */
    const news = await News.find(filter)
      .populate("author", "name email")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      data: news,
    });

  } catch (err) {
    console.log(err);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};


/* ============================================================
   3️⃣ GET Published News (Public)
============================================================ */
exports.getPublishedNews = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || "1"));
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit || "20")));
    const skip = (page - 1) * limit;
    const q = (req.query.q || "").trim();

    const filter = { status: "published" };

    // ✅ CATEGORY FIX
    if (req.query.category) {
      const cf = String(req.query.category).trim();

      if (mongoose.Types.ObjectId.isValid(cf)) {
        filter.category = cf;
      } else {
        // category sent as name (e.g. "Sports")
        const categoryDoc = await Category.findOne({
          name: { $regex: "^" + cf + "$", $options: "i" },
        });

        if (categoryDoc) {
          filter.category = categoryDoc._id;
        } else {
          // no category found → return empty result safely
          return sendResponse(res, 200, "Published news fetched", {
            items: [],
            meta: { page, limit, total: 0 },
          });
        }
      }
    }

      if (req.query.language && req.query.language !== "all") {
  const langParam = String(req.query.language).trim();

  const languageDoc = await Language.findOne({
    name: {
      $regex: "^" + escapeRegex(langParam) + "$",
      $options: "i",
    },
  });

  // Support BOTH:
  // 1. language stored as ObjectId
  // 2. language stored as plain string
  if (languageDoc) {
    filter.$or = [
      { language: languageDoc._id },
      {
        language: {
          $regex: "^" + escapeRegex(langParam) + "$",
          $options: "i",
        },
      },
    ];
  } else {
    filter.language = {
      $regex: "^" + escapeRegex(langParam) + "$",
      $options: "i",
    };
  }
}

    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: "i" } },
        { summary: { $regex: q, $options: "i" } },
        { content: { $regex: q, $options: "i" } },
      ];
    }

    const [items, total] = await Promise.all([
      News.find(filter)
        .populate("author", "name email role")
        .populate("category", "name") // ⭐ CRITICAL
        .populate("language", "name code")
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      News.countDocuments(filter),
    ]);

    return sendResponse(res, 200, "Published news fetched", {
      items,
      meta: { page, limit, total },
    });
  } catch (err) {
    return handleError(res, err);
  }
};


/* ============================================================
   4️⃣ GET Filtered News (Public)
============================================================ */
exports.getFilteredNews = async (req, res) => {
  try {
    const { category, language } = req.query;

    const filters = {};
    if (category) {
      const cf = String(category).trim();
      if (mongoose.Types.ObjectId.isValid(cf)) filters.category = cf;
      else filters.category = cf;
    }
    if (language) {
      const langParam = String(language).trim();
      filters.language = { $regex: "^" + escapeRegex(langParam) + "$", $options: "i" };
    }

    const results = await News.find(filters)
      .populate("author", "name email role")
      .sort({ createdAt: -1 });

    await Promise.all(results.map((r) => safePopulateBoth(r)));

    return sendResponse(res, 200, "Filtered news fetched", results);
  } catch (err) {
    return handleError(res, err);
  }
};
/* ============================================================
   CREATE News (admin + editor)
============================================================ */
exports.createNews = async (req, res) => {
  try {
    const incoming = { ...req.body };

    /* ===============================
       REMOVE SERVER-MANAGED FIELDS
    ================================ */
    delete incoming.status;
    delete incoming.approvedBy;
    delete incoming.approvedAt;
    delete incoming.publishedAt;
    delete incoming.history;
    delete incoming.pendingEdits;
    delete incoming.pendingBy;
    delete incoming.pendingAt;
    delete incoming.scheduledAt;

    /* ===============================
       BASIC VALIDATION
    ================================ */
    if (!incoming.category || !incoming.language) {
      return sendResponse(res, 400, "Category & language are required");
    }

    /* ===============================
       RESOLVE CATEGORY (🔥 FIXED)
    ================================ */
    const resolvedCategory = await resolveCategoryInput(incoming.category);

    if (!resolvedCategory || resolvedCategory.invalidInactive) {
      return sendResponse(res, 400, "Invalid or inactive category");
    }

    // ✅ FORCE ObjectId only (CRITICAL FIX)
    incoming.category = resolvedCategory._id
      ? resolvedCategory._id
      : resolvedCategory;

    /* ===============================
       CREATE NEWS
    ================================ */
      /* ===============================
   CREATE NEWS
=============================== */
const news = await News.create({
  ...incoming,
  author: req.user._id,
});

// ✅ ADMIN → AUTO PUBLISH (ADD HERE)
if (req.user.role === "admin") {
  news.status = "published";
  news.publishedAt = new Date();

  news.approval = {
    approvedBy: req.user._id,
    approvedByEmail: req.user.email,
    reason: "Created & auto-published by admin",
    approvedAt: new Date(),
  };

  await news.save();

  const refreshed = await News.findById(news._id)
    .populate("author", "name email role")
    .populate("category", "name");

  return sendResponse(
    res,
    201,
    "News created and published by admin",
    refreshed
  );
}

    /* ===============================
       ADMIN AUTO-PUBLISH
    ================================ */
   
    /* ===============================
       NORMAL CREATE RESPONSE
    ================================ */
    const populated = await News.findById(news._id)
      .populate("author", "name email role")
      .populate("category", "name"); // ⭐ REQUIRED

    return sendResponse(
  res,
  201,
  "News created and pending admin approval",
  populated
);
  } catch (err) {
    return handleError(res, err);
  }
};


/* ============================================================
   6️⃣ UPDATE News (admin + editor)
============================================================ */
exports.updateNews = async (req, res) => {
  try {
    const existing = await News.findById(req.params.id);

    if (!existing) {
      return sendResponse(res, 404, "News not found");
    }

    if (req.user.role !== "admin" && existing.author.toString() !== req.user._id.toString()) {
      return sendResponse(res, 403, "You are not allowed to edit this article");
    }

    const rawUpdates = { ...req.body };
    delete rawUpdates.status;
    delete rawUpdates.approvedBy;
    delete rawUpdates.approvedAt;
    delete rawUpdates.publishedAt;
    delete rawUpdates.history;
    delete rawUpdates.pendingBy;
    delete rawUpdates.pendingEdits;
    delete rawUpdates.pendingAt;
    delete rawUpdates.scheduledAt;

       // ⭐ new: explicit removeImage flag
    const removeImage = rawUpdates.removeImage;
    delete rawUpdates.removeImage;

    const wantsPublishFlag = rawUpdates.publish === true;
    delete rawUpdates.publish;

    const updates = {};
    Object.keys(rawUpdates || {}).forEach((k) => {
      if (ALLOWED_UPDATES.includes(k)) updates[k] = rawUpdates[k];
    });

    // ⭐ if admin/editor says removeImage=true, force imageUrl to empty
    if (removeImage === true || removeImage === "true" || removeImage === 1 || removeImage === "1") {
      updates.imageUrl = "";
    }

    // If category is part of updates -> resolve and validate
    if (typeof updates.category !== "undefined") {
      if (updates.category === null || (typeof updates.category === "string" && !String(updates.category).trim())) {
        updates.category = null;
      } else {
        const rc = await resolveCategoryInput(updates.category);
        if (rc && rc.invalidInactive) {
          return sendResponse(res, 400, "Category provided is not active");
        }
        updates.category = rc;
      }
    }

    // If language is part of updates we accept it as-is (should be language _id or code depending on your frontend).
    // No extra validation is performed here; populate will handle display.
    if (req.user.role === "admin") {
      Object.keys(updates).forEach((k) => {
        existing[k] = updates[k];
      });

      existing.pendingEdits = undefined;
      existing.pendingBy = undefined;
      existing.pendingAt = undefined;

      const wantsPublish = wantsPublishFlag || req.body.status === "published";
      if (wantsPublish) {
        if (typeof existing.markApproved === "function") {
          await existing.markApproved(req.user._id, req.body.reason || "Updated & approved by admin");
        } else {
          existing.status = "published";
          existing.publishedAt = existing.publishedAt || new Date();
          existing.approval = {
            approvedBy: req.user._id,
            approvedByEmail: req.user.email,
            reason: req.body.reason || "Updated & approved by admin",
            approvedAt: new Date(),
          };
          await existing.save();
        }
        const refreshed = await News.findById(req.params.id).populate("author", "name email role");
        await safePopulateBoth(refreshed);
        return sendResponse(res, 200, "News updated and published by admin", refreshed);
      }

      await existing.save();
      const refreshed = await News.findById(req.params.id).populate("author", "name email role");
      await safePopulateBoth(refreshed);
      return sendResponse(res, 200, "News updated by admin", refreshed);
    }

    // non-admin editor flows
    const prevStatus = existing.status;

    if (prevStatus === "draft" || prevStatus === "pending") {
      Object.keys(updates).forEach((k) => {
        existing[k] = updates[k];
      });

      existing.status = "pending";

      existing.history = existing.history || [];
      existing.history.push({
        from: prevStatus,
        to: "pending",
        changedBy: req.user._id,
        reason: "Edited by editor (pending approval)",
        at: new Date(),
      });

      await existing.save();
      const refreshed = await News.findById(req.params.id).populate("author", "name email role");
      await safePopulateBoth(refreshed);
      return sendResponse(res, 200, "Edited (pending) — awaiting admin approval", refreshed);
    }

    // If published, stage edits
    existing.pendingEdits = existing.pendingEdits || {};
    Object.keys(updates).forEach((k) => {
      existing.pendingEdits[k] = updates[k];
    });
    existing.pendingBy = req.user._id;
    existing.pendingAt = new Date();

    existing.history = existing.history || [];
    existing.history.push({
      from: prevStatus,
      to: prevStatus,
      changedBy: req.user._id,
      reason: "Editor staged edits awaiting approval",
      at: new Date(),
    });

    await existing.save();

    return sendResponse(res, 200, "Edits staged and pending admin approval", {
      pendingEdits: existing.pendingEdits,
      pendingBy: existing.pendingBy,
      pendingAt: existing.pendingAt,
    });
  } catch (err) {
    return handleError(res, err);
  }
};

/* ============================================================
   6.1️⃣ Stage Edits (convenience endpoint)
============================================================ */
exports.stageEdits = async (req, res) => {
  try {
    const existing = await News.findById(req.params.id);
    if (!existing) return sendResponse(res, 404, "News not found");

    if (req.user.role !== "admin" && existing.author.toString() !== req.user._id.toString()) {
      return sendResponse(res, 403, "You are not allowed to stage edits for this article");
    }

    if (existing.status !== "published") {
      return sendResponse(res, 400, "Staging edits is only supported for published articles");
    }

    const incoming = {};
    Object.keys(req.body || {}).forEach((k) => {
      if (ALLOWED_UPDATES.includes(k)) incoming[k] = req.body[k];
    });
    if (Object.keys(incoming).length === 0) {
      return sendResponse(res, 400, "No valid fields provided to stage");
    }

    if (typeof incoming.category !== "undefined") {
      if (incoming.category === null || (typeof incoming.category === "string" && !String(incoming.category).trim())) {
        incoming.category = null;
      } else {
        const rc = await resolveCategoryInput(incoming.category);
        if (rc && rc.invalidInactive) {
          return sendResponse(res, 400, "Category provided is not active");
        }
        incoming.category = rc;
      }
    }

    await existing.stageEdits(req.user._id, incoming);
    const refreshed = await News.findById(req.params.id).populate("author", "name email role");
    await safePopulateBoth(refreshed);
    return sendResponse(res, 200, "Edits staged successfully", {
      pendingEdits: refreshed.pendingEdits,
      pendingBy: refreshed.pendingBy,
      pendingAt: refreshed.pendingAt,
    });
  } catch (err) {
    return handleError(res, err);
  }
};

/* ============================================================
   7️⃣ DELETE News (admin + owner)
============================================================ */
exports.deleteNews = async (req, res) => {
  try {
    const existing = await News.findById(req.params.id);

    if (!existing) {
      return sendResponse(res, 404, "News not found");
    }

    if (req.user.role !== "admin" && existing.author.toString() !== req.user._id.toString()) {
      return sendResponse(res, 403, "You are not allowed to delete this article");
    }

    await existing.deleteOne();

    return sendResponse(res, 200, "News deleted successfully");
  } catch (err) {
    return handleError(res, err);
  }
};

/* ============================================================
   8️⃣ GET Single News (Public)  — now includes comments (robust)
   - Attaches a flat post.comments array populated from Comment collection
   - Accepts either postId OR news field on Comment documents for compatibility
   - Keeps the original populate/safePopulate behavior
============================================================ */
exports.getSingleNews = async (req, res) => {
  try {
    const updated = await News.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } }, // 👁️ bump views count
      { new: true }
    ).populate("author", "name email role");

    if (!updated) {
      return sendResponse(res, 404, "News not found");
    }

    // ensure category/language population (unchanged)
    await safePopulateBoth(updated);

    // --- NEW: fetch flat comments from Comment collection and attach to the post ---
    try {
      // Accept either postId OR legacy field 'news' so created comments are found reliably.
      const rawComments = await Comment.find({
        $or: [{ postId: req.params.id }, { news: req.params.id }],
      })
        .populate("author", "name email")
        .sort({ createdAt: 1 })
        .lean();

      const comments = rawComments.map((c) => ({
        _id: c._id,
        text: c.text,
        createdAt: c.createdAt,
        author: c.author?._id || c.author,
        authorName: c.authorName || c.author?.name || c.author?.email || "Unknown",
        parentComment: c.parentId || c.parentComment || null,
        likes: Array.isArray(c.likedBy) ? c.likedBy.length : (c.likes || 0),
        likedBy: c.likedBy || [],
      }));

      // attach as a flat array so legacy frontend shows comments after reload
      updated.comments = comments;
      updated.commentsCount = comments.length; // optional: keep count in sync
    } catch (commentErr) {
      // If comments fetch fails, don't crash the whole request — just warn
      console.warn("Failed to fetch comments for news:", commentErr);
      updated.comments = updated.comments || [];
    }

    return sendResponse(
      res,
      200,
      "Single news fetched successfully",
      updated
    );
  } catch (err) {
    return handleError(res, err);
  }
};

/* ============================================================
   9️⃣ APPROVE News (ADMIN ONLY)
============================================================ */
exports.approveNews = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return sendResponse(res, 403, "Only admins can approve articles");
    }

    console.log("👉 approveNews called", {
      params: req.params,
      body: req.body,
      user: req.user
        ? { id: req.user._id || req.user.id, email: req.user.email, role: req.user.role }
        : null,
    });

    const news = await News.findById(req.params.id);
    if (!news) {
      return sendResponse(res, 404, "News not found");
    }

    if (news.pendingEdits && Object.keys(news.pendingEdits).length > 0) {
      if (news.pendingEdits.category) {
        const rc = await resolveCategoryInput(news.pendingEdits.category);
        if (rc && rc.invalidInactive) {
          return sendResponse(res, 400, "Category in staged edits is not active");
        }
        news.pendingEdits.category = rc;
      }

      Object.keys(news.pendingEdits).forEach((k) => {
        if (ALLOWED_UPDATES.includes(k)) {
          news[k] = news.pendingEdits[k];
        }
      });
      news.pendingEdits = undefined;
      news.pendingBy = undefined;
      news.pendingAt = undefined;
    }

    const reason =
      req.body && typeof req.body.reason !== "undefined"
        ? req.body.reason
        : null;

    if (typeof news.markApproved === "function") {
      await news.markApproved(
        req.user._id || req.user.id,
        reason || "Approved by admin"
      );
    } else {
      if ("status" in news) news.status = "published";
      if (!news.publishedAt) news.publishedAt = new Date();
      news.approval = news.approval || {};
      news.approval.approvedBy = req.user._id || req.user.id;
      news.approval.approvedByEmail = req.user.email;
      news.approval.reason = reason;
      news.approval.approvedAt = new Date();
      await news.save();
    }

    // 🔔 Notify editor that article is approved
await createNotification({
  user: news.author,
  sender: req.user._id,
  title: "Article Approved",
  message: `Your article "${news.title}" has been approved and published.`,
  eventType: "ARTICLE_APPROVED",
  type: "success",
  article: news._id,
  link: `/editor/articles/${news._id}`,
});

    const refreshed = await News.findById(req.params.id).populate(
      "author",
      "name email role"
    );
    await safePopulateBoth(refreshed);

    return sendResponse(res, 200, "Article approved and published", refreshed);
  } catch (err) {
    return handleError(res, err);
  }
};


/* ============================================================
   9.1️⃣ Approve Pending Edits (ADMIN ONLY)
============================================================ */
exports.approvePendingEdits = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return sendResponse(res, 403, "Only admins can approve staged edits");
    }

    const news = await News.findById(req.params.id);
    if (!news) return sendResponse(res, 404, "News not found");

    if (!news.pendingEdits || Object.keys(news.pendingEdits).length === 0) {
      return sendResponse(res, 400, "No staged edits to approve");
    }

    if (news.pendingEdits.category) {
      const rc = await resolveCategoryInput(news.pendingEdits.category);
      if (rc && rc.invalidInactive) {
        return sendResponse(res, 400, "Category in staged edits is not active");
      }
      news.pendingEdits.category = rc;
    }

    const reason = req.body && typeof req.body.reason !== "undefined" ? req.body.reason : "Approved staged edits by admin";

    if (typeof news.applyPendingEdits === "function") {
      await news.applyPendingEdits(req.user._id || req.user.id, reason);
    } else {
      Object.keys(news.pendingEdits).forEach((k) => {
        if (ALLOWED_UPDATES.includes(k)) news[k] = news.pendingEdits[k];
      });
      news.pendingEdits = undefined;
      news.pendingBy = undefined;
      news.pendingAt = undefined;
      news.history = news.history || [];
      news.history.push({
        from: news.status,
        to: news.status,
        changedBy: req.user._id,
        reason,
        at: new Date(),
      });
      if (typeof news.markApproved === "function") {
        await news.markApproved(req.user._id || req.user.id, reason);
      } else {
        news.approval = news.approval || {};
        news.approval.approvedBy = req.user._id || req.user.id;
        news.approval.approvedByEmail = req.user.email;
        news.approval.reason = reason;
        news.approval.approvedAt = new Date();
        if (!news.publishedAt) news.publishedAt = new Date();
        await news.save();
      }
    }

    const refreshed = await News.findById(req.params.id).populate("author", "name email role");
    await safePopulateBoth(refreshed);
    return sendResponse(res, 200, "Staged edits applied & published", refreshed);
  } catch (err) {
    return handleError(res, err);
  }
};

/* ============================================================
   🔟 REJECT News or Staged Edits (ADMIN ONLY)
============================================================ */
exports.rejectNews = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return sendResponse(res, 403, "Only admins can reject articles");
    }

    const news = await News.findById(req.params.id);
    if (!news) {
      return sendResponse(res, 404, "News not found");
    }

    const rejectReason = req.body.reason || "Rejected by admin";

    // 🟡 CASE 1: Reject staged edits
    if (news.pendingEdits && Object.keys(news.pendingEdits).length > 0) {
      news.pendingEdits = undefined;
      news.pendingBy = undefined;
      news.pendingAt = undefined;

      news.history = news.history || [];
      news.history.push({
        from: news.status,
        to: news.status,
        changedBy: req.user._id,
        reason: rejectReason,
        at: new Date(),
      });

      await news.save();

      // 🔔 ADD NOTIFICATION (staged edits rejected)
      try {
        await Notification.create({
          user: news.author,
          type: "NEWS_REJECTED",
          title: "Edits Rejected",
          message: `Your edits for the article "${news.title}" were rejected. Reason: ${rejectReason}`,
          meta: { newsId: news._id },
        });
      } catch (err) {
        console.warn("⚠️ Notification failed:", err.message);
      }

      const refreshed = await News.findById(req.params.id).populate(
        "author",
        "name email role"
      );
      await safePopulateBoth(refreshed);

      return sendResponse(res, 200, "Staged edits rejected", refreshed);
    }

    // 🟡 CASE 2: Reject article
    if (typeof news.markRejected === "function") {
      await news.markRejected(req.user._id, rejectReason);
    } else {
      news.status = "rejected";
      news.approval = news.approval || {};
      news.approval.rejectedBy = req.user._id || req.user.id;
      news.approval.rejectedByEmail = req.user.email;
      news.approval.reason = rejectReason;
      news.approval.rejectedAt = new Date();
      await news.save();
    }

    // 🔔 ADD NOTIFICATION (article rejected)
    try {
      await Notification.create({
        user: news.author,
        type: "NEWS_REJECTED",
        title: "Article Rejected",
        message: `Your article "${news.title}" was rejected. Reason: ${rejectReason}`,
        meta: { newsId: news._id },
      });
    } catch (err) {
      console.warn("⚠️ Notification failed:", err.message);
    }

    const refreshed = await News.findById(req.params.id).populate(
      "author",
      "name email role"
    );
    await safePopulateBoth(refreshed);

    return sendResponse(res, 200, "Article rejected", refreshed);
  } catch (err) {
    return handleError(res, err);
  }
};

/* ============================================================
   1️⃣1️⃣ Schedule News (ADMIN ONLY)
============================================================ */
exports.scheduleNews = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return sendResponse(res, 403, "Only admins can schedule articles");
    }

    const news = await News.findById(req.params.id);
    if (!news) return sendResponse(res, 404, "News not found");

    const scheduledAt = req.body.scheduledAt;
    if (!scheduledAt) return sendResponse(res, 400, "scheduledAt is required");

    await news.schedule(req.user._id, scheduledAt, req.body.reason || "Scheduled by admin");
    const refreshed = await News.findById(req.params.id).populate("author", "name email role");
    await safePopulateBoth(refreshed);
    return sendResponse(res, 200, "Article scheduled", refreshed);
  } catch (err) {
    return handleError(res, err);
  }
};

/* ============================================================
   1️⃣2️⃣ Publish Scheduled (ADMIN ONLY / worker)
============================================================ */
exports.publishScheduledNow = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return sendResponse(res, 403, "Only admins or workers can run this");
    }

    const news = await News.findById(req.params.id);
    if (!news) return sendResponse(res, 404, "News not found");

    if (news.status !== "scheduled") {
      return sendResponse(res, 400, "Article is not scheduled");
    }

    if (news.pendingEdits && Object.keys(news.pendingEdits).length > 0) {
      if (news.pendingEdits.category) {
        const rc = await resolveCategoryInput(news.pendingEdits.category);
        if (rc && rc.invalidInactive) {
          return sendResponse(res, 400, "Category in staged edits is not active");
        }
        news.pendingEdits.category = rc;
      }
      Object.keys(news.pendingEdits).forEach((k) => {
        if (ALLOWED_UPDATES.includes(k)) news[k] = news.pendingEdits[k];
      });
      news.pendingEdits = undefined;
      news.pendingBy = undefined;
      news.pendingAt = undefined;
    }

    if (typeof news.markApproved === "function") {
      await news.markApproved(req.user._id, req.body.reason || "Published scheduled article");
    } else {
      news.status = "published";
      news.publishedAt = news.publishedAt || new Date();
      news.approval = news.approval || {};
      news.approval.approvedBy = req.user._id || req.user.id;
      news.approval.approvedByEmail = req.user.email;
      news.approval.reason = req.body.reason || "Published scheduled article";
      news.approval.approvedAt = new Date();
      await news.save();
    }

    const refreshed = await News.findById(req.params.id).populate("author", "name email role");
    await safePopulateBoth(refreshed);
    return sendResponse(res, 200, "Scheduled article published", refreshed);
  } catch (err) {
    return handleError(res, err);
  }
};

/* ============================================================
   1️⃣3️⃣ Convenience: Get Pending Articles (Admin)
============================================================ */
exports.getPendingArticles = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || "1"));
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit || "50")));
    const skip = (page - 1) * limit;

    const filter = { status: "pending" };
    if (req.query.category) {
      const cf = String(req.query.category).trim();
      if (mongoose.Types.ObjectId.isValid(cf)) filter.category = cf;
      else filter.category = cf;
    }
    if (req.query.language) {
      const langParam = String(req.query.language).trim();
      filter.language = { $regex: "^" + escapeRegex(langParam) + "$", $options: "i" };
    }

    const [items, total] = await Promise.all([
      News.find(filter)
        .populate("author", "name email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      News.countDocuments(filter),
    ]);

    await Promise.all(items.map((i) => safePopulateBoth(i)));

    return sendResponse(res, 200, "Pending articles fetched", { items, meta: { page, limit, total } });
  } catch (err) {
    return handleError(res, err);
  }
};
/* ============================================================
   1️⃣4️⃣ TOGGLE LIKE (auth required)
============================================================ */
exports.toggleLike = async (req, res) => {
  try {
    const userId = req.user._id;
    const news = await News.findById(req.params.id);

    if (!news) return sendResponse(res, 404, "News not found");

    const alreadyLiked = (news.likedBy || []).some(
      (u) => u.toString() === userId.toString()
    );

    if (alreadyLiked) {
      // UNLIKE
      news.likedBy = news.likedBy.filter(
        (u) => u.toString() !== userId.toString()
      );
      news.likes = Math.max(0, (news.likes || 0) - 1);
    } else {
      // LIKE
      news.likedBy.push(userId);
      news.likes = (news.likes || 0) + 1;
    }

    await news.save();

    return sendResponse(res, 200, "Like updated", {
      likes: news.likes,
      liked: !alreadyLiked,
    });
  } catch (err) {
    return handleError(res, err);
  }
};
/* ============================================================
   1️⃣5️⃣ TOGGLE BOOKMARK (auth required)
============================================================ */
exports.toggleBookmark = async (req, res) => {
  try {
    const userId = req.user._id;
    const news = await News.findById(req.params.id);

    if (!news) return sendResponse(res, 404, "News not found");

    const alreadyBookmarked = (news.bookmarkedBy || []).some(
      (u) => u.toString() === userId.toString()
    );

    if (alreadyBookmarked) {
      news.bookmarkedBy = news.bookmarkedBy.filter(
        (u) => u.toString() !== userId.toString()
      );
      news.bookmarks = Math.max(0, (news.bookmarks || 0) - 1);
    } else {
      news.bookmarkedBy.push(userId);
      news.bookmarks = (news.bookmarks || 0) + 1;
    }

    await news.save();

    return sendResponse(res, 200, "Bookmark updated", {
      bookmarks: news.bookmarks,
      bookmarked: !alreadyBookmarked,
    });
  } catch (err) {
    return handleError(res, err);
  }
};
exports.addComment = (req, res) => {
  return sendResponse(
    res,
    501,
    "Use threaded comment routes → POST /api/news/:id/comments"
  );
};
exports.deleteComment = (req, res) => {
  return sendResponse(
    res,
    501,
    "Use threaded comment routes → DELETE /api/news/:id/comments/:commentId"
  );
};
/* ============================================================
   🔁 SHARE NEWS
   - increments share count
   - no auth required (optional)
============================================================ */
exports.registerShare = async (req, res) => {
  try {
    const { id } = req.params;

    // 1️⃣ Validate ID
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "News ID is required",
      });
    }

    // 2️⃣ Update share count
    const news = await News.findByIdAndUpdate(
      id,
      { $inc: { shareCount: 1 } }, // auto increment
      { new: true }
    );

    // 3️⃣ If not found
    if (!news) {
      return res.status(404).json({
        success: false,
        message: "News not found",
      });
    }

    // 4️⃣ Success response
    return res.status(200).json({
      success: true,
      message: "Share registered",
      shareCount: news.shareCount,
    });
  } catch (error) {
    console.error("❌ Share error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to register share",
    });
  }
};

/* ============================================================
   🔥 BREAKING NEWS SCROLLER
============================================================ */
exports.getBreakingNewsScroller = async (req, res) => {
  try {
    const breaking = await News.find({
      isBreakingNews: true,
      status: "published",
    })
      .sort({ publishedAt: -1 })
      .limit(10)
      .select("title _id")
      .lean();

    return res.json({
      success: true,
      news: breaking,
    });
  } catch (err) {
    console.error("Breaking scroller error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to load breaking scroller",
    });
  }
};

/* ============================================================
   ⭐ HERO POST (MIN 5 – BREAKING FIRST)
============================================================ */
exports.getHeroBreakingNews = async (req, res) => {
  try {
    // 1️⃣ Get breaking news first
    let heroNews = await News.find({
  isBreakingNews: true,
  status: "published",
})
  .sort({ publishedAt: -1 })
  .limit(5)
  .populate("category", "name")
  .populate("author", "name email");

    // 2️⃣ If less than 5, fill with normal published news
    
    return res.json({
      success: true,
      news: heroNews,
    });
  } catch (err) {
    console.error("Hero news error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to load hero news",
    });
  }
};

/* ============================================================
   ⭐ GRID NEWS (EXCLUDES HERO)
============================================================ */
exports.getGridNews = async (req, res) => {
  try {
    const heroIds = await News.find({
      status: "published",
    })
      .sort({ publishedAt: -1 })
      .limit(5)
      .distinct("_id");

    const grid = await News.find({
  status: "published",
  _id: { $nin: heroIds },
})
  .sort({ publishedAt: -1 })
  .populate("category", "name")
  .populate("author", "name email");


    res.json({
      success: true,
      news: grid,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Failed to load grid news",
    });
  }
};

/* ============================================================
   🔥 APPROVE BREAKING NEWS (ADMIN ONLY)
============================================================ */
exports.approveBreakingNews = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return sendResponse(res, 403, "Only admin can approve breaking news");
    }

    const news = await News.findById(req.params.id);
    if (!news) {
      return sendResponse(res, 404, "News not found");
    }

    // Enable breaking
    news.isBreakingNews = true;
    news.breakingApproved = true;

    if (news.status !== "published") {
      news.status = "published";
      news.publishedAt = new Date();
    }

    news.history = news.history || [];
    news.history.push({
      from: news.status,
      to: "published",
      changedBy: req.user._id,
      reason: "Approved as breaking news",
      at: new Date(),
    });

    await news.save();

    // 🔔 ADD NOTIFICATION (breaking news approved)
    try {
      await Notification.create({
        user: news.author,
        type: "BREAKING_NEWS_APPROVED",
        title: "Breaking News Approved 🔥",
        message: `Your article "${news.title}" has been approved as breaking news.`,
        meta: { newsId: news._id },
      });
    } catch (err) {
      console.warn("⚠️ Notification failed:", err.message);
    }

    return sendResponse(res, 200, "Breaking news approved 🔥", news);
  } catch (err) {
    return handleError(res, err);
  }
};

/* ============================================================
   🔥 HERO NEWS (MAX 5 ONLY)
============================================================ */
exports.getHeroNews = async (req, res) => {
  try {
    // 1️⃣ Get breaking news first (max 5)
    const breaking = await News.find({
  isBreakingNews: true,
  status: "published",
})
  .sort({ publishedAt: -1 })
  .limit(10)
  .select("title _id category")
  .populate("category", "name");


    let heroNews = [...breakingNews];

    // 2️⃣ If breaking < 5 → fill with normal news
    if (heroNews.length < 5) {
      const remaining = await News.find({
        status: "published",
        isBreakingNews: false,
        _id: { $nin: heroNews.map((n) => n._id) },
      })
        .sort({ createdAt: -1 })
        .limit(5 - heroNews.length)
        .populate("category", "name");

      heroNews = [...heroNews, ...remaining];
    }

    res.json({
      success: true,
      news: heroNews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* ============================================================
   🔥 VIEW ALL BREAKING NEWS (NO LIMIT)
============================================================ */
exports.getAllBreakingNews = async (req, res) => {
  try {
    const breakingNews = await News.find({
      isBreakingNews: true,
      status: "published",
    })
      .sort({ createdAt: -1 }) // newest first
      .select("title summary imageUrl isBreakingNews createdAt")
      .populate("category", "name");

    res.json({
      success: true,
      news: breakingNews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ALL BREAKING NEWS
exports.getBreakingNews = async (req, res) => {
  try {
    const breakingNews = await News.find({
      isBreakingNews: true,
      status: "published",
    })
      .sort({ createdAt: -1 })
      .select("title summary imageUrl isBreakingNews"); // ✅ imageUrl included

    res.status(200).json({
      success: true,
      data: breakingNews,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch breaking news",
    });
  }
};

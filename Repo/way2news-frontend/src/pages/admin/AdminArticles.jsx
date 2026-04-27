// src/pages/admin/AdminArticles.jsx
// Dev screenshot (dev-only reference): /mnt/data/Screenshot 2025-11-19 130511.png

import { useState, useEffect } from "react";
import API from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import UploadMedia from "../../components/UploadMedia"; // ensure component exists

export default function AdminArticles() {
  const { user } = useAuth();

  const [tab, setTab] = useState("view");
  const [news, setNews] = useState([]);
  const [categories, setCategories] = useState([]);
  const [message, setMessage] = useState("");
  const [articleError, setArticleError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [languages, setLanguages] = useState([]);

  const [newArticle, setNewArticle] = useState({
    title: "",
    content: "",
    category: "",
    language: "",
    status: "draft",
  });

  const [editArticle, setEditArticle] = useState(null);
  const [loading, setLoading] = useState(false);

  const [media, setMedia] = useState([]); // MEDIA FOR ADMIN CREATE

  // =====================================================
  // SEARCH MATCH LOGIC
  // =====================================================
  const keywordMatch = (text, query) => {
    if (!text || !query) return false;
    const q = query.toLowerCase().trim();
    if (q.length < 2) return false;
    const words = text.toLowerCase().split(/\s+/);
    return words.some((w) => w.startsWith(q));
  };

  // =====================================================
  // GET CORRECT AUTHOR NAME
  // =====================================================
  const getAuthorName = (article) => {
    return (
      article?.author?.name ||
      article?.editor?.name ||
      article?.authorId?.name ||
      article?.authorName ||
      ""
    );
  };

  // =====================================================
  // CATEGORY HELPERS
  // =====================================================
  const getCategoryName = (idOrName) => {
    if (!idOrName) return "";
    const byName = categories.find((c) => c.name === idOrName);
    if (byName) return byName.name;
    const byId = categories.find((c) => String(c._id) === String(idOrName));
    return byId ? byId.name : idOrName;
  };

  const normalizeArticle = (a) => {
    if (!a) return a;
    return {
      ...a,
      // Ensure category is an id when possible (keeps form values stable)
      category: a?.category?._id ?? a?.category ?? "",
    };
  };

  // =====================================================
  // FETCH ARTICLES
  // =====================================================
  const parseListFromResponse = (res) => {
    return (
      res?.data?.data?.items ??
      res?.data?.items ??
      (Array.isArray(res?.data?.data) ? res.data.data : null) ??
      res?.data ??
      []
    );
  };

  const fetchArticles = async () => {
    setLoading(true);
    setNews([]);
    try {
      const res = await API.get("/news");
      console.log("fetchArticles -> raw response:", res.data);
      const list = parseListFromResponse(res);

      const normalized = Array.isArray(list)
        ? list.map((a) => {
            const base = normalizeArticle(a);

            // 🔥 normalise media:
            //  - if article already has media[] → use it
            //  - else if it has imageUrl (editor posts) → convert to media[]
            let media = [];
            if (Array.isArray(a.media) && a.media.length > 0) {
              media = a.media;
            } else if (a.imageUrl) {
              media = [{ url: a.imageUrl, from: "imageUrl" }];
            }

            return {
              ...base,
              media,
            };
          })
        : [];

      setNews(normalized);
      setArticleError("");
    } catch (err) {
      console.error("Error loading articles:", err);
      setArticleError("Failed to load articles.");
      setNews([]);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // FETCH PENDING (ADMIN ONLY)
  // =====================================================
  const fetchPendingArticles = async () => {
    if (user?.role !== "admin") return;
    setLoading(true);
    setNews([]);
    try {
      const res = await API.get("/news", {
        params: { status: "pending", page: 1, limit: 100 },
      });
      console.log("fetchPendingArticles -> raw response:", res.data);
      const list = parseListFromResponse(res);
      const normalized = Array.isArray(list)
        ? list.map((a) => {
            const base = normalizeArticle(a);

            let media = [];
            if (Array.isArray(a.media) && a.media.length > 0) {
              media = a.media;
            } else if (a.imageUrl) {
              media = [{ url: a.imageUrl, from: "imageUrl" }];
            }

            return {
              ...base,
              media,
            };
          })
        : [];

      // FORCE client-side filtering: only keep items with status === 'pending'
      const onlyPending = normalized.filter(
        (a) => String(a.status).toLowerCase() === "pending"
      );
      setNews(onlyPending);

      setArticleError("");
    } catch (err) {
      console.error("Error loading pending:", err);
      setArticleError("Failed to load pending articles.");
      setNews([]);
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // FETCH CATEGORIES
  // =====================================================
  const fetchCategories = async () => {
    try {
      const res = await API.get("/admin/categories");
      console.log("fetchCategories -> raw response:", res.data);

      const list =
        res.data?.categories ||
        res.data?.data?.categories ||
        res.data?.data ||
        [];

      setCategories(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Error loading categories:", err);
      setCategories([]);
    }
  };

  useEffect(() => {
    fetchCategories();
    if (tab === "pending") fetchPendingArticles();
    else fetchArticles();
    // eslint-disable-next-line
  }, [tab]);

  /* =====================================================
     🟢 APPROVE BREAKING NEWS (NEW)
     🔥 NEW FEATURE ADDED HERE
  ===================================================== */
  /*  const approveBreaking = async (id) => {
  if (!window.confirm("Approve this article as BREAKING NEWS?")) return;

    try {
      await API.post(`/news/${id}/approve-breaking`);
      await API.put(`/news/${articleId}/breaking/approve`);

      await API.post(`/news/${articleId}/approve-breaking`);

      alert("Breaking news approved ✅");
      fetchArticles(); // refresh list
      fetchPendingArticles();
    } catch (err) {
      console.error("Approve breaking error:", err);
      console.log("Approving article:", article._id);
      alert("Failed to approve breaking news ❌");
    }
  };
 */
  const approveBreaking = async (newsId) => {
  // ✅ correct ID check
  if (!newsId) {
    alert("Invalid article ID");
    return;
  }

  // ✅ confirmation
  if (!window.confirm("Approve this article as BREAKING NEWS?")) return;

  try {
    // ✅ correct API call
    await API.put(`/news/${newsId}/breaking/approve`);

    alert("Breaking news approved 🔥");

    // ✅ refresh lists
    fetchPendingArticles();
    fetchArticles();

  } catch (error) {
    console.error(
      "Approve breaking error:",
      error?.response?.data || error
    );
    alert("Failed to approve breaking news ❌");
  }
};


  // =====================================================
  // ADD ARTICLE (ADMIN)
  // =====================================================
  const handleAddArticle = async (e) => {
    e.preventDefault();
   const payload = {
  ...newArticle,
  imageUrl:
    media[0]?.url ||
    media[0]?.secure_url ||
    media[0]?.imageUrl ||
    "",
};

    if (user?.role !== "admin") payload.status = "pending";

    try {
      await API.post("/news", payload);
      setMessage("Article added successfully");

      setNewArticle({
        title: "",
        content: "",
        category: "",
        language: "",
        status: "draft",
      });

      setMedia([]); // clear media
      await fetchArticles();
      setTab("view");
    } catch (err) {
      console.error("Add error:", err);
      setMessage(err?.response?.data?.message || "Failed to add article");
    }
  };

  // =====================================================
  // DELETE ARTICLE
  // =====================================================
  const handleDeleteArticle = async (id) => {
    if (!id) {
      console.error("Delete called with missing id", id);
      setMessage("Cannot delete: missing article id");
      return;
    }
    if (!window.confirm("Delete this article?")) return;
    try {
      await API.delete(`/news/${id}`);
      await fetchArticles();
      setMessage("Article deleted");
    } catch (err) {
      console.error("Delete error:", err);
      setMessage("Failed to delete");
    }
  };

  // =====================================================
  // UPDATE ARTICLE
  // =====================================================
  const handleUpdateArticle = async (e) => {
    e.preventDefault();
    if (!editArticle?._id) return;

    const payload = { ...editArticle };

    if (user?.role !== "admin" && payload.status === "published") {
      payload.status = "pending";
    }

    try {
      await API.put(`/news/${editArticle._id}`, payload);
      setEditArticle(null);
      await fetchArticles();
      setMessage("Article updated");
    } catch (err) {
      console.error("Update error:", err);
      setMessage("Failed to update");
    }
  };

  // =====================================================
  // APPROVE / REJECT (ADMIN)
  // =====================================================
  const handleApprove = async (id) => {
    if (!id) {
      console.error("handleApprove called with missing id:", id);
      alert("Cannot approve: missing article id (check console).");
      return;
    }
    if (!window.confirm("Publish this article?")) return;

    const prevNews = news;
    setNews((list) => list.filter((a) => a._id !== id));

    try {
      const res = await API.put(`/news/${id}/approve`);
      console.log("approve response:", res.data);
      const updated = res?.data?.data ?? res?.data;
      if (
        updated &&
        (updated.status === "published" || updated.status === "live")
      ) {
        setMessage("Article approved and published.");
      } else {
        setMessage("Approve completed — refreshing list to sync.");
        await fetchPendingArticles();
      }
    } catch (err) {
      console.error("Approve error:", err);
      setMessage(err?.response?.data?.message || "Failed to approve.");
      setNews(prevNews);
    } finally {
      fetchPendingArticles();
    }
  };

  const handleReject = async (id) => {
    if (!id) {
      console.error("handleReject called with missing id:", id);
      alert("Cannot reject: missing article id (check console).");
      return;
    }
    const note = prompt("Enter rejection note");
    if (note === null) return;
    try {
      await API.put(`/news/${id}/reject`, { reason: note });
      await fetchPendingArticles();
      setMessage("Rejected");
    } catch (err) {
      console.error("Reject error:", err);
      setMessage("Failed to reject");
    }
  };
  const fetchArticleById = async (id) => {
    try {
      const res = await API.get(`/news/${id}`);
      return res.data?.data || res.data;
    } catch (err) {
      console.error("Error loading full article:", err);
      return null;
    }
  };
  useEffect(() => {
  const fetchLanguages = async () => {
    try {
      const res = await API.get("/languages");
      const payload = res.data?.data || res.data || [];
      setLanguages(Array.isArray(payload) ? payload : []);
    } catch (err) {
      console.error("Failed to load languages:", err);
      setLanguages([]);
    }
  };
  fetchLanguages();
}, []);

  const onOpenEdit = async (article) => {
    const full = await fetchArticleById(article._id);

    // backend wraps it in .data
    const data = full?.data || full || article;

    // normalize all possible media formats
    let mediaArray = [];

    if (Array.isArray(data.media) && data.media.length > 0) {
      mediaArray = data.media;
    } else if (Array.isArray(data.media?.items)) {
      mediaArray = data.media.items;
    } else if (data.media && typeof data.media === "object") {
      mediaArray = Object.values(data.media);
    } else if (data.imageUrl) {
      // 🔥 editor posts: use imageUrl as a single media item
      mediaArray = [{ url: data.imageUrl, from: "imageUrl" }];
    }

    console.log("DEBUG: FINAL MEDIA:", mediaArray);

    setEditArticle({
      ...data,
      media: mediaArray,
      category: data?.category?._id ?? data?.category ?? "",
      removeImage: false, // 🔥 track if admin wants to delete image
    });

    setTab("view");

    setTimeout(() => {
      const el = document.getElementById("editArticleForm");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 350);
  };

  // =====================================================
  // FILTER PUBLISHED
  // =====================================================
  const publishedArticles = news.filter((a) => a.status === "published");

  const filteredArticles = publishedArticles.filter((a) => {
    if (!searchQuery.trim()) return true;
    return (
      keywordMatch(a.title, searchQuery) ||
      keywordMatch(getAuthorName(a), searchQuery) ||
      keywordMatch(getCategoryName(a.category), searchQuery)
    );
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600/15 text-indigo-400">
            <span className="text-xl">📰</span>
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-white">
              Manage Articles
            </h1>
            <p className="text-xs text-slate-400">
              Create, review, and manage news articles.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-3">
        <button
          onClick={() => {
            setTab("view");
            setEditArticle(null);
          }}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === "view"
              ? "bg-indigo-600 text-white shadow-md"
              : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
        >
          View Articles
        </button>

        <button
          onClick={() => {
            setTab("add");
            setEditArticle(null);
          }}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === "add"
              ? "bg-emerald-600 text-white shadow-md"
              : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
        >
          Add New Article
        </button>

        {user?.role === "admin" && (
          <button
            onClick={() => {
              setTab("pending");
              setEditArticle(null);
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              tab === "pending"
                ? "bg-amber-500 text-slate-900 shadow-md"
                : "bg-slate-800 text-slate-200 hover:bg-slate-700"
            }`}
          >
            Pending Articles
          </button>
        )}
      </div>

      {/* Alerts */}
      {(message || articleError) && (
        <div>
          {message && (
            <div className="mb-2 rounded-md bg-emerald-500/10 border border-emerald-500/40 px-4 py-2 text-sm text-emerald-200">
              {message}
            </div>
          )}
          {articleError && (
            <div className="mb-2 rounded-md bg-red-500/10 border border-red-500/40 px-4 py-2 text-sm text-red-200">
              {articleError}
            </div>
          )}
        </div>
      )}

      {/* ------------------------ VIEW TAB ------------------------ */}
      {tab === "view" && (
        <div className="space-y-6">
          {/* Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-lg">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Published Articles
                </h2>
                <p className="text-xs text-slate-400">
                  Search and manage all live articles.
                </p>
              </div>
              <div className="w-full max-w-xs">
                <input
                  type="text"
                  placeholder="Search by title, author, or category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="px-5 py-4 space-y-4">
              {loading ? (
                <p className="text-slate-300 text-sm">Loading...</p>
              ) : filteredArticles.length === 0 ? (
                <p className="text-slate-400 text-sm">
                  No published articles found.
                </p>
              ) : (
                filteredArticles.map((article) => (
                  <div
                    key={article._id}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-4 shadow-sm"
                  >
                    <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                      <div>
                        <h3 className="font-semibold text-base text-indigo-200">
                          {article.title}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">
                          ✍️ {getAuthorName(article) || "Unknown author"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          🕒 Created:{" "}
                          {new Date(article.createdAt).toLocaleString()}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          📅 Updated:{" "}
                          {new Date(article.updatedAt).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 mt-2 md:mt-0">
                        <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-[11px] text-slate-300">
                          {getCategoryName(article.category) || "Uncategorized"}
                        </span>
                        {article.language && (
                          <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-[11px] text-slate-300">
                            {article.language}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-slate-200 text-sm mt-3">
                      {(article.content || "").slice(0, 140)}...
                    </p>

                    {article.media?.length > 0 && (
                      <div className="flex gap-2 mt-3 flex-wrap">
                        {article.media.map((m, i) => (
                          <img
                            key={i}
                            src={m.url}
                            className="w-24 h-20 rounded-lg border border-slate-700 object-cover"
                          />
                        ))}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        onClick={() => onOpenEdit(article)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500/90 text-xs font-medium text-slate-900 hover:bg-amber-400"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteArticle(article._id)}
                        className="px-3 py-1.5 rounded-lg bg-red-600/90 text-xs font-medium text-white hover:bg-red-500"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Edit form */}
          {editArticle && (
            <form
              id="editArticleForm"
              onSubmit={handleUpdateArticle}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-5 text-slate-100 shadow-lg"
            >
              <h3 className="flex items-center gap-2 text-lg font-semibold mb-4">
                <span>✏️</span>
                Edit Article
              </h3>

              <input
                type="text"
                value={editArticle.title}
                onChange={(e) =>
                  setEditArticle({ ...editArticle, title: e.target.value })
                }
                className="w-full mb-3 px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-50 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Article title"
              />

              <textarea
                rows={6}
                value={editArticle.content}
                onChange={(e) =>
                  setEditArticle({ ...editArticle, content: e.target.value })
                }
                className="w-full mb-3 px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-50 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Write your article..."
              />

              <div className="grid gap-3 md:grid-cols-3">
                <select
                  value={editArticle.category}
                  onChange={(e) =>
                    setEditArticle({
                      ...editArticle,
                      category: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <select
  value={editArticle.language || ""}
  onChange={(e) =>
    setEditArticle({
      ...editArticle,
      language: e.target.value,
    })
  }
  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
>
  <option value="">Select Language</option>

  {languages.map((lang) => (
    <option key={lang._id} value={lang.name}>
      {lang.name}
    </option>
  ))}
</select>

                <select
                  value={editArticle.status}
                  onChange={(e) =>
                    setEditArticle({
                      ...editArticle,
                      status: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="draft">Draft</option>
                  {user?.role === "admin" && (
                    <option value="published">Published</option>
                  )}
                  <option value="pending">Pending</option>
                </select>
              </div>
              {/* DEBUG MEDIA */}
              {editArticle && (
                <pre className="text-xs text-green-400">
                  {JSON.stringify(editArticle.media, null, 2)}
                </pre>
              )}
              {/* IMAGE MANAGEMENT SECTION */}
              <div className="mt-4 border border-slate-800 rounded-xl p-4">
                <h4 className="text-sm font-semibold mb-3 text-indigo-300">
                  Article Image / Media
                </h4>

                {/* SHOW EXISTING IMAGE */}
                {editArticle?.media?.length > 0 && editArticle.media[0]?.url ? (
                  <div>
                    <img
                      src={editArticle.media[0].url}
                      className="w-full max-w-md rounded-lg border border-slate-700 object-cover mb-3"
                      alt="Existing media"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setEditArticle((prev) => ({
                          ...prev,
                          media: [],
                          imageUrl: "", // 🔥 clear editor image
                          removeImage: true, // 🔥 backend will blank imageUrl
                        }))
                      }
                      className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm"
                    >
                      Remove Image
                    </button>
                  </div>
                ) : (
                  <p className="text-slate-400 text-sm mb-3">
                    No image uploaded.
                  </p>
                )}

                {/* UPLOAD NEW IMAGE */}
                <div className="mt-4">
                  <label className="block text-sm font-medium text-slate-200 mb-2">
                    Upload New Image
                  </label>

                  <UploadMedia
                    multiple={false}
                    onComplete={(files) => {
                      const mapped = files.map((f) => ({
                        url: f.url,
                        providerId: f.providerId,
                        kind: f.kind,
                      }));

                      setEditArticle((prev) => ({
                        ...prev,
                        media: mapped,
                        // 🔥 for editor articles, backend uses imageUrl
                        imageUrl: mapped[0]?.url || prev.imageUrl || "",
                        removeImage: false, // since we now have an image again
                      }));
                    }}
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                >
                  Update
                </button>
                <button
                  type="button"
                  onClick={() => setEditArticle(null)}
                  className="bg-slate-600 hover:bg-slate-500 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ------------------------ PENDING TAB ------------------------ */}
      {tab === "pending" && user?.role === "admin" && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-lg">
          <div className="px-5 py-4 border-b border-slate-800">
            <h2 className="text-lg font-semibold text-white">
              Pending Articles
            </h2>
            <p className="text-xs text-slate-400">
              Approve or reject articles waiting for review.
            </p>
          </div>

          <div className="px-5 py-4 space-y-4">
            {news.length === 0 ? (
              <p className="text-slate-400 text-sm">No pending articles.</p>
            ) : (
              news.map((article) => (
                <div
                  key={article._id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-4 shadow-sm"
                >
                  <h3 className="font-semibold text-base text-slate-50">
                    {article.title}
                  </h3>

                  <p className="text-xs text-slate-400 mt-1">
                    Author: {getAuthorName(article) || "Unknown"}
                  </p>

                  <p className="text-[11px] text-slate-500">
                    Created: {new Date(article.createdAt).toLocaleString()}
                  </p>

                  <p className="mt-2 text-sm text-slate-200">
                    {article.summary || (article.content || "").slice(0, 140)}
                    ...
                  </p>

                  {article.media?.length > 0 && (
                    <div className="flex gap-2 mt-3 flex-wrap">
                      {article.media.map((m, i) => (
                        <img
                          key={i}
                          src={m.url}
                          className="w-24 h-20 rounded-lg border border-slate-700 object-cover"
                        />
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      onClick={() => handleApprove(article._id)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-medium"
                    >
                      Approve
                    </button>
                    <button
  onClick={() => approveBreaking(article._id)}
  className="breaking-btn"
>
  <span className="fire">🔥</span>
  Approve as Breaking
</button>

                    <button
                      onClick={() => handleReject(article._id)}
                      className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-medium"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => onOpenEdit(article)}
                      className="bg-amber-500 hover:bg-amber-400 text-slate-900 px-3 py-1.5 rounded-lg text-xs font-medium"
                    >
                      View / Edit
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ------------------------ ADD TAB ------------------------ */}
      {tab === "add" && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-lg">
          {/* Card header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600/20 text-indigo-400">
                <span className="text-xl leading-none">+</span>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Add New Article
                </h2>
                <p className="text-xs text-slate-400">
                  Fill in the details and upload media for this news article.
                </p>
              </div>
            </div>
          </div>

          {/* Form */}
          <form
            onSubmit={handleAddArticle}
            className="px-5 pb-6 pt-4 space-y-5"
          >
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-1">
                Title
              </label>
              <input
                type="text"
                placeholder="Enter article title"
                value={newArticle.title}
                onChange={(e) =>
                  setNewArticle({ ...newArticle, title: e.target.value })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Content */}
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-1">
                Content
              </label>
              <textarea
                rows={8}
                placeholder="Write the full news content here..."
                value={newArticle.content}
                onChange={(e) =>
                  setNewArticle({ ...newArticle, content: e.target.value })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Category / Language / Status */}
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-slate-200 mb-1">
                  Category
                </label>
                <select
                  value={newArticle.category}
                  onChange={(e) =>
                    setNewArticle({ ...newArticle, category: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

             <div>
  <label className="block text-sm font-medium text-slate-200 mb-1">
    Language
  </label>

  <select
    value={newArticle.language}
    onChange={(e) =>
      setNewArticle({
        ...newArticle,
        language: e.target.value,
      })
    }
    className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
  >
    <option value="">Select Language</option>

    {languages.map((lang) => (
      <option key={lang._id} value={lang.name}>
        {lang.name}
      </option>
    ))}
  </select>
</div>

              <div>
                <label className="block text-sm font-medium text-slate-200 mb-1">
                  Status
                </label>
                <select
                  value={newArticle.status}
                  onChange={(e) =>
                    setNewArticle({ ...newArticle, status: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="draft">Draft</option>
                  {user?.role === "admin" && (
                    <option value="published">Published</option>
                  )}
                </select>
              </div>
            </div>

            {/* Upload Media */}
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">
                Upload Media
              </label>
              <div className="rounded-lg border border-dashed border-slate-600 bg-slate-950/40 px-4 py-4">
                <UploadMedia multiple={true} onComplete={setMedia} />
                {media.length > 0 && (
                  <div className="flex gap-3 mt-3 flex-wrap">
                    {media.map((m, i) => (
                      <img
                        key={i}
                        src={m.url}
                        className="w-24 h-20 rounded-lg border border-slate-700 object-cover"
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between pt-2">
              <p className="text-[11px] text-slate-500">
                Note: Non-admins will submit as{" "}
                <span className="font-semibold text-slate-300">pending</span>{" "}
                for approval.
              </p>
              <button
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-lg text-sm font-semibold"
                type="submit"
              >
                Add Article
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

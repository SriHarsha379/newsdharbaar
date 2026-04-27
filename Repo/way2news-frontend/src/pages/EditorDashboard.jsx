// src/pages/EditorDashboard.jsx
// Edited to ensure language saved exactly as selected in UI (prefer code -> name -> _id fallback)

import { useState, useEffect, useContext } from "react";
import API from "../api/axios";
import { useAuth } from "../context/AuthContext";
import UploadMedia from "../components/UploadMedia"; // ✅
import { LanguageContext } from "../context/LanguageContext"; // ✅
import EditorHeader from "../components/editor-ui/EditorHeader"; // ✅

const EditorDashboard = () => {
  const { user } = useAuth();
  const { language: contextLanguage } = useContext(LanguageContext); // may be 'all' or a code/id

  const [articles, setArticles] = useState([]);
  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "",
    language:
      contextLanguage && contextLanguage !== "all" ? contextLanguage : "en", // default
    status: "draft",
  });

  const [languages, setLanguages] = useState([]); // added
  const [media, setMedia] = useState([]); // ✅

  const handleMediaComplete = (uploadedArray) => {
    setMedia(uploadedArray); // stores cloudinary upload result
  };

  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState({
    category: "All",
    status: "All",
    search: "",
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stageMode, setStageMode] = useState(false);

  // ============================================
  // STRICT KEYWORD MATCH
  // ============================================
  const keywordMatch = (text, query) => {
    if (!text || !query) return false;
    const q = query.toLowerCase().trim();
    if (q.length < 1) return false;
    const words = text
      .toLowerCase()
      .split(/[\s,.\-:;!?()]+/)
      .filter(Boolean);
    return words.includes(q);
  };

  // ============================================
  // LOAD LANGUAGES
  // ============================================
  useEffect(() => {
    const loadLanguages = async () => {
      try {
        const res = await API.get("/languages");
        const payload = (res.data && (res.data.data || res.data)) || [];
        setLanguages(Array.isArray(payload) ? payload : []);
      } catch (err) {
        console.error("Failed to load languages:", err);
        setLanguages([]);
      }
    };
    loadLanguages();
  }, []);

  // if context language changes (site-wide), prefill form language when not editing
  useEffect(() => {
    if (!editingId && contextLanguage && contextLanguage !== "all") {
      setForm((s) => ({ ...s, language: contextLanguage }));
    }
  }, [contextLanguage, editingId]);

  // ============================================
  // FETCH EDITOR ARTICLES
  // ============================================
  const loadArticles = async () => {
    setLoading(true);
    try {
      const res = await API.get("/news/my/articles");
      const data = res?.data?.data;
      const list = Array.isArray(data) ? data : data?.items ?? [];
      setArticles(list);
      setMessage("");
    } catch (err) {
      console.error("❌ Error fetching editor articles:", err);
      setMessage("Failed to load your articles.");
      setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArticles();
  }, []);

  const handleChange = (e) =>
    setForm((s) => ({ ...s, [e.target.name]: e.target.value }));

  // helper to normalize language value from item (prefer code -> name -> _id)
  const normalizeLangValue = (langField) => {
    if (!langField) return "";
    if (typeof langField === "string") return langField;
    // langField is object
    return langField.code || langField.name || langField._id || "";
  };

  // ============================================
  // CREATE / UPDATE Article
  // ============================================
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setSaving(true);

    if (user?.role === "editor" && user?.isApproved === false) {
      setMessage("⛔ Your account is pending approval.");
      setSaving(false);
      return;
    }

    try {
      // build media payload
      const mediaPayload = media.map((m) => ({
        url: m.url,
        providerId: m.providerId,
        kind: m.kind,
      }));

      // ✅ find current article (only when editing) so we can keep old image if no new upload
      const currentlyEditing = editingId
        ? articles.find((a) => a._id === editingId)
        : null;

      // ✅ MAIN IMAGE:
      const primaryImageUrl =
        media[0]?.url || currentlyEditing?.imageUrl || "";

      // Determine the label/name to send for language:
      let languageToSend = form.language;
      if (languages && languages.length > 0) {
        const matched = languages.find((l) => {
          const lId = l._id ? String(l._id) : undefined;
          return (
            (l.code && l.code === form.language) ||
            (l.name && l.name === form.language) ||
            (lId && lId === String(form.language))
          );
        });
        if (matched) {
          languageToSend = matched.name || matched.code || String(matched._id);
        }
      }

      const payload = {
        title: form.title,
        content: form.content,
        category: form.category,
        status: form.status,
        media: mediaPayload,
        language: languageToSend,
        imageUrl: primaryImageUrl,
      };

      // Editors cannot publish directly
      if (user?.role !== "admin") {
        if (payload.status === "published") payload.status = "pending";
      }

      if (editingId) {
        const editing = currentlyEditing;

        if (editing?.status === "published" && stageMode) {
          try {
            await API.put(`/news/${editingId}/stage`, {
              ...payload,
            });
            setMessage("✅ Edits staged for admin approval.");
          } catch {
            await API.put(`/news/${editingId}`, payload);
            setMessage("✅ Edits submitted (staged) for admin approval.");
          }
        } else {
          await API.put(`/news/${editingId}`, payload);
          setMessage("✅ Article updated successfully!");
        }
      } else {
        if (user?.role !== "admin") payload.status = "pending";
        await API.post("/news", payload);
        setMessage("✅ New article created!");
      }

      await loadArticles();
      setForm({
        title: "",
        content: "",
        category: "",
        language:
          contextLanguage && contextLanguage !== "all"
            ? contextLanguage
            : "en",
        status: "draft",
      });
      setEditingId(null);
      setStageMode(false);
      setMedia([]);
    } catch (err) {
      console.error("❌ Error saving article:", err);
      const serverMsg = err?.response?.data?.message;
      setMessage(
        serverMsg ? `Failed: ${serverMsg}` : "Failed to save article."
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // EDIT Article
  // ============================================
  const handleEdit = (item) => {
    setForm({
      title: item.title || "",
      content: item.content || "",
      category: item.category || "",
      language: normalizeLangValue(item.language) || "en",
      status: item.status || "draft",
    });

    setMedia(item.media || []);
    setEditingId(item._id);
    setStageMode(item.status === "published");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ============================================
  // DELETE Article
  // ============================================
  const handleDelete = async (id) => {
    if (!window.confirm("🗑️ Delete this article?")) return;
    try {
      await API.delete(`/news/${id}`);
      setMessage("🗑️ Article deleted successfully!");
      await loadArticles();
    } catch (err) {
      console.error("❌ Error deleting article:", err);
      setMessage("Failed to delete article.");
    }
  };

  // ============================================
  // FILTER + STRICT SEARCH
  // ============================================
  const filteredArticles = articles.filter((item) => {
    const matchCategory =
      filter.category === "All" || item.category === filter.category;

    const matchStatus =
      filter.status === "All" || item.status === filter.status;

    const matchSearch =
      filter.search.trim() === "" ||
      keywordMatch(item.title, filter.search.trim());

    return matchCategory && matchStatus && matchSearch;
  });

  // ============================================
  // UI (Dark theme like Admin)
  // ============================================
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top bar is separate component */}
      <EditorHeader />

      <main className="py-8">
        {/* Big central dark container, like Admin */}
        <div className="max-w-6xl mx-auto px-4">
          <div className="rounded-3xl bg-slate-900 border border-slate-800 shadow-xl p-6 md:p-8">
            {/* Header row */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 text-xl">
                  🧑‍💻
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold">
                    Editor Dashboard
                  </h1>
                  {user && (
                    <p className="text-sm text-slate-400">
                      Welcome,{" "}
                      <span className="font-semibold">
                        {user.name || user.email}
                      </span>{" "}
                      👋
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-indigo-500/10 border border-indigo-500/40 px-4 py-2 text-xs text-indigo-200 max-w-xs">
                Articles you create here will be{" "}
                <span className="font-semibold">sent to Admin for approval</span>.
              </div>
            </div>

            {/* Message banner */}
            {message && (
              <div className="mb-5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200">
                {message}
              </div>
            )}

            {/* CREATE / EDIT CARD */}
            <section className="rounded-2xl bg-slate-950/40 border border-slate-800/80 p-5 md:p-6 mb-8">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <span>{editingId ? "✏️" : "📰"}</span>
                <span>{editingId ? "Edit Article" : "Create New Article"}</span>
              </h3>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Title / Category / Language */}
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-200 mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      name="title"
                      placeholder="Title"
                      value={form.title}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-200 mb-1">
                      Category
                    </label>
                    <select
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    >
                      <option value="">Select Category</option>
                      <option value="Politics">Politics</option>
                      <option value="Tech">Tech</option>
                      <option value="Sports">Sports</option>
                      <option value="Business">Business</option>
                      <option value="Technology">Technology</option>
                      <option value="Entertainment">Entertainment</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-200 mb-1">
                      Language
                    </label>
                    <select
                      name="language"
                      value={form.language}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    >
                      <option value="">Select Language</option>
                      {languages.length === 0 && (
                        <option value="en">English</option>
                      )}
                      {languages.map((l) => {
                        const value = l.code || l.name || l._id;
                        const label = l.name || l.code || String(l._id);
                        return (
                          <option key={String(value)} value={value}>
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* Content */}
                <div>
                  <label className="block text-sm font-medium text-slate-200 mb-1">
                    Content
                  </label>
                  <textarea
                    name="content"
                    placeholder="Write your article here..."
                    value={form.content}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    rows="6"
                    required
                  ></textarea>
                </div>

                {/* Upload Media */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-200">
                    Upload Media
                  </label>
                  <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/60 px-4 py-4">
                    <UploadMedia multiple={true} onComplete={handleMediaComplete} />
                    {media.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-3">
                        {media.map((m, i) => (
                          <img
                            key={i}
                            src={m.url}
                            alt="media"
                            className="w-24 h-20 rounded-xl border border-slate-700 object-cover"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    First image will be used as the cover image.
                  </p>
                </div>

                {/* Status / Stage / Submit */}
                <div className="flex flex-wrap gap-4 items-center justify-between pt-2">
                  <div className="flex flex-wrap gap-4 items-center">
                    <select
                      name="status"
                      value={form.status}
                      onChange={handleChange}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="draft">Draft</option>
                      <option value="pending">Pending</option>
                      {user?.role === "admin" && (
                        <option value="published">Published</option>
                      )}
                    </select>

                    <label className="inline-flex items-center gap-2 text-xs text-slate-400">
                      <input
                        type="checkbox"
                        checked={stageMode}
                        onChange={(e) => setStageMode(e.target.checked)}
                        disabled={
                          !editingId ||
                          articles.find((a) => a._id === editingId)?.status !==
                            "published"
                        }
                      />
                      <span>Stage edits (don&apos;t overwrite live)</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className={`px-5 py-2 rounded-lg text-sm font-semibold text-white shadow-sm ${
                      saving
                        ? "bg-slate-500 cursor-not-allowed"
                        : "bg-indigo-600 hover:bg-indigo-500"
                    }`}
                  >
                    {saving
                      ? editingId
                        ? "Updating..."
                        : "Saving..."
                      : editingId
                      ? "Update Article"
                      : "Submit for Review"}
                  </button>
                </div>
              </form>
            </section>

            {/* FILTER BAR */}
            <section className="rounded-2xl bg-slate-950/40 border border-slate-800/80 p-4 md:p-5 mb-6">
              <div className="flex flex-wrap gap-4 items-center justify-between">
                <input
                  type="text"
                  placeholder="🔍 Search by title..."
                  value={filter.search}
                  onChange={(e) =>
                    setFilter({ ...filter, search: e.target.value })
                  }
                  className="flex-1 min-w-[180px] rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />

                <div className="flex flex-wrap gap-3">
                  <select
                    value={filter.category}
                    onChange={(e) =>
                      setFilter({ ...filter, category: e.target.value })
                    }
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="All">All Categories</option>
                    <option value="Politics">Politics</option>
                    <option value="Tech">Tech</option>
                    <option value="Sports">Sports</option>
                    <option value="Business">Business</option>
                    <option value="Entertainment">Entertainment</option>
                    <option value="Other">Other</option>
                  </select>

                  <select
                    value={filter.status}
                    onChange={(e) =>
                      setFilter({ ...filter, status: e.target.value })
                    }
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="All">All Status</option>
                    <option value="draft">Draft</option>
                    <option value="pending">Pending</option>
                    <option value="published">Published</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>
            </section>

            {/* ARTICLE LIST */}
            <section className="space-y-4">
              {loading ? (
                <p className="text-center text-slate-400 text-sm">
                  Loading articles...
                </p>
              ) : filteredArticles.length === 0 ? (
                <p className="text-center text-slate-400 text-sm">
                  No articles found.
                </p>
              ) : (
                filteredArticles.map((item) => {
                  const created = new Date(item.createdAt).toLocaleString();
                  const updated = new Date(item.updatedAt).toLocaleString();
                  const published = item.publishedAt
                    ? new Date(item.publishedAt).toLocaleString()
                    : "Not Published";

                  let statusClass =
                    "bg-slate-800/80 text-slate-100 border-slate-700";
                  if (item.status === "published") {
                    statusClass =
                      "bg-emerald-500/10 text-emerald-200 border-emerald-500/40";
                  } else if (item.status === "pending") {
                    statusClass =
                      "bg-amber-500/10 text-amber-200 border-amber-500/40";
                  } else if (item.status === "rejected") {
                    statusClass =
                      "bg-red-500/10 text-red-200 border-red-500/40";
                  }

                  return (
                    <div
                      key={item._id}
                      className="p-4 md:p-5 border border-slate-800 rounded-2xl bg-slate-950/60"
                    >
                      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-2">
                        <div>
                          <h4 className="text-base md:text-lg font-semibold text-slate-50">
                            {item.title}
                          </h4>
                          <p className="text-xs text-slate-400 mt-1">
  {item.category
    ? typeof item.category === "string"
      ? item.category
      : item.category.name || item.category._id
    : "Uncategorized"}
</p>

                        </div>

                        <div className="flex flex-wrap gap-2 items-center">
                          <span
                            className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold ${statusClass}`}
                          >
                            {item.status.toUpperCase()}
                          </span>
                          <span className="inline-flex items-center rounded-full bg-slate-800 px-3 py-1 text-[11px] text-slate-100">
                            {item.language &&
                              (typeof item.language === "string"
                                ? item.language
                                : item.language.name ||
                                  item.language.code ||
                                  item.language._id)}
                          </span>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-400 space-y-1 mb-3">
                        <p>
                          👤 Author:{" "}
                          <span className="font-medium text-slate-100">
                            {item.author?.name || user.name}
                          </span>
                        </p>
                        <p>🕒 Created: {created}</p>
                        <p>🔄 Updated: {updated}</p>
                        <p>📢 Published At: {published}</p>
                      </div>

                      <p className="text-sm text-slate-100 mb-3">
                        {item.content?.length > 120
                          ? item.content.slice(0, 120) + "..."
                          : item.content}
                      </p>

                      {/* Media Preview */}
                      {item.media && item.media.length > 0 && (
                        <div className="flex gap-2 my-2 flex-wrap">
                          {item.media.map((m, i) => (
                            <img
                              key={i}
                              src={m.url}
                              alt="media"
                              className="w-28 h-20 rounded-xl object-cover border border-slate-700"
                            />
                          ))}
                        </div>
                      )}

                      {item.pendingEdits && (
                        <div className="mb-3 p-3 border border-amber-500/40 rounded-xl bg-amber-500/10">
                          <div className="text-sm font-medium text-amber-100 mb-1">
                            Your staged edits (preview)
                          </div>
                          <div className="text-xs text-amber-100 space-y-1">
                            {Object.entries(item.pendingEdits).map(
                              ([k, v]) => (
                                <div key={k}>
                                  <strong>{k}:</strong>{" "}
                                  {String(v).slice(0, 200)}
                                  {String(v).length > 200 ? "..." : ""}
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => handleEdit(item)}
                          className="bg-amber-500 hover:bg-amber-400 text-white px-3 py-1.5 rounded-lg text-sm"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(item._id)}
                          className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default EditorDashboard;

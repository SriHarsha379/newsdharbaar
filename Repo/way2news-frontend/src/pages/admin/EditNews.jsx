// src/pages/admin/EditNews.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../api/axios";
import UploadMedia from "../../components/UploadMedia";

export default function EditNews() {
  const { id } = useParams();
  const navigate = useNavigate();

  // form fields
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [language, setLanguage] = useState("en");
  const [tagsInput, setTagsInput] = useState("");
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");

  // helpers & UI state
  const [languages, setLanguages] = useState([]);
  const [media, setMedia] = useState([]); // { url, providerId, kind }[]
  const [loading, setLoading] = useState(false);
  const [loadingArticle, setLoadingArticle] = useState(true);
  const [error, setError] = useState("");

  // Load categories (admin endpoint)
  useEffect(() => {
    const loadCats = async () => {
      try {
        const res = await API.get("/api/admin/categories");
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        setCategories(list);
        if (list.length && !selectedCategory) {
          setSelectedCategory(list[0].name);
        }
      } catch (err) {
        console.error("Failed to fetch categories:", err);
        setCategories([]);
      }
    };
    loadCats();
  }, [selectedCategory]);

  // Load languages (public)
  useEffect(() => {
    const loadLangs = async () => {
      try {
        const res = await API.get("/api/languages");
        const langs = res?.data?.data || res?.data || [];
        setLanguages(langs);
        if (langs && langs.length) {
          const hasEn = langs.find((l) => l.code === "en");
          const defaultLang = hasEn ? "en" : langs[0].code;
          setLanguage((prev) => prev || defaultLang);
        }
      } catch (err) {
        console.error("Failed to fetch languages:", err);
        setLanguages([
          { code: "en", name: "English" },
          { code: "hi", name: "Hindi" },
        ]);
      }
    };
    loadLangs();
  }, []);

  // Load article details
  useEffect(() => {
    const loadArticle = async () => {
      setLoadingArticle(true);
      try {
        const res = await API.get(`/api/news/${id}`);
        const data = res?.data?.data || res?.data;
        if (!data) throw new Error("Article not found");

        setTitle(data.title || "");
        setSummary(data.summary || "");
        setContent(data.content || "");
        setLanguage(data.language || "en");
        setSelectedCategory(data.category || "");
        setTagsInput(Array.isArray(data.tags) ? data.tags.join(", ") : (data.tags || ""));
        // set media if present in article, normalize to array of objects
        if (Array.isArray(data.media) && data.media.length) {
          setMedia(data.media.map((m) => ({
            url: m.url || m.src || m.path,
            providerId: m.providerId || m.id || null,
            kind: m.kind || "image",
          })));
        } else {
          setMedia([]);
        }
      } catch (err) {
        console.error("Failed to load article:", err);
        setError(err?.response?.data?.message || err.message || "Could not load article");
      } finally {
        setLoadingArticle(false);
      }
    };

    if (id) loadArticle();
  }, [id]);

  const parseTags = (str) =>
    (str || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

  // media upload callback from UploadMedia
  const handleMediaComplete = (uploadedArray) => {
    setMedia(uploadedArray);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) return alert("Title is required");
    if (!selectedCategory) return alert("Please choose a category");

    const payload = {
      title: title.trim(),
      summary: summary.trim(),
      content,
      category: selectedCategory,
      language,
      tags: parseTags(tagsInput),
      media: media.map((m) => ({
        url: m.url,
        providerId: m.providerId,
        kind: m.kind,
      })),
    };

    try {
      setLoading(true);
      const res = await API.put(`/api/news/${id}`, payload);
      if (res.data?.success) {
        alert("Article updated successfully");
        navigate("/admin/news");
      } else {
        alert(res.data?.message || "Failed to update article");
      }
    } catch (err) {
      console.error("Update error:", err);
      alert(err.response?.data?.message || err.message || "Server error");
    } finally {
      setLoading(false);
    }
  };

  if (loadingArticle) {
    return <div className="p-6 text-center text-gray-600">Loading article…</div>;
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">✏️ Edit Article</h1>

      <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow-md space-y-4">
        {/* Title */}
        <div>
          <label className="block text-sm font-medium mb-1">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border p-2 rounded"
            placeholder="Headline..."
            required
          />
        </div>

        {/* Summary */}
        <div>
          <label className="block text-sm font-medium mb-1">Summary</label>
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full border p-2 rounded"
            rows={3}
            placeholder="Short summary..."
          />
        </div>

        {/* Content */}
        <div>
          <label className="block text-sm font-medium mb-1">Content</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full border p-2 rounded"
            rows={8}
            placeholder="Full article content..."
            required
          />
        </div>

        {/* Upload Media */}
        <div>
          <label className="block text-sm font-medium mb-2">Upload Media</label>
          <UploadMedia multiple={true} onComplete={handleMediaComplete} initialFiles={media} />

          {/* Preview selected media */}
          {media.length > 0 && (
            <div className="flex gap-3 mt-3 flex-wrap">
              {media.map((m, i) => (
                <img
                  key={i}
                  src={m.url}
                  alt=""
                  className="w-24 h-20 rounded border object-cover"
                />
              ))}
            </div>
          )}
        </div>

        {/* Category + Language + Tags */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Category */}
          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full border p-2 rounded"
              required
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c._id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Language */}
          <div>
            <label className="block text-sm font-medium mb-1">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full border p-2 rounded"
              required
            >
              {languages.length === 0 && <option value="en">English</option>}
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium mb-1">Tags</label>
            <input
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full border p-2 rounded"
              placeholder="india, news, politics"
            />
          </div>
        </div>

        {error && <div className="text-red-600">{error}</div>}

        {/* Submit */}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-4 py-2 bg-indigo-600 text-white rounded"
            disabled={loading}
          >
            {loading ? "Saving..." : "Save Changes"}
          </button>

          <button
            type="button"
            className="px-4 py-2 border rounded"
            onClick={() => {
              // reset to current loaded article state (no full reset)
              // reload article could be implemented; here we simply navigate back
              navigate(-1);
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

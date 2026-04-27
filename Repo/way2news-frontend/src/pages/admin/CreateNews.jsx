// src/pages/admin/CreateNews.jsx
import React, { useEffect, useState } from "react";
import API from "../../api/axios";
import UploadMedia from "../../components/UploadMedia"; // ✅ ADDED

export default function CreateNews() {
  // form state
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [language, setLanguage] = useState("en");
  const [tagsInput, setTagsInput] = useState("");
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");

  const [media, setMedia] = useState([]); // ✅ uploaded media list

  const [languages, setLanguages] = useState([]); // fetched languages
  const [loading, setLoading] = useState(false);

  // Load categories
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

  // Load languages (public endpoint)
  useEffect(() => {
    const loadLangs = async () => {
      try {
        const res = await API.get("/api/languages");
        // server response shape: { success: true, data: [...] } or just [...]
        const langs = res?.data?.data || res?.data || [];
        setLanguages(langs);

        // set sensible default: prefer english ('en') if present, otherwise first entry
        if (langs && langs.length) {
          const hasEn = langs.find((l) => l.code === "en");
          const defaultLang = hasEn ? "en" : langs[0].code;
          setLanguage((prev) => prev || defaultLang);
        }
      } catch (err) {
        console.error("Failed to fetch languages:", err);
        // fallback minimal list
        setLanguages([
          { code: "en", name: "English" },
          { code: "hi", name: "Hindi" },
        ]);
      }
    };
    loadLangs();
  }, []);

  const parseTags = (str) =>
    (str || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

  // Handle upload response
  const handleMediaComplete = (uploadedArray) => {
    setMedia(uploadedArray);
  };

  // Submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) return alert("Title is required");
    if (!selectedCategory) return alert("Please select a category");

    // ✅ pick main image from first uploaded media
    const primaryImageUrl = media[0]?.url || "";

    const payload = {
      title: title.trim(),
      summary: summary.trim(),
      content,
      category: selectedCategory,
      language,
      tags: parseTags(tagsInput),

      // 🔥 MAIN FIX: send imageUrl so backend can save it
      imageUrl: primaryImageUrl,

      // (optional) still send media array if you later add it to schema
      media: media.map((m) => ({
        url: m.url,
        providerId: m.providerId,
        kind: m.kind,
      })),
    };

    try {
      setLoading(true);
      const res = await API.post("/api/news", payload);

      if (res.data?.success) {
        alert("News created successfully");

        setTitle("");
        setSummary("");
        setContent("");
        setTagsInput("");
        setMedia([]); // reset media
        // keep selectedCategory/language as-is for convenience
      } else {
        alert(res.data?.message || "Failed to create news");
      }
    } catch (err) {
      console.error("Create news error:", err);
      alert(err.response?.data?.message || "Server error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">➕ Create News</h1>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-4 rounded shadow-md space-y-4"
      >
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
          />
        </div>

        {/* Upload Media */}
        <div>
          <label className="block text-sm font-medium mb-2">Upload Media</label>
          <UploadMedia multiple={true} onComplete={handleMediaComplete} />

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
              {categories.length === 0 && <option>No categories</option>}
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

        {/* Submit */}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white rounded"
            disabled={loading}
          >
            {loading ? "Creating..." : "Create News"}
          </button>

          <button
            type="button"
            className="px-4 py-2 border rounded"
            onClick={() => {
              setTitle("");
              setSummary("");
              setContent("");
              setTagsInput("");
              setMedia([]);
            }}
          >
            Reset
          </button>
        </div>
      </form>
    </div>
  );
}

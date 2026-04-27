// src/pages/NewsDashboard.jsx
import React, { useEffect, useState } from "react";
import API from "../api/axios"; 
import { useAuth } from "../context/AuthContext";

const NewsDashboard = () => {
  const { user } = useAuth();

  const [newsList, setNewsList] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState(null);

  // Fetch user and news
  useEffect(() => {
    const loadData = async () => {
      try {
        // 🧑‍💼 Fetch user from backend (AuthContext may not have fresh DB data)
        const userRes = await API.get("/auth/me");
        const currentUser = userRes.data;

        // Save to context? optional

        // 📌 Choose correct endpoint
        const endpoint =
          currentUser.role === "editor" && !currentUser.isApproved
            ? "/news/published"
            : "/news";

        const newsRes = await API.get(endpoint);
        setNewsList(newsRes.data);
      } catch (err) {
        console.error("Dashboard load error:", err);
      }
    };

    loadData();
  }, []);

  // Create or update news
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (user?.role === "editor" && !user?.isApproved) {
      alert("⛔ You are not approved yet. You can only view published news.");
      return;
    }

    try {
      if (editingId) {
        // ✏️ Update news
        await API.put(`/news/${editingId}`, { title, content });
        alert("News updated!");
      } else {
        // 🆕 Create news
        await API.post("/news", { title, content });
        alert("News created!");
      }

      // Refresh news
      const listRes = await API.get("/news");
      setNewsList(listRes.data);

      setTitle("");
      setContent("");
      setEditingId(null);
    } catch (err) {
      console.error("Save failed:", err);
      alert("Error saving news");
    }
  };

  const handleEdit = (news) => {
    setTitle(news.title);
    setContent(news.content);
    setEditingId(news._id);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">📰 News Dashboard</h1>

      {/* Pending Editor Warning */}
      {user?.role === "editor" && !user?.isApproved && (
        <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 mb-4">
          ⚠️ Your account is pending admin approval. You can view published news only.
        </div>
      )}

      {/* Create / Edit form (Only approved editors + admin) */}
      {(user?.isApproved || user?.role === "admin") && (
        <form onSubmit={handleSubmit} className="mb-6 space-y-2">
          <input
            type="text"
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="border p-2 w-full rounded"
            required
          />
          <textarea
            placeholder="Content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="border p-2 w-full rounded"
            required
          ></textarea>

          <button
            type="submit"
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            {editingId ? "Update News" : "Create News"}
          </button>
        </form>
      )}

      {/* News List */}
      <h2 className="text-xl font-semibold mb-2">All News</h2>
      {newsList.length === 0 ? (
        <p>No news found.</p>
      ) : (
        newsList.map((news) => (
          <div key={news._id} className="border p-4 mb-3 rounded">
            <h3 className="font-bold">{news.title}</h3>
            <p>{news.content}</p>
            <p className="text-sm text-gray-500">
              Status: {news.status || "draft"}
            </p>

            {(user?.isApproved || user?.role === "admin") && (
              <button
                onClick={() => handleEdit(news)}
                className="mt-2 bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600"
              >
                Edit
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
};

export default NewsDashboard;

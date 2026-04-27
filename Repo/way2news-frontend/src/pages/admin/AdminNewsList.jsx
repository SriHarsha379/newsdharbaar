// src/pages/admin/AdminNewsList.jsx
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
// <-- use the same axios instance your other pages use
import API from "../../api/axios";

export default function AdminNewsList() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const loadNews = async () => {
    try {
      setLoading(true);
      // match your backend path used elsewhere (/api/news)
      const res = await API.get("/api/news");
      // controller responses vary — try multiple shapes
      const items =
        res.data?.data?.items ||
        res.data?.items ||
        res.data?.data ||
        res.data ||
        [];
      setNews(Array.isArray(items) ? items : []);
    } catch (err) {
      console.error("Failed to fetch news:", err);
      setNews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this article?")) return;

    try {
      await API.delete(`/api/news/${id}`);
      alert("News deleted");
      loadNews();
    } catch (err) {
      console.error("Delete error:", err);
      alert(err.response?.data?.message || "Failed to delete");
    }
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">📰 All News</h1>

        <button
          onClick={() => navigate("/admin/news/create")}
          className="px-4 py-2 bg-blue-600 text-white rounded"
        >
          + Create News
        </button>
      </div>

      {loading && <p>Loading...</p>}

      {!loading && news.length === 0 && (
        <p className="text-gray-600">No news articles found.</p>
      )}

      {!loading && news.length > 0 && (
        <table className="w-full border text-left">
          <thead>
            <tr className="bg-gray-100">
              <th className="p-2 border">Title</th>
              <th className="p-2 border">Author</th>
              <th className="p-2 border">Category</th>
              <th className="p-2 border">Status</th>
              <th className="p-2 border">Published</th>
              <th className="p-2 border">Actions</th>
            </tr>
          </thead>
          <tbody>
            {news.map((item) => (
              <tr key={item._id} className="border-b">
                <td className="p-2 border">{item.title}</td>

                <td className="p-2 border">
                  {item.author?.name || item.author?.email || "—"}
                </td>

                <td className="p-2 border">
                  {typeof item.category === "string"
                    ? item.category
                    : item.category?.name || "—"}
                </td>

                <td className="p-2 border">{item.status}</td>

                <td className="p-2 border">
                  {item.publishedAt
                    ? new Date(item.publishedAt).toLocaleString()
                    : "—"}
                </td>

                <td className="p-2 border space-x-2">
                  <Link
                    to={`/admin/news/edit/${item._id}`}
                    className="px-3 py-1 bg-yellow-500 text-white rounded"
                  >
                    Edit
                  </Link>

                  <button
                    onClick={() => handleDelete(item._id)}
                    className="px-3 py-1 bg-red-600 text-white rounded"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// src/pages/BreakingNews.jsx

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../../api/axios";

/**
 * ============================================================
 * 🔗 BACKEND BASE URL
 * ------------------------------------------------------------
 * Images are served from backend (port 5000),
 * NOT from frontend (port 5173)
 * ============================================================
 */
const IMAGE_BASE_URL = "http://localhost:5000";

/**
 * ============================================================
 * 🖼️ SAFE IMAGE URL RESOLVER (SAME BEHAVIOR AS HOME)
 * ------------------------------------------------------------
 * Handles:
 * 1. Full URL        → https://...
 * 2. With slash      → /uploads/...
 * 3. Without slash   → uploads/...
 * 4. Missing image   → fallback
 * ============================================================
 */
const resolveImageUrl = (imageUrl) => {
  if (!imageUrl) return "/no-image.jpg";

  // If backend already sends full URL
  if (imageUrl.startsWith("http")) return imageUrl;

  // Ensure slash before path
  if (!imageUrl.startsWith("/")) {
    return `${IMAGE_BASE_URL}/${imageUrl}`;
  }

  return `${IMAGE_BASE_URL}${imageUrl}`;
};

export default function BreakingNews() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);

  /**
   * ============================================================
   * 🔥 FETCH ALL BREAKING NEWS
   * ============================================================
   */
  useEffect(() => {
    const fetchBreaking = async () => {
      try {
        const res = await API.get("/news/breaking/all");

        // Safety check for backend response
        setNews(res?.data?.news || []);
      } catch (err) {
        console.error("❌ Failed to load breaking news", err);
        setNews([]);
      } finally {
        setLoading(false);
      }
    };

    fetchBreaking();
  }, []);

  /**
   * ============================================================
   * ⏳ LOADING STATE
   * ============================================================
   */
  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500">
        Loading breaking news…
      </div>
    );
  }

  /**
   * ============================================================
   * 📰 UI
   * ============================================================
   */
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">🔥 All Breaking News</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {news.map((item) => (
          <div
            key={item._id}
            className="bg-white rounded-xl shadow hover:shadow-lg transition overflow-hidden"
          >
            {/* =====================================================
                🖼️ IMAGE (FIXED)
                -----------------------------------------------------
                SAME LOGIC AS HOME PAGE
                This is why images now load correctly
            ===================================================== */}
            {/* ============================
    IMAGE / PLACEHOLDER FIX
============================ */}
            {item.imageUrl ? (
              <img
                src={resolveImageUrl(item.imageUrl)}
                alt={item.title}
                className="w-full h-48 object-cover"
                onError={(e) => {
                  e.currentTarget.src = "/no-image.jpg";
                }}
              />
            ) : (
              <div className="w-full h-48 bg-gray-100 flex items-center justify-center text-gray-400 text-sm">
                No Image Available
              </div>
            )}

            <div className="p-4">
              <span className="inline-block bg-red-600 text-white text-xs px-2 py-1 rounded mb-2">
                BREAKING
              </span>

              <h2 className="font-semibold text-lg line-clamp-2">
                {item.title}
              </h2>

              {/* 🔁 READ FULL ARTICLE */}
              <Link
                to={`/news/${item._id}`}
                className="text-red-600 text-sm font-medium mt-3 inline-block"
              >
                Read More →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

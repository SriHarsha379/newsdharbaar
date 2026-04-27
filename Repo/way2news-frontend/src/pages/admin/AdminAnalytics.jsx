// src/pages/admin/AdminAnalytics.jsx
import { useState, useEffect } from "react";
import API from "../../api/axios";

export default function AdminAnalytics() {
  const [data, setData] = useState({
    overview: {},
    topCategories: [],
    topArticles: [],
  });

  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    try {
      const res = await API.get("/admin/analytics");

      // backend: { success, data: {...} }
      setData(
        res.data?.data || {
          overview: {},
          topCategories: [],
          topArticles: [],
        }
      );
    } catch (err) {
      console.error("Analytics error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-slate-200 text-sm">Loading analytics...</p>
      </div>
    );
  }

  const overview = data.overview || {};

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-400">
          📊
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50">
          Analytics
        </h1>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <AnalyticsCard label="Users" value={overview.totalUsers} />
        <AnalyticsCard label="News" value={overview.totalNews} />
        <AnalyticsCard label="Views" value={overview.totalViews} />
        <AnalyticsCard
          label="Impressions"
          value={overview.totalImpressions}
        />
      </div>

      {/* Top Categories */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 shadow-sm p-5 space-y-3">
        <h2 className="text-lg font-semibold text-slate-50 flex items-center gap-2">
          🏆 <span>Top Categories</span>
        </h2>

        {data.topCategories.length === 0 ? (
          <p className="text-sm text-slate-400">No category data</p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {data.topCategories.map((c, i) => (
              <li
                key={i}
                className="flex justify-between items-center py-2 text-sm"
              >
                <span className="text-slate-100">{c.name}</span>
                <span className="text-slate-400">
                  {c.totalViews || 0} views
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Trending Articles */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 shadow-sm p-5 space-y-3">
        <h2 className="text-lg font-semibold text-slate-50 flex items-center gap-2">
          🔥 <span>Trending Articles</span>
        </h2>

        {data.topArticles.length === 0 ? (
          <p className="text-sm text-slate-400">No trending articles</p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {data.topArticles.map((a, i) => (
              <li
                key={i}
                className="flex justify-between items-center py-2 text-sm"
              >
                <span className="font-medium text-slate-100">
                  {a.title}
                </span>
                <span className="text-slate-400">
                  {a.views || 0} views
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ⭐ Reusable mini component for overview cards */
function AnalyticsCard({ label, value }) {
  return (
    <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm flex flex-col items-center justify-center">
      <p className="text-xs sm:text-sm text-slate-300 mb-1">{label}</p>
      <p className="text-xl sm:text-2xl font-bold text-slate-50">
        {value ?? 0}
      </p>
    </div>
  );
}

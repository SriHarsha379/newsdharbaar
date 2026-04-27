// src/pages/superadmin/SuperAdminDashboard.jsx
import React, { useEffect, useState } from "react";
import axios from "../../api/axios";

// 🔹 Shared UI components
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";

// 📈 Recharts imports
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

// 🔹 Demo article stats for 30 days (replace with API later if needed)
const INITIAL_ARTICLE_STATS = [
  { day: "Day 1", published: 4, drafts: 1 },
  { day: "Day 5", published: 6, drafts: 2 },
  { day: "Day 10", published: 5, drafts: 3 },
  { day: "Day 15", published: 7, drafts: 2 },
  { day: "Day 20", published: 9, drafts: 3 },
  { day: "Day 25", published: 8, drafts: 2 },
  { day: "Day 30", published: 11, drafts: 4 },
];

export default function SuperAdminDashboard() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // chart data (static for now, but you can load from API later)
  const [articleStats, setArticleStats] = useState(INITIAL_ARTICLE_STATS);

  useEffect(() => {
    fetchMetrics();
    // eslint-disable-next-line
  }, []);

  const fetchMetrics = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await axios.get("/admin/metrics");
      setMetrics(res.data?.data ?? res.data ?? {});

      // Optional: if your API returns article stats later, you can set them here:
      // setArticleStats(res.data.data.articleStats);
    } catch (err) {
      console.error("Failed to load metrics:", err);
      setError("Failed to load metrics");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <main className="max-w-6xl mx-auto px-4 lg:px-6 py-8">
        {/* Top row: title + refresh */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl md:text-3xl font-bold text-slate-50">
            Super Admin Dashboard
          </h3>

          <Button variant="outline" size="sm" onClick={fetchMetrics}>
            Refresh
          </Button>
        </div>

        {/* Error / loading / content */}
        {loading ? (
          <div className="text-sm text-slate-400">Loading metrics...</div>
        ) : error ? (
          <Card className="p-4 border-red-500/40 bg-red-950/50">
            <div className="text-sm text-red-200">{error}</div>
          </Card>
        ) : (
          <>
            {/* Metrics cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
              <Card className="p-4">
                <div className="text-xs text-slate-400 uppercase tracking-wide">
                  Total Users
                </div>
                <div className="text-3xl font-bold mt-2 text-slate-50">
                  {metrics.usersTotal ?? 0}
                </div>
              </Card>

              <Card className="p-4">
                <div className="text-xs text-slate-400 uppercase tracking-wide">
                  Active (30d)
                </div>
                <div className="text-3xl font-bold mt-2 text-slate-50">
                  {metrics.usersActive ?? 0}
                </div>
              </Card>

              <Card className="p-4">
                <div className="text-xs text-slate-400 uppercase tracking-wide">
                  Pending Editors
                </div>
                <div className="text-3xl font-bold mt-2 text-slate-50">
                  {metrics.editorsPending ?? 0}
                </div>
              </Card>

              <Card className="p-4">
                <div className="text-xs text-slate-400 uppercase tracking-wide">
                  Total Articles
                </div>
                <div className="text-3xl font-bold mt-2 text-slate-50">
                  {metrics.articlesTotal ?? 0}
                </div>
              </Card>
            </div>

            {/* Main layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left: charts + activities */}
              <div className="lg:col-span-2 space-y-6">
                {/* 📈 Articles chart card (area chart) */}
                <Card className="p-6">
                  <h6 className="font-semibold mb-1 text-slate-50">
                    Articles (last 30 days)
                  </h6>
                  <div className="text-sm text-slate-400 mb-4">
                    Published vs Drafts
                  </div>

                  <div className="h-56 rounded-xl border border-slate-800 bg-slate-950/40 px-3 py-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={articleStats}
                        margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="publishedGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#4f46e5"
                              stopOpacity={0.9}
                            />
                            <stop
                              offset="100%"
                              stopColor="#4f46e5"
                              stopOpacity={0.1}
                            />
                          </linearGradient>

                          <linearGradient
                            id="draftsGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#38bdf8"
                              stopOpacity={0.9}
                            />
                            <stop
                              offset="100%"
                              stopColor="#38bdf8"
                              stopOpacity={0.1}
                            />
                          </linearGradient>
                        </defs>

                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(30,64,175,0.45)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="day"
                          tick={{ fill: "#9ca3af", fontSize: 11 }}
                          tickLine={false}
                          axisLine={{ stroke: "rgba(148,163,184,0.35)" }}
                        />
                        <YAxis
                          tick={{ fill: "#9ca3af", fontSize: 11 }}
                          tickLine={false}
                          axisLine={{ stroke: "rgba(148,163,184,0.35)" }}
                        />
                        <Tooltip content={<ArticlesTooltip />} />
                        <Legend
                          wrapperStyle={{ paddingTop: 8 }}
                          iconType="circle"
                          formatter={(value) => (
                            <span
                              style={{ color: "#e5e7eb", fontSize: 11 }}
                            >
                              {value}
                            </span>
                          )}
                        />

                        <Area
                          type="monotone"
                          dataKey="published"
                          name="Published"
                          stroke="#4f46e5"
                          strokeWidth={2.5}
                          fill="url(#publishedGradient)"
                          activeDot={{ r: 5 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="drafts"
                          name="Drafts"
                          stroke="#38bdf8"
                          strokeWidth={2}
                          fill="url(#draftsGradient)"
                          activeDot={{ r: 5 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                {/* Recent activities */}
                <Card className="p-6">
                  <h6 className="font-semibold mb-1 text-slate-50">
                    Recent Activities
                  </h6>
                  <div className="text-sm text-slate-400 mb-3">
                    Latest system events (audit)
                  </div>
                  <div className="space-y-3 text-sm">
                    {/* Static placeholders for now – logic unchanged */}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300">
                        No recent activities
                      </span>
                      <Badge variant="info">System</Badge>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Right: side cards */}
              <div className="space-y-6">
                {/* Top Categories */}
                <Card className="p-6">
                  <h6 className="font-semibold mb-1 text-slate-50">
                    Top Categories
                  </h6>
                  <div className="text-sm text-slate-400">
                    By article count
                  </div>
                  <div className="mt-4 text-sm text-slate-300 space-y-2">
                    <div className="flex justify-between">
                      <span>Politics</span>
                      <Badge variant="success">120</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Sports</span>
                      <Badge variant="success">95</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Technology</span>
                      <Badge variant="success">80</Badge>
                    </div>
                    <div className="text-xs text-slate-500 mt-2">
                      (Static placeholder — hook up real data later)
                    </div>
                  </div>
                </Card>

                {/* Trending Articles */}
                <Card className="p-6">
                  <h6 className="font-semibold mb-1 text-slate-50">
                    Trending Articles
                  </h6>
                  <div className="text-sm text-slate-400">
                    Top articles by views
                  </div>
                  <div className="mt-4 text-sm text-slate-300 space-y-2">
                    <p>• India wins cricket series</p>
                    <p>• New smartphone launched</p>
                    <p>• Budget 2025 highlights</p>
                    <div className="text-xs text-slate-500 mt-2">
                      (Static placeholder — analytics integration later)
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </>
        )}

        <div className="text-xs text-slate-500 mt-8">
          Last updated: {new Date().toLocaleString()}
        </div>
      </main>
    </div>
  );
}

// 🔹 Custom tooltip for the area chart (uses Tailwind classes)
function ArticlesTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900/95 px-3 py-2 shadow-xl text-xs text-slate-100 space-y-1">
      <p className="font-semibold text-slate-200 mb-1">{label}</p>
      {payload.map((entry, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-slate-300">{entry.name}</span>
          </div>
          <span className="font-semibold text-slate-50">
            {entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

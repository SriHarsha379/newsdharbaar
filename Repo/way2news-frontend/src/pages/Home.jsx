// src/pages/Home.jsx
import { useEffect, useState, useContext, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import PremiumNavbar from "../components/common/PremiumNavbar";
import NewsGrid from "../components/news/NewsGrid";
import TrendingSidebar from "../components/news/TrendingSidebar";
import NewsDetailModal from "../components/news/NewsDetailModal";
import NewsletterBox from "../components/NewsletterBox";
import AdminQuickActions from "../components/admin-ui/AdminQuickActions";
import API from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { LanguageContext } from "../context/LanguageContext";
import HeroSlider from "../components/news/HeroSlider";
import BreakingScroller from "../components/news/BreakingScroller";

// SEARCH WORD MATCH
const keywordMatch = (text, query) => {
  if (!text || !query) return false;
  const textWords = String(text)
    .toLowerCase()
    .split(/[\s,.\-:;!?()]+/);
  const queryWords = String(query)
    .toLowerCase()
    .split(/[\s,.\-:;!?()]+/);
  return queryWords.every((qw) => textWords.includes(qw));
};

export default function Home() {
  const { user, loading: authLoading } = useAuth();
  const { selected: language } = useContext(LanguageContext);
  const navigate = useNavigate();

  const [news, setNews] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
const [filterLang, setFilterLang] = useState(
  String(
    language || localStorage.getItem("selectedLanguage") || "all"
  )
    .trim()
    .toLowerCase()
);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [selectedPost, setSelectedPost] = useState(null);
  const [showModal, setShowModal] = useState(false);

  /* ===============================
     LANGUAGE LISTENER
  ================================ */
 useEffect(() => {
  const handler = (e) => {
    const selectedLang = String(e.detail || "all")
      .trim()
      .toLowerCase();

    setFilterLang(selectedLang);
  };

  window.addEventListener("languageSelect", handler);

  return () =>
    window.removeEventListener("languageSelect", handler);
}, []);
 useEffect(() => {
  setFilterLang(
    String(language || "all")
      .trim()
      .toLowerCase()
  );
}, [language]);
  /* ===============================
     SEARCH LISTENER
  ================================ */
  useEffect(() => {
    const listener = (e) =>
      setSearchQuery(String(e.detail || "").toLowerCase());
    window.addEventListener("newsSearch", listener);
    return () => window.removeEventListener("newsSearch", listener);
  }, []);

  /* ===============================
     CATEGORY LISTENER (FROM NAVBAR)
  ================================ */
  useEffect(() => {
    const handler = (e) => {
      const category = e.detail || "All";
      console.log("Selected category:", category);
      setSelectedCategory(category);
    };

    window.addEventListener("categorySelect", handler);
    return () => window.removeEventListener("categorySelect", handler);
  }, []);

  /* ===============================
     COMMENTS MODAL
  ================================ */
  useEffect(() => {
    const handler = (e) => {
      const post = e?.detail;
      if (!post) return;
      setSelectedPost(post);
      setShowModal(true);

      setTimeout(() => {
        const el = document.getElementById("comment-input");
        if (el) el.focus();
      }, 300);
    };

    window.addEventListener("OPEN_COMMENTS_FOR_POST", handler);
    return () => window.removeEventListener("OPEN_COMMENTS_FOR_POST", handler);
  }, []);

  /* ===============================
     FETCH NEWS
  ================================ */
  useEffect(() => {
    (async () => {
      if (authLoading) return;

      if (!user) {
        setNews([]);
        return;
      }

      setLoading(true);
      setError(null);

      try {
      const params = {};

if (filterLang !== "all") {
  params.language = String(filterLang).trim().toLowerCase();
}

const res = await API.get("/news/published", { params });

console.log("API Response:", res.data);

const payload = res?.data?.data || {};

const newsData = Array.isArray(payload)
  ? payload
  : Array.isArray(payload.items)
    ? payload.items
    : [];

console.log("Extracted News:", newsData);

setNews(newsData);
      } catch (err) {
        console.error("Home load error:", err);
        setNews([]);
        setError(
          err?.response?.data?.message || err.message || "Failed to load news",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [user, authLoading, filterLang]);

  const safeNews = Array.isArray(news) ? news : [];
  console.log("News State:", news);

  /* ===============================
     FILTERING LOGIC (FINAL)
  ================================ */
  const filteredNews = useMemo(() => {
    return safeNews.filter((item) => {
        console.log("ARTICLE CATEGORY:", item.category);
      // Language
if (filterLang !== "all") {
        if (String(item.language || "").trim().toLowerCase() !==
    String(filterLang || "").trim().toLowerCase())
          return false;
      }      

      // Category
      const categoryName =
  typeof item.category === "object"
    ? item.category?.name || ""
    : item.category || "";

      const itemCategory = categoryName.trim().toLowerCase();
      const selectedCat = selectedCategory.trim().toLowerCase();

      if (selectedCat !== "all" && !itemCategory.includes(selectedCat)) {
        return false;
      }

      // Search
      if (!searchQuery.trim()) return true;

      return (
        keywordMatch(item.title, searchQuery) ||
        keywordMatch(categoryName, searchQuery) ||
        keywordMatch(item.content, searchQuery) ||
        keywordMatch(item?.author?.name, searchQuery)
      );
    });
  }, [safeNews, filterLang, selectedCategory, searchQuery]);
    console.log("Filtered News Count:", filteredNews.length);
  /* ===============================
     HERO POSTS
  ================================ */
  const heroPosts = useMemo(() => {
  return filteredNews
    .filter((n) => n.isBreakingNews && n.breakingApproved)
    .slice(0, 5);
}, [filteredNews]);

  const gridNews = useMemo(() => {
    if (!heroPosts.length) return filteredNews;
    const heroIds = heroPosts.map((n) => n._id);
    return filteredNews.filter((n) => !heroIds.includes(n._id));
  }, [filteredNews, heroPosts]);
  console.log("Grid News Count:", gridNews.length);
  /* ===============================
     AUTH STATES
  ================================ */
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Checking session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PremiumNavbar />
        <div className="max-w-3xl mx-auto mt-24 text-center">
          <h2 className="text-2xl font-semibold">
            Please sign in to view articles
          </h2>

          <div className="mt-6 flex justify-center gap-4">
            <button
              onClick={() => navigate("/login")}
              className="px-6 py-2 bg-blue-600 text-white rounded"
            >
              User Login
            </button>
            <button
              onClick={() => navigate("/admin-login")}
              className="px-6 py-2 bg-purple-600 text-white rounded"
            >
              Admin Login
            </button>
           <button
  onClick={() => navigate("/register")}
  className="px-6 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition"
>
  Create Account
</button>
          </div>
        </div>
      </div>
    );
  }

  /* ===============================
     MAIN UI
  ================================ */
  return (
    <div className="min-h-screen bg-slate-50">
      <PremiumNavbar />

      <main className="max-w-7xl mx-auto px-4 pb-12">
        <section className="mt-4">
          <BreakingScroller />
        </section>

        {heroPosts.length > 0 && (
          <section className="mt-6">
            <HeroSlider posts={heroPosts} />
          </section>
        )}

        <section className="mt-10 grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3">
            {loading ? (
              <div className="p-8 bg-white rounded">Loading...</div>
            ) : filteredNews.length === 0 ? (
              <div className="p-8 bg-white rounded text-center">
                No articles found
              </div>
            ) : (
              <NewsGrid
                news={gridNews}
                onOpen={(item) => navigate(`/news/${item._id}`)}
              />
            )}
          </div>

          <aside className="lg:col-span-1 space-y-6">
            <TrendingSidebar items={filteredNews.slice(0, 6)} />
            <NewsletterBox />
            {(user.role === "admin" || user.role === "superadmin") && (
              <AdminQuickActions />
            )}
          </aside>
        </section>
      </main>

      {showModal && selectedPost && (
        <NewsDetailModal
          post={selectedPost}
          onClose={() => {
            setShowModal(false);
            setSelectedPost(null);
          }}
        />
      )}
    </div>
  );
}

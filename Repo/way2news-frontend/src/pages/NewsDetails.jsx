// src/pages/NewsDetails.jsx

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import API from "../api/axios";
import { useAuth } from "../context/AuthContext";
import CommentThread from "../components/comments/CommentThread";
import TranslationPopup from "../components/TranslationPopup";

/**
 * NewsDetails Page
 * ----------------------------------------------------
 * Responsibilities:
 * - Fetch single news article
 * - Show article details
 * - Allow translation via LibreTranslate (popup)
 * - Switch between original and translated content
 * - Display comments
 */
export default function NewsDetails() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();

  // Original article from backend
  const [originalPost, setOriginalPost] = useState(null);

  // Translated version of article
  const [translatedPost, setTranslatedPost] = useState(null);

  // Track current language
  const [currentLang, setCurrentLang] = useState("en");

  // UI states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showTranslate, setShowTranslate] = useState(false);

  /**
   * Fetch article by ID
   */
  const fetchPost = async () => {
    try {
      setLoading(true);

      const res = await API.get(`/news/${id}`);
      const data = res.data?.data || res.data;

      setOriginalPost(data);

      // Reset translation
      setTranslatedPost(null);
      setCurrentLang("en");
    } catch (err) {
      setError("Failed to load article");
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load article once user is authenticated
   */
  useEffect(() => {
    if (!authLoading && user) {
      fetchPost();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user, authLoading]);

  /* ---------------- AUTH / LOADING ---------------- */

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Checking session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center mt-24">
        Please sign in to view articles
      </div>
    );
  }

  if (loading || !originalPost) {
    return <div className="p-10">Loading article…</div>;
  }

  if (error) {
    return <div className="p-10 text-red-500">{error}</div>;
  }

  /* ---------------- DATA SELECTION ---------------- */

  const post = translatedPost || originalPost;

  const imageSrc =
    post.imageUrl ||
    (Array.isArray(post.media) && post.media[0]?.url) ||
    post.image;

  const publishedAt = post.publishedAt || post.createdAt;

  const categoryLabel =
    typeof post.category === "string"
      ? post.category
      : post.category?.name;

  const authorName =
    post.author?.name || post.author?.email || "Way2News Desk";

  /* ---------------- RENDER ---------------- */

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* ================= META INFO ================= */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          {/* Category */}
          <span className="px-3 py-1 text-xs bg-indigo-500 text-white rounded-full">
            {categoryLabel}
          </span>

          {/* Translation Controls */}
          <div className="flex gap-2">
            {currentLang !== "en" && (
              <button
                onClick={() => {
                  setTranslatedPost(null);
                  setCurrentLang("en");
                }}
                className="text-sm px-3 py-1 border rounded"
              >
                English
              </button>
            )}

            <button
              onClick={() => setShowTranslate(true)}
              className="text-sm px-3 py-1 border rounded"
            >
              🌐 Translate
            </button>
          </div>
        </div>

        <h1 className="text-3xl font-bold mt-3">{post.title}</h1>

        <div className="text-sm text-slate-600 mt-2">
          {new Date(publishedAt).toLocaleDateString()} • {authorName}
        </div>
      </div>

      {/* ================= IMAGE ================= */}
      {imageSrc && (
        <img
          src={imageSrc}
          className="w-full max-h-[480px] object-cover rounded-xl mb-6"
          alt={post.title}
        />
      )}

      {/* ================= CONTENT ================= */}
      <div className="prose max-w-none mb-10 whitespace-pre-wrap">
        {post.content}
      </div>

      {/* ================= COMMENTS ================= */}
      <CommentThread newsId={originalPost._id} />

      {/* ================= TRANSLATION POPUP ================= */}
      {showTranslate && (
        <TranslationPopup
          title={originalPost.title}
          content={originalPost.content}
          onApply={(translated) => {
            setTranslatedPost({
              ...originalPost,
              title: translated.title,
              content: translated.content,
            });
            setCurrentLang(translated.lang);
            setShowTranslate(false);
          }}
          onClose={() => setShowTranslate(false)}
        />
      )}
    </div>
  );
}

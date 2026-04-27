// src/components/news/ArticleEngagementBar.jsx
import { useState } from "react";
import API from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import {
  Heart,
  Bookmark,
  MessageCircle,
  Share2,
  Eye,
} from "lucide-react";

/**
 * Generic engagement bar for a news article
 * props:
 *  - article: full news object (must have _id)
 *  - compact: boolean (for hero usage)
 *  - onCommentOpen: optional function(article) -> called when comment button is clicked
 */
export default function ArticleEngagementBar({ article, compact = false, onCommentOpen }) {
  const { user } = useAuth();

  const [likes, setLikes] = useState(article.likes || 0);
  const [bookmarks, setBookmarks] = useState(article.bookmarks || 0);
  const [shares, setShares] = useState(article.shares || 0);
  const [views] = useState(article.views || 0);

  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  const articleId = article._id;

  const requireAuth = () => {
    if (!user) {
      alert("Please login to use this feature.");
      return false;
    }
    return true;
  };

  const handleLike = async () => {
    if (!requireAuth()) return;
    try {
      const res = await API.post(`/news/${articleId}/like`);
      const data = res.data?.data || res.data;
      setLikes(data.likes ?? likes);
      setLiked(data.liked ?? !liked);
    } catch (err) {
      console.error("Like failed:", err);
    }
  };

  const handleBookmark = async () => {
    if (!requireAuth()) return;
    try {
      const res = await API.post(`/news/${articleId}/bookmark`);
      const data = res.data?.data || res.data;
      setBookmarks(data.bookmarks ?? bookmarks);
      setBookmarked(data.bookmarked ?? !bookmarked);
    } catch (err) {
      console.error("Bookmark failed:", err);
    }
  };

  const handleShare = async () => {
    try {
      await API.post(`/news/${articleId}/share`);
      setShares((s) => s + 1);
    } catch (err) {
      console.error("Share register failed:", err);
    }

    try {
      const url = window.location.href;
      if (navigator.share) {
        await navigator.share({
          title: article.title,
          text: article.summary || article.title,
          url,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        alert("Link copied to clipboard");
      }
    } catch (err) {
      console.warn("Share cancelled:", err);
    }
  };

  const handleCommentClick = (e) => {
    // prevent link navigation if inside a clickable card
    if (e && typeof e.preventDefault === "function") {
      e.preventDefault();
      e.stopPropagation();
    }

    // 1) primary: call the passed callback
    if (typeof onCommentOpen === "function") {
      try {
        onCommentOpen(article);
      } catch (err) {
        // ignore callback errors and fall back
        console.warn("onCommentOpen handler threw:", err);
      }
      // still dispatch event so any global listener also notices
      try {
        window.dispatchEvent(new CustomEvent("OPEN_COMMENTS_FOR_POST", { detail: article }));
      } catch (err) {
        // ignore
      }
      return;
    }

    // 2) fallback: dispatch a global event that the CommentModal listens to
    try {
      window.dispatchEvent(new CustomEvent("OPEN_COMMENTS_FOR_POST", { detail: article }));
      return;
    } catch (err) {
      // ignore
    }

    // 3) fallback: if we're on a detail page with comments section, scroll
    const el = document.getElementById("comments-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const wrapperClasses = compact
    ? "mt-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-200/90"
    : "mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-600";

  const buttonBase =
    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition";

  return (
    <div className={wrapperClasses}>
      {/* 👁 Views (read-only) */}
      <span className="inline-flex items-center gap-1 text-slate-300">
        <Eye className="w-3 h-3" />
        {views} views
      </span>

      {/* ❤️ Like */}
      <button
        type="button"
        onClick={handleLike}
        className={`${buttonBase} ${
          liked
            ? "border-rose-400 bg-rose-50/95 text-rose-700"
            : "border-slate-300/70 bg-white/80 text-slate-700 hover:bg-rose-50 hover:border-rose-300"
        } no-open`}
      >
        <Heart className="w-3 h-3" />
        {likes}
      </button>

      {/* 🔖 Bookmark */}
      <button
        type="button"
        onClick={handleBookmark}
        className={`${buttonBase} ${
          bookmarked
            ? "border-amber-400 bg-amber-50 text-amber-800"
            : "border-slate-300/70 bg-white/80 text-slate-700 hover:bg-amber-50 hover:border-amber-300"
        } no-open`}
      >
        <Bookmark className="w-3 h-3" />
        {bookmarks}
      </button>

      {/* 💬 Comments */}
      <button
        type="button"
        className={`${buttonBase} border-slate-300/70 bg-white/80 text-slate-700 hover:bg-slate-50 no-open`}
        onClick={handleCommentClick}
        aria-label="Open comments"
      >
        <MessageCircle className="w-3 h-3" />
        {article.commentsCount ?? (Array.isArray(article.comments) ? article.comments.length : 0)}
      </button>

      {/* 📤 Share */}
      <button
        type="button"
        onClick={handleShare}
        className={`${buttonBase} border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 no-open`}
      >
        <Share2 className="w-3 h-3" />
        {shares}
      </button>
    </div>
  );
}

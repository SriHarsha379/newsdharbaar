// src/components/news/NewsCard.jsx
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import ArticleEngagementBar from "./ArticleEngagementBar"; // re-use same component as HeroPost

/**
 * Grid NewsCard — matches HeroPost engagement style.
 *
 * - Wraps the card in a Link to /news/:id
 * - Prevents navigation when clicks come from elements with .no-open (same pattern used in HeroPost)
 * - Renders ArticleEngagementBar with compact prop so visual appearance matches HeroPost
 *
 * Props:
 * - item: news object
 * - onClick: optional callback when the card is clicked (keeps compatibility with your grid)
 */
export default function NewsCard({ item, onClick }) {
  const navigate = useNavigate();
  if (!item) return null;

  const id = item._id || item.id;
  const category =
    typeof item.category === "string" ? item.category : item.category?.name || "General";
  const author =
    typeof item.author === "string" ? item.author : item.author?.name || "Way2News Desk";
  const published = item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : "Just now";

  const image =
    item?.media?.[0]?.url ||
    item.imageUrl ||
    item.image ||
    "https://via.placeholder.com/800x450?text=No+Image";

  const handleOpenComments = (e) => {
    // If this is invoked by the engagement bar (which we expect),
    // the Hero/Post also listens for this event — keep same behavior.
    // Stop propagation so Link doesn't trigger (ArticleEngagementBar buttons should already stop propagation,
    // but just in case callers use this handler directly).
    if (e && e.stopPropagation) e.stopPropagation();
    window.dispatchEvent(new CustomEvent("OPEN_COMMENTS_FOR_POST", { detail: item }));
  };

  const handleCardClick = (e) => {
    // If caller passed an onClick prop, prefer it (legacy).
    if (onClick) return onClick(item);

    // Otherwise navigate (Link handles this normally). This is a fallback in case you render the card without Link.
    navigate(`/news/${id}`);
  };

  return (
    <article className="group bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <Link
        to={`/news/${id}`}
        state={{ post: item }}
        onClick={(e) => {
          // Prevent link navigation when click originates from engagement buttons
          if (e.target.closest(".no-open")) {
            e.preventDefault();
            e.stopPropagation();
            return false;
          }
          // otherwise allow link navigation
          return true;
        }}
        className="block"
        aria-label={`Open ${item.title}`}
      >
        {/* Image */}
        <div className="overflow-hidden bg-slate-200 rounded-t-2xl aspect-[16/9]">
          <img
            src={image}
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>

        {/* Body */}
        <div className="p-4">
         
              {/* CATEGORY */}
<div className="mb-2">
  <span className="inline-block px-3 py-1 text-xs font-semibold bg-indigo-100 text-indigo-800 rounded-full">
    {item.category?.name || item.category || "General"}
  </span>
</div>

          {/* Title */}
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white line-clamp-2 group-hover:text-indigo-600 transition">
            {item.title}
          </h3>

          {/* Meta */}
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-3">
            <span>{published}</span>
            <span className="w-1 h-1 bg-slate-400 rounded-full" />
            <span>{author}</span>
          </div>

          {/* Engagement bar (matches HeroPost style) */}
          <div className="mt-4 no-open"> 
            {/* IMPORTANT: .no-open prevents the outer Link from navigating when engagement buttons are clicked */}
            <ArticleEngagementBar
              article={item}
              compact
              onCommentOpen={handleOpenComments}
            />
          </div>
        </div>
      </Link>
    </article>
  );
}

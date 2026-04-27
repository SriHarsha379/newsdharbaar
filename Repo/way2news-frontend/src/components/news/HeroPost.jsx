// src/components/news/HeroPost.jsx
import { Link } from "react-router-dom";
import ArticleEngagementBar from "./ArticleEngagementBar"; // 👈 new

export default function HeroPost({ post }) {
  if (!post) return null;

  const imageSrc =
    post.imageUrl || post.image || post.thumbnail || post.coverImage || "";

  const publishedAt = post.publishedAt || post.createdAt;

  const categoryLabel =
    typeof post.category === "string"
      ? post.category
      : post.category?.name || "General";

  const authorName =
    post.author?.name ||
    post.author?.fullName ||
    post.author?.email ||
    "Way2News Desk";

  return (
    <section className="relative max-w-7xl mx-auto px-4 mt-6">
      <Link
        to={`/news/${post._id}`}
        state={{ post }}
        onClick={(e) => {
          // ⛔ Prevent opening article if click comes from like/comment/bookmark/share buttons
          if (e.target.closest(".no-open")) {
            e.preventDefault();
            e.stopPropagation();
            return false;
          }
        }}
      >
        <div
          className="
            relative overflow-hidden rounded-2xl shadow-md
            h-[380px] sm:h-[420px] lg:h-[480px]
            group cursor-pointer
          "
        >
          {/* Background Image */}
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={post.title}
              className="
                w-full h-full object-cover
                group-hover:scale-105 transition-transform duration-700
              "
            />
          ) : (
            <div className="w-full h-full bg-slate-200" />
          )}

          {/* Dark Overlay */}
          <div
            className="
              absolute inset-0 
              bg-gradient-to-t from-black/70 via-black/30 to-transparent
            "
          />

          {/* Content */}
          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 lg:p-10">
            {/* Category */}
            <span className="inline-block px-4 py-1 text-xs font-semibold bg-indigo-500 text-white rounded-full mb-3">
              {categoryLabel}
            </span>

            {/* Title */}
            <h1
              className="
                text-2xl sm:text-3xl lg:text-4xl
                font-bold text-white leading-tight
                max-w-3xl
              "
            >
              {post.title}
            </h1>

            {/* Meta */}
            <div className="flex items-center gap-3 mt-3 text-sm text-slate-200">
              {publishedAt && (
                <>
                  <span>{new Date(publishedAt).toLocaleDateString()}</span>
                  <span className="w-1 h-1 bg-slate-300 rounded-full" />
                </>
              )}
              <span>{authorName}</span>
            </div>

            {/* ⭐ Engagement bar */}
            <ArticleEngagementBar article={post} compact />
          </div>
        </div>
      </Link>
    </section>
  );
}

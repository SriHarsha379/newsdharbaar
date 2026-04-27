export default function FeaturedStrip({ items = [] }) {
  if (!items || items.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 mt-6">
      <div className="flex gap-5 overflow-x-auto scrollbar-hide pb-2">
        {items.map((item) => {
          const category =
            typeof item.category === "string"
              ? item.category
              : item.category?.name || "General";

          const published =
            item.publishedAt
              ? new Date(item.publishedAt).toLocaleDateString()
              : "Just now";

          const image =
            item.image ||
            "https://via.placeholder.com/300x200?text=No+Image";

          return (
            <div
              key={item._id}
              className="min-w-[240px] max-w-[240px] flex-shrink-0 cursor-pointer group"
            >
              {/* Image */}
              <div className="overflow-hidden rounded-lg h-[140px]">
                <img
                  src={image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition"
                />
              </div>

              {/* Title */}
              <h3 className="mt-2 font-medium text-sm text-slate-800 dark:text-slate-200 line-clamp-2 leading-tight">
                {item.title}
              </h3>

              {/* Category / Time */}
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs uppercase text-indigo-600 font-semibold">
                  {category}
                </span>
                <span className="text-xs text-slate-400">{published}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

 /// src/components/TrendingSidebar.jsx
import { useNavigate } from "react-router-dom";

// Helper: pick the best image from the article object
const getArticleImage = (item) => {
  if (!item) return "";

  // 1) Admin-created articles → media array
  if (item.media && Array.isArray(item.media) && item.media[0]?.url) {
    return item.media[0].url;
  }

  // 2) Editor-created articles → single imageUrl
  if (item.imageUrl) {
    return item.imageUrl;
  }

  // 3) Any legacy/alternate fields just in case
  if (item.image) return item.image;
  if (item.coverImage) return item.coverImage;

  return "";
};

export default function TrendingSidebar({ items = [] }) {
  const navigate = useNavigate();

  if (!items || items.length === 0) return null;

  //const topItems = items.slice(0, 6);
  
  // 🔥 Sort by highest views first
  const topItems = [...items]
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 6);


  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
      <h2 className="text-lg font-semibold mb-4 text-slate-800 dark:text-white">
        🔥 Trending Now
      </h2>

      <div className="space-y-4">
        {topItems.map((item, index) => {
          const img = getArticleImage(item);

          return (
            <div
              key={item._id || index}
              className="flex gap-3 cursor-pointer group"
              onClick={() => item._id && navigate(`/news/${item._id}`)}
            >
            
              <div className="text-2xl font-bold text-slate-300 dark:text-slate-700 w-8 text-center">
                {index + 1}
              </div>

              {
                /* Thumbnail */
                }
              <div className="w-20 h-16 overflow-hidden rounded-md">
                {img ? (
                  <img
                    src={img}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-100 dark:bg-slate-800" />
                )}
              </div>

              {/* Text */
              }
              <div className="flex-1">
                <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200 line-clamp-2 group-hover:text-indigo-600">
                  {item.title}
                </h3>

                <p className="text-xs text-slate-400 mt-1">
                  {new Date(item.publishedAt || item.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
 
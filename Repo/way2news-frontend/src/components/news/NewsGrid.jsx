import NewsCard from "./NewsCard";

export default function NewsGrid({ news = [], onOpen }) {
  if (!Array.isArray(news)) news = [];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mt-6">
      {news.map((item, index) => (
        <NewsCard 
          key={item._id || index} 
          item={item} 
          onClick={() => onOpen(item)} 
        />
      ))}
    </div>
  );
}

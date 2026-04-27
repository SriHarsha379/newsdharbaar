export default function CategoryDropdown({ open, onClose, onSelect }) {
  const categories = [
    "All",
   "International",
   "Education",
    "Health",
    "Business",
    "Technology",
    "Politics",
    "Entertainment",
    "Sports",
    "Breaking",
    "Genral",   
  ];

  if (!open) return null;

  return (
    <div
      className="absolute top-full left-0 mt-2 w-44 bg-white dark:bg-slate-800 border rounded-md shadow-lg z-[9999]"
      onClick={(e) => e.stopPropagation()}
    >
      {categories.map((cat) => (
        <button
          key={cat}
          onClick={() => {
            onSelect(cat);
            onClose();
          }}
          className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          {cat}
        </button>
      ))}
    </div>
  );
}

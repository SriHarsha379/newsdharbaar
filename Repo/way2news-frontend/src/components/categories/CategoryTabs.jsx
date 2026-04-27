// src/components/categories/CategoryTabs.jsx

export default function CategoryTabs({ categories = [], selected, onSelect }) {
  return (
    <div className="w-full border-b border-slate-200 dark:border-slate-700 pb-3 mb-6">
      <div className="flex gap-3 overflow-x-auto scrollbar-hide">
        {categories.map((cat) => {
          const isActive =
            selected === cat.name ||
            selected === cat._id ||
            (cat.name === "All" && selected === "All");

          return (
            <button
              key={cat._id}
              type="button"
              onClick={() => onSelect(cat.name)}
              className={`
                px-4 py-2 whitespace-nowrap rounded-full text-sm font-medium
                transition-all
                ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }
              `}
            >
              {cat.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

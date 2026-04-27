import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import API from "../../api/axios";
import LanguageDropdown from "./LanguageDropdown";
import { useTheme } from "../../context/ThemeContext";

import CategoryDropdown from "./CategoryDropdown";

/* ================================
   SEARCH ICON
================================ */
const IconSearch = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
    />
  </svg>
);

/* ================================
   MENU ICON (mobile)
================================ */
const IconMenu = () => (
  <svg
    className="w-6 h-6"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4 6h16M4 12h16M4 18h16"
    />
  </svg>
);

export default function PremiumNavbar() {
  /* ================================
     CONTEXT
  =================================*/
  const { user, logout } = useAuth();
  const { dark, setDark } = useTheme();

  /* ================================
     STATES
  =================================*/
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);

  /* ================================
     CLOSE DROPDOWN
  =================================*/
  const closeAll = () => setActiveDropdown(null);

  /* ================================
     REQUIRE LOGIN ALERT
  =================================*/
  const requireLogin = () => {
    if (!user) {
      alert("🔒 Please login to access this feature");
      return true;
    }
    return false;
  };

  /* ================================
     OUTSIDE CLICK CLOSE DROPDOWN
  =================================*/
  useEffect(() => {
    const handler = (e) => {
      if (!e.target.closest(".dropdown-area")) closeAll();
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  /* ================================
     DARK MODE TOGGLE
  =================================*/
  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  /* ================================
     ROLE DASHBOARD ACCESS
  =================================*/
  const canSeeDashboard =
    user &&
    (user.role === "admin" ||
      user.role === "editor" ||
      user.role === "superadmin");

  const getDashboardPath = () => {
    if (!user) return "/";
    if (user.role === "superadmin") return "/superadmin/dashboard";
    if (user.role === "admin") return "/admin";
    if (user.role === "editor") return "/editor";
    return "/";
  };

  /* ================================
     SEARCH EVENT
  =================================*/
  const sendSearch = (q) => {
    if (requireLogin()) return;
    window.dispatchEvent(new CustomEvent("newsSearch", { detail: q }));
  };

  /* ================================
     CATEGORY SELECT
  =================================*/
  const selectCategory = (name) => {
    if (requireLogin()) return;
    window.dispatchEvent(new CustomEvent("categorySelect", { detail: name }));
    closeAll();
  };

  const goHome = () => {
    if (requireLogin()) return;
    window.dispatchEvent(new CustomEvent("categorySelect", { detail: "All" }));
    closeAll();
  };

  /* ================================
     LOAD CATEGORIES FROM BACKEND
  =================================*/
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await API.get("/categories");
        const list = res?.data?.data || [];
        const names = list.map((c) => c.name);
        setCategories(["All", ...names]);
      } catch (err) {
        console.error("Navbar category load error:", err);
      }
    };
    loadCategories();
  }, []);

  /* ================================
     UI START
  =================================*/
  return (
<header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* ================= LEFT ================= */}
          <div className="flex items-center gap-4">
            <button
              className="md:hidden p-2 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => setMobileOpen(true)}
            >
              <IconMenu />
            </button>

            {/* LOGO */}
            <Link
  to={user ? "/" : "#"}
  onClick={goHome}
  className="flex items-center gap-2"
>
  <img
    src="/logo.png"
    alt="logo"
    className="h-10 w-10 object-contain"
  />

  <span className="text-3xl font-extrabold tracking-tight leading-none text-slate-900">
  News<span className="text-indigo-400">Dharbaar</span>
</span>
</Link>
          </div>

          {/* ================= CENTER MENU ================= */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700">
            {/* HOME */}
            <Link
              to={user ? "/" : "#"}
              onClick={goHome}
              className="hover:text-indigo-600"
            >
              Home
            </Link>
            {/* CATEGORY */}
            <div className="relative dropdown-area">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!user) return requireLogin();
                  setActiveDropdown(
                    activeDropdown === "category" ? null : "category",
                  );
                }}
                className="hover:text-indigo-600"
              >
                Categories ▾
              </button>

              <CategoryDropdown
                open={activeDropdown === "category"}
                onClose={() => setActiveDropdown(null)}
                onSelect={(cat) => {
                  window.dispatchEvent(
                    new CustomEvent("categorySelect", { detail: cat }),
                  );
                }}
              />
            </div>

            {/* LANGUAGE */}
            <div className="relative dropdown-area">
              {user ? (
                <LanguageDropdown
                  open={activeDropdown === "language"}
                  onToggle={() =>
                    setActiveDropdown(
                      activeDropdown === "language" ? null : "language",
                    )
                  }
                  onClose={closeAll}
                />
              ) : (
                <button
                  onClick={() => alert("🔒 Please login to change language")}
                  className="hover:text-indigo-600"
                >
                  Language ▾
                </button>
              )}
            </div>

            
            <Link to="/about" className="hover:text-indigo-600">About</Link>
            <Link to="/contact" className="hover:text-indigo-600">Contact</Link>
          </nav>

          {/* ================= RIGHT ================= */}
          <div className="flex items-center gap-3">
            {/* SEARCH */}
            <div className="relative dropdown-area">
              <button
                className="p-2 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                onClick={() => {
                  if (requireLogin()) return;
                  setActiveDropdown(
                    activeDropdown === "search" ? null : "search",
                  );
                }}
              >
                <IconSearch />
              </button>

              {activeDropdown === "search" && (
               <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-2 z-50">
                  <input
                    type="text"
                    placeholder="Search news..."
                    className="w-full p-2 border rounded dark:bg-slate-700 dark:text-white"
                    value={query}
                    onChange={(e) => {
                      const q = e.target.value;
                      setQuery(q);
                      sendSearch(q);
                    }}
                  />
                </div>
              )}
            </div>

            {/* DARK MODE */}
            <button
              onClick={toggleDark}
              className="p-2 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {dark ? "☀️" : "🌙"}
            </button>

            {/* PROFILE */}
            {user && (
              <div className="relative dropdown-area">
                <button
                  onClick={() =>
                    setActiveDropdown(
                      activeDropdown === "profile" ? null : "profile",
                    )
                  }
                  className="flex items-center gap-2 rounded-full p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-sm font-semibold">
                    {user.name ? user.name[0].toUpperCase() : "U"}
                  </div>
                  <span className="hidden sm:block text-sm">{user.name}</span>
                </button>

                {activeDropdown === "profile" && (
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 border rounded shadow-lg py-2 z-50">
                    <Link
                      to="/profile"
                      className="block px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      Profile
                    </Link>

                    {canSeeDashboard && (
                      <Link
                        to={getDashboardPath()}
                        className="block px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        Dashboard
                      </Link>
                    )}

                    <button
                      onClick={logout}
                      className="w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

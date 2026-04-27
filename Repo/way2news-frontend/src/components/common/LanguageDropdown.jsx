import { useEffect, useContext, useState } from "react";
import API from "../../api/axios";
import { LanguageContext } from "../../context/LanguageContext";

/**
 * LanguageDropdown (CONTROLLED)
 *
 * - Open/close is controlled by PremiumNavbar
 * - Stores DISPLAY NAME (e.g. "English", "Kannada")
 * - Dispatches `languageSelect` with display name
 * - Syncs with LanguageContext
 */

export default function LanguageDropdown({ open, onToggle, onClose }) {
  const ctx = useContext(LanguageContext) || {};
  const {
    languages: ctxLanguages = [],
    selected: ctxSelected,
    setSelected,
  } = ctx;

  const [languages, setLanguages] = useState([]);

  // Normalize language into { name }
  const normalize = (raw) => {
    if (!raw) return null;
    if (typeof raw === "string") return { name: raw };
    return { name: raw.name || raw.code || String(raw) };
  };

  // Load languages (context first, API fallback)
  useEffect(() => {
    if (Array.isArray(ctxLanguages) && ctxLanguages.length > 0) {
      setLanguages(ctxLanguages.map(normalize).filter(Boolean));
      return;
    }

    const load = async () => {
      try {
        const res = await API.get("/languages");
        const payload = (res.data && (res.data.data || res.data)) || [];
        const arr = Array.isArray(payload) ? payload : [];
        setLanguages(arr.map(normalize).filter(Boolean));
      } catch (err) {
        console.error("LanguageDropdown load error:", err);
      }
    };
    load();
  }, [ctxLanguages]);

  // Handle selection
const selectLanguage = (name) => {
  const value = String(name || "all")
    .trim()
    .toLowerCase();

    try {
      if (value === "all") {
        localStorage.removeItem("selectedLanguage");
      } else {
        localStorage.setItem("selectedLanguage", value);
      }
    } catch {}

    if (typeof setSelected === "function") {
      setSelected(value);
    }

    window.dispatchEvent(
      new CustomEvent("languageSelect", { detail: value })
    );

    onClose();
  };

  const label =
    !ctxSelected || ctxSelected === "all"
      ? "Language ▾"
      : `${ctxSelected} ▾`;

  return (
    <>
      <button onClick={onToggle} className="hover:text-indigo-600">
        {label}
      </button>

      {open && (
        <div
          className="absolute left-0 mt-2 w-48 bg-white dark:bg-slate-800 border rounded shadow-lg py-2 z-50"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => selectLanguage("all")}
            className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            All
          </button>

          <div className="border-t my-1" />

          {languages.length === 0 ? (
            <div className="px-4 py-2 text-sm text-gray-500">
              No languages
            </div>
          ) : (
            languages.map((l) => (
              <button
                key={l.name}
                onClick={() => selectLanguage(l.name)}
                className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                {l.name}
              </button>
            ))
          )}
        </div>
      )}
    </>
  );
}

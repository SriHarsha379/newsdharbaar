// src/context/LanguageContext.jsx
import React, { createContext, useState, useEffect, useCallback } from "react";
import API from "../api/axios";

/**
 * LanguageContext
 *
 * Stores normalized language names:
 * all, english, telugu, hindi, tamil...
 */

export const LanguageContext = createContext({
  selected: "all",
  setSelected: () => {},
  languages: [],
  getLanguageId: () => null,
});

export const LanguageProvider = ({ children }) => {
  // Fallback languages (normalized)
  const fallback = [
    { _id: "all", code: "all", name: "All Languages" },
    { _id: "english", code: "english", name: "English" },
    { _id: "hindi", code: "hindi", name: "Hindi" },
    { _id: "telugu", code: "telugu", name: "Telugu" },
    { _id: "tamil", code: "tamil", name: "Tamil" },
  ];

  const [languages, setLanguages] = useState(fallback);

  // Selected language
  const [selected, setSelected] = useState(() => {
    try {
      return (
        String(localStorage.getItem("selectedLanguage") || "all")
          .trim()
          .toLowerCase()
      );
    } catch {
      return "all";
    }
  });

  /* ===============================
     LOAD LANGUAGES FROM BACKEND
  ================================ */
  const loadLanguages = useCallback(async () => {
    try {
      const res = await API.get("/languages");
      const payload = (res?.data && (res.data.data || res.data)) || [];

      if (Array.isArray(payload) && payload.length > 0) {
        const normalized = payload.map((l) => ({
          _id: String(
            l._id || l.id || l.name || l.code || l
          ).trim().toLowerCase(),

          code: String(
            l.code || l.name || l._id || l.id || l
          ).trim().toLowerCase(),

          name: String(
            l.name || l.code || l._id || l
          ).trim(),
        }));

        const list = [
          { _id: "all", code: "all", name: "All Languages" },
          ...normalized,
        ];

        setLanguages(list);
      }
    } catch (err) {
      // fallback remains
      console.warn("Language load failed. Using fallback.");
    }
  }, []);

  useEffect(() => {
    loadLanguages();
  }, [loadLanguages]);

  /* ===============================
     PERSIST SELECTION
  ================================ */
  useEffect(() => {
    try {
      if (selected && selected !== "all") {
        localStorage.setItem("selectedLanguage", selected);
      } else {
        localStorage.removeItem("selectedLanguage");
      }
    } catch {
      // ignore storage issues
    }

    // Broadcast selection
    window.dispatchEvent(
      new CustomEvent("languageSelect", {
        detail: selected || "all",
      })
    );
  }, [selected]);

  /* ===============================
     GET LANGUAGE ID
  ================================ */
  const getLanguageId = useCallback(
    (code) => {
      if (!code || code === "all") return null;

      const normalizedCode = String(code).trim().toLowerCase();

      const found = languages.find(
        (l) =>
          String(l.code).trim().toLowerCase() === normalizedCode ||
          String(l._id).trim().toLowerCase() === normalizedCode
      );

      return found ? found._id : null;
    },
    [languages]
  );

  return (
    <LanguageContext.Provider
      value={{
        selected,
        setSelected,
        languages,
        getLanguageId,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};
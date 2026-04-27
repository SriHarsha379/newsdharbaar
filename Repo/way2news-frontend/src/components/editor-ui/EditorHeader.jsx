// src/components/editor-ui/EditorHeader.jsx
import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function EditorHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const email = user?.email || "editor@way2news.app";

  return (
    <header
      className="
        w-full border-b border-slate-800
        bg-slate-900/90 backdrop-blur
        px-4 sm:px-6 py-3
        flex items-center justify-between gap-4
      "
    >
      {/* LEFT: Logo + Title */}
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-2xl bg-emerald-500 flex items-center justify-center text-sm font-bold text-white shadow-lg shadow-emerald-500/40">
          ED
        </div>

        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-[0.18em] text-slate-400">
            Editor Panel
          </span>
          <span className="text-sm sm:text-base font-semibold text-slate-50">
            Editor Dashboard
          </span>
        </div>
      </div>

      {/* RIGHT: User + actions */}
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="hidden sm:flex flex-col items-end">
          <span className="text-[11px] uppercase tracking-wide text-slate-400">
            Logged in as
          </span>
          <span className="text-xs sm:text-sm font-medium text-slate-100 truncate max-w-[200px]">
            {email}
          </span>
        </div>
          {/* 🏠 Home */}
<button
  type="button"
  onClick={() => navigate("/")}
  className="
    px-4 py-1.5 rounded-full text-xs sm:text-sm 
    bg-teal-500 text-white font-medium
    hover:bg-teal-400 transition
  "
>
  Home
</button>

{/* 🔒 Logout */}
<button
  type="button"
  onClick={logout}
  className="
    px-4 py-1.5 rounded-full text-xs sm:text-sm 
    bg-red-600 text-white font-medium
    hover:bg-red-500 transition
  "
>
  Logout
</button>

      </div>
    </header>
  );
}

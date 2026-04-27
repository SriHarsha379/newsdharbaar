import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function SuperAdminHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const doLogout = async () => {
    await logout();
    navigate("/login");
  };

  const displayName = user?.name || "Super Admin";
  const email = user?.email || "superadmin@way2news.app";

  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <header className="sa-topbar">
      {/* LEFT */}
      <div className="sa-topbar-left">
        <span className="sa-topbar-pill">Super Admin</span>
        <h1 className="sa-topbar-title">Way2News Platform</h1>
      </div>

      {/* RIGHT */}
      <div className="sa-topbar-right">

        {/* ⭐ HOME BUTTON — EXACT STYLE AS ADMIN HEADER */}
        <button
          className="sa-icon-btn"
          aria-label="Home"
          onClick={() => navigate("/")}
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            viewBox="0 0 24 24"
          >
            <path d="M3 11.5L12 4l9 7.5" />
            <path d="M5 10.5V20h5v-4h4v4h5v-9.5" />
          </svg>
        </button>

        {/* Notification Bell */}
        <button className="sa-icon-btn relative" aria-label="Notifications">
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            viewBox="0 0 24 24"
          >
            <path d="M18 16v-5a6 6 0 10-12 0v5" />
            <path d="M5 16h14" />
            <path d="M10 20a2 2 0 004 0" />
          </svg>

          <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full shadow" />
        </button>

        {/* Settings */}
        <button className="sa-icon-btn" aria-label="Settings">
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            viewBox="0 0 24 24"
          >
            <path d="M12 9a3 3 0 100 6 3 3 0 000-6z" />
            <path d="M19.4 15a2 2 0 01.4 1.1v1a2 2 0 01-2 2h-.1a2 2 0 00-1.7 1l-.5.9a2 2 0 01-2.7.7l-.9-.5a2 2 0 00-1.1-.4h-1a2 2 0 01-2-2v-.1a2 2 0 00-1-1.7l-.9-.5a2 2 0 01-.7-2.7l.5-.9a2 2 0 00.4-1.1v-1a2 2 0 01-2-2v-.1a2 2 0 012-2h.1a2 2 0 001.7-1l.5-.9a2 2 0 012.7-.7l.9.5a2 2 0 001.1.4h1a2 2 0 012 2v.1a2 2 0 001 1.7l.9.5a2 2 0 01.7 2.7l-.5.9a2 2 0 00-.4 1.1z" />
          </svg>
        </button>

        {/* User Dropdown */}
        <div className="relative">
          <button
            className="sa-user-avatar"
            onClick={() => setOpen(!open)}
          >
            {initials}
          </button>

          {open && (
            <div className="sa-user-dropdown animate-fade-slide">
              <div className="px-3 py-2 border-b border-slate-800">
                <div className="text-sm font-semibold text-slate-100">
                  {displayName}
                </div>
                <div className="text-xs text-slate-400">{email}</div>
              </div>

              <button
                onClick={doLogout}
                className="w-full text-left text-sm px-3 py-2 hover:bg-slate-800/70 text-red-300"
              >
                Logout
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}

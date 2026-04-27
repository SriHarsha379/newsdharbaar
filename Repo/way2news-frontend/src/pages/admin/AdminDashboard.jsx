// src/pages/admin/AdminDashboard.jsx
import React from "react";
import { Outlet } from "react-router-dom";
import AdminHeader from "../../components/admin-ui/AdminHeader";
import AdminSidebar from "../../components/admin-ui/AdminSidebar";

export default function AdminDashboard() {
  return (
    <div className="flex h-screen overflow-hidden admin-shell">

      {/* ===== LEFT SIDEBAR (FIXED — NO SCROLL) ===== */}
      <aside className="sidebar flex flex-col">
        <AdminSidebar />
      </aside>

      {/* ===== RIGHT SIDE CONTENT ===== */}
      <div className="flex-1 flex flex-col">

        {/* ===== FULL-WIDTH STICKY HEADER ===== */}
        <div className="sticky top-0 z-50 w-full">
          <AdminHeader />
        </div>

        {/* ===== SCROLLABLE PAGE CONTENT ===== */}
        <main className="flex-1 overflow-y-auto admin-shell-content p-6">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

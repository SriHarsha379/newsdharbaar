// src/pages/superadmin/SuperAdminLayout.jsx
import React from "react";
import { Outlet } from "react-router-dom";
import SuperAdminHeader from "../../components/superadmin-ui/SuperAdminHeader";
import SuperAdminSidebar from "./SuperAdminSidebar";

export default function SuperAdminLayout() {
  return (
    <div className="admin-shell relative">

      {/* Background noise overlay */}
      <div className="absolute inset-0 pointer-events-none noise-overlay" />

      {/* Sidebar */}
      <SuperAdminSidebar />

      {/* Right side */}
      <div className="admin-shell-content flex flex-col">

        {/* Glass Header */}
        <SuperAdminHeader />

        {/* Page content */}
        <main className="flex-1 px-6 py-6 animate-fade-slide">
          <Outlet />
        </main>

      </div>
    </div>
  );
}

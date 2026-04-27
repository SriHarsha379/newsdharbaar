import React from "react";
import { NavLink } from "react-router-dom";

// lucide icons
import {
  LayoutDashboard,
  Users,
  Newspaper,
  UserCheck,
  FolderKanban,
  BarChart,
} from "lucide-react";

const NavItem = ({ to, icon: Icon, label, iconClass }) => (
  <NavLink to={to} className="block">
    {({ isActive }) => (
      <div
        className={`flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition-all
        ${
          isActive
            ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-700/40"
            : "text-slate-300 hover:bg-slate-800 hover:text-white"
        }`}
      >
        <Icon
          size={18}
          className={`shrink-0 transition-all
          ${
            isActive
              ? "text-white drop-shadow-[0_0_10px_rgba(129,140,248,0.9)]"
              : iconClass
          }`}
        />
        <span>{label}</span>
      </div>
    )}
  </NavLink>
);

export default function SuperAdminSidebar() {
  return (
    <aside className="w-64 bg-slate-900/95 text-slate-200 border-r border-slate-800 backdrop-blur-xl min-h-screen p-5 shadow-2xl shadow-black/40">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-100">Super Admin Panel</h2>
      </div>

      <nav className="space-y-2">
        <NavItem
          to="/superadmin/dashboard"
          icon={LayoutDashboard}
          label="Dashboard"
          iconClass="text-sky-400"
        />

        <NavItem
          to="/superadmin/manage-admins"
          icon={UserCheck}
          label="Manage Admins"
          iconClass="text-emerald-400"
        />

        <NavItem
          to="/superadmin/articles"
          icon={Newspaper}
          label="Articles"
          iconClass="text-indigo-300"
        />

        <NavItem
          to="/superadmin/editors"
          icon={Users}
          label="Editors"
          iconClass="text-rose-300"
        />

        <NavItem
          to="/superadmin/categories"
          icon={FolderKanban}
          label="Categories"
          iconClass="text-orange-300"
        />

        <NavItem
          to="/superadmin/users"
          icon={Users}
          label="Users"
          iconClass="text-teal-300"
        />

        <NavItem
          to="/superadmin/analytics"
          icon={BarChart}
          label="Analytics"
          iconClass="text-violet-400"
        />
      </nav>
    </aside>
  );
}

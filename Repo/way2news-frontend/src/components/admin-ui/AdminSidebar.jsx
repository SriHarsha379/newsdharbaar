// src/components/admin-ui/AdminSidebar.jsx
import React from "react";
import { NavLink } from "react-router-dom";
import {
  FiGrid,
  FiFileText,
  FiUsers,
  FiTag,
  FiUser,
  FiBarChart2,
} from "react-icons/fi";

const NavItem = ({ to, icon: Icon, label, end }) => (
  <NavLink
    to={to}
    end={end}
    className={({ isActive }) =>
      `sidebar-item group ${isActive ? "active" : ""}`
    }
  >
    {/* Icon bubble */}
    <span
      className={`
        w-9 h-9 rounded-xl flex items-center justify-center
        transition-all duration-300
        bg-indigo-500/20 text-indigo-300
        group-hover:bg-indigo-500/30
        group-hover:text-indigo-200
      `}
    >
      <Icon className="text-lg" />
    </span>

    <span className="text-[14px] tracking-wide">
      {label}
    </span>
  </NavLink>
);

export default function AdminSidebar() {
  return (
    <aside className="sidebar">
      {/* Title */}
      <div className="px-4 pb-4">
        <h2 className="text-xl font-bold text-slate-100 tracking-wide">
          Admin Panel
        </h2>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col mt-2 gap-2">
        <NavItem to="/admin" end label="Dashboard" icon={FiGrid} />
        <NavItem to="/admin/articles" label="Articles" icon={FiFileText} />
        <NavItem to="/admin/editors" label="Editors" icon={FiUsers} />
        <NavItem to="/admin/categories" label="Categories" icon={FiTag} />
        <NavItem to="/admin/users" label="Users" icon={FiUser} />
        <NavItem to="/admin/analytics" label="Analytics" icon={FiBarChart2} />
      </nav>
    </aside>
  );
}

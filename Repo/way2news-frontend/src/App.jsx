// src/App.jsx
import { Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminLogin from "./pages/admin/AdminLogin";
import Profile from "./pages/Profile";

import PrivateRoute from "./components/common/PrivateRoute";
import { useAuth } from "./context/AuthContext";
import About from "./pages/About";

// Admin pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminHome from "./pages/admin/AdminHome";
import AdminArticles from "./pages/admin/AdminArticles";
import AdminEditors from "./pages/admin/AdminEditors";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminAnalytics from "./pages/admin/AdminAnalytics";

import AdminNewsList from "./pages/admin/AdminNewsList";
import CreateNews from "./pages/admin/CreateNews";
import EditNews from "./pages/admin/EditNews";

// Editor pages
import EditorDashboard from "./pages/EditorDashboard";
import NewsDashboard from "./pages/NewsDashboard";

// Super Admin
import SuperAdminLayout from "./pages/superadmin/SuperAdminLayout";
import SuperAdminDashboard from "./pages/superadmin/SuperAdminDashboard";
import ManageAdmins from "./pages/superadmin/ManageAdmins";

// Article details page
import NewsDetails from "./pages/NewsDetails";
import BreakingNews from "./pages/admin/BreakingNews";

function App() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <>
        <nav className="bg-gray-900 text-white p-4 flex justify-between items-center shadow-md">
          <h1 className="text-xl font-bold">📰 Way2News</h1>
        </nav>

        <div className="min-h-screen flex items-center justify-center text-gray-500 text-lg">
          Checking session…
        </div>
      </>
    );
  }

  return (
    <Routes>
      {/* ============================
          PUBLIC ROUTES
      ============================ */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/admin-login" element={<AdminLogin />} />
      <Route path="/breaking-news" element={<BreakingNews />} />
      <Route path="/about" element={<About />} />

      {/* ============================
          USER PROFILE (ALL ROLES)
      ============================ */}
      <Route
        path="/profile"
        element={
          <PrivateRoute
            requiredRole={["user", "editor", "admin", "superadmin"]}
          >
            <Profile />
          </PrivateRoute>
        }
      />

      {/* ============================
          ARTICLE DETAILS
      ============================ */}
      <Route
        path="/news/:id"
        element={
          <PrivateRoute
            requiredRole={["user", "editor", "admin", "superadmin"]}
          >
            <NewsDetails />
          </PrivateRoute>
        }
      />

      {/* ============================
          SUPER ADMIN ROUTES
      ============================ */}
      <Route
        path="/superadmin"
        element={
          <PrivateRoute requiredRole="superadmin">
            <SuperAdminLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<SuperAdminDashboard />} />
        <Route path="dashboard" element={<SuperAdminDashboard />} />
        <Route path="manage-admins" element={<ManageAdmins />} />

        <Route path="articles" element={<AdminArticles />} />
        <Route path="news" element={<AdminNewsList />} />
        <Route path="news/create" element={<CreateNews />} />
        <Route path="news/edit/:id" element={<EditNews />} />
        <Route path="editors" element={<AdminEditors />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="analytics" element={<AdminAnalytics />} />
      </Route>

      {/* ============================
          ADMIN ROUTES
      ============================ */}
      <Route
        path="/admin"
        element={
          <PrivateRoute requiredRole={["admin", "superadmin"]}>
            <AdminDashboard />
          </PrivateRoute>
        }
      >
        <Route index element={<AdminHome />} />
        <Route path="articles" element={<AdminArticles />} />
        <Route path="news" element={<AdminNewsList />} />
        <Route path="news/create" element={<CreateNews />} />
        <Route path="news/edit/:id" element={<EditNews />} />
        <Route path="editors" element={<AdminEditors />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="analytics" element={<AdminAnalytics />} />
      </Route>

      {/* ============================
          EDITOR ROUTES
      ============================ */}
      <Route
        path="/editor"
        element={
          <PrivateRoute requiredRole="editor">
            <EditorDashboard />
          </PrivateRoute>
        }
      />

      {/* ============================
          ADMIN / EDITOR NEWS DASHBOARD
      ============================ */}
      <Route
        path="/news"
        element={
          <PrivateRoute requiredRole={["admin", "editor"]}>
            <NewsDashboard />
          </PrivateRoute>
        }
      />
    </Routes>
  );
}

export default App;

// src/components/common/PrivateRoute.jsx
import { Navigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const PrivateRoute = ({ children, requiredRole }) => {
  const { user } = useAuth();

  // -----------------------
  // Not authenticated
  // -----------------------
  if (!user) {
    // 🔥 Always redirect to HOME page ("/")
    // This will show the "Please sign in to view articles" screen
    return <Navigate to="/" replace />;
  }

  // -----------------------
  // Editor-specific approval checks
  // -----------------------
  const requiresEditor =
    requiredRole === "editor" ||
    (Array.isArray(requiredRole) && requiredRole.includes("editor"));

    if (requiresEditor && user.role === "editor") {
  if (!user.isApproved) return <PendingApproval />;
  if (user.isRejected) return <Rejected />;
}

  // -----------------------
  // No role restriction -> allow
  // -----------------------
  if (!requiredRole) return children;

  // Ensure requiredRole is array
  const allowed = Array.isArray(requiredRole) ? requiredRole : [requiredRole];

  // -----------------------
  // 🔥 SUPERADMIN OVERRIDE (ALWAYS ALLOWED)
  // -----------------------
  if (user.role === "superadmin") {
    if (allowed.includes("admin") || allowed.includes("superadmin")) {
      return children;
    }
    return <Navigate to="/superadmin/dashboard" replace />;
  }

  // -----------------------
  // Standard allowed role
  // -----------------------
  if (allowed.includes(user.role)) return children;

  // -----------------------
  // Admin trying to access superadmin-only
  // -----------------------
  if (user.role === "admin" && allowed.includes("superadmin")) {
    return <Navigate to="/admin" replace />;
  }

  // -----------------------
  // Everyone else -> Denied
  // -----------------------
  return <AccessDenied />;
};

/* ===========================================================
   Custom block screens
=========================================================== */

const PendingApproval = () => (
  <div className="flex flex-col items-center justify-center min-h-screen text-center p-6">
    <h2 className="text-3xl font-semibold text-yellow-600 mb-4">
      ⏳ Waiting for Approval
    </h2>
    <p className="text-gray-700 mb-6 text-lg">
      Your editor account is created but waiting for admin approval.
    </p>
    <Link
      to="/"
      className="px-5 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
    >
      Go Back Home
    </Link>
  </div>
);

const Rejected = () => (
  <div className="flex flex-col items-center justify-center min-h-screen text-center p-6">
    <h2 className="text-3xl font-semibold text-red-600 mb-4">
      ❌ Application Rejected
    </h2>
    <p className="text-gray-700 mb-6 text-lg">
      Your editor request was rejected by admin.
    </p>
    <Link
      to="/"
      className="px-5 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
    >
      Go Back Home
    </Link>
  </div>
);

const AccessDenied = () => (
  <div className="flex flex-col items-center justify-center min-h-screen text-center p-6">
    <h2 className="text-3xl font-semibold text-red-600 mb-4">Access Denied 🚫</h2>
    <p className="text-gray-700 mb-6 text-lg">
      You do not have permission to view this page.
    </p>
    <Link
      to="/"
      className="px-5 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
    >
      Go Back Home
    </Link>
  </div>
);

export default PrivateRoute;

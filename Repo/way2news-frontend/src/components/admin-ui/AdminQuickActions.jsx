import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const AdminQuickActions = () => {
  const { user } = useAuth();
  const role = user?.role || "user";

  // Helper UI component for clean enabled/disabled buttons
  const ActionLink = ({ to, label, disabled }) => {
    return (
      <Link
        to={disabled ? "#" : to}
        className={`
          block w-full py-2 px-3 rounded-md text-center text-sm border
          transition 
          ${
            disabled
              ? "bg-slate-200 text-slate-400 cursor-not-allowed pointer-events-none"
              : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          }
        `}
      >
        {label}
      </Link>
    );
  };

  const isAdmin = role === "admin" || role === "superadmin";

  return (
    <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border dark:border-slate-700">
      <h3 className="font-semibold text-lg text-slate-800 dark:text-slate-100">
        Admin Panel
      </h3>
      <p className="text-sm text-gray-500 dark:text-gray-300 mt-1">
        Quick management tools
      </p>

      <div className="mt-4 space-y-3">

        {/* Always visible */}
        <Link
          to="/admin"
          className="block w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-center rounded-md text-sm"
        >
          Go to Admin Dashboard
        </Link>

        {/* Disabled for non-admins */}
        <ActionLink
          to="/editor"
          label="Editor Dashboard"
          disabled={!isAdmin}
        />

        <ActionLink
          to="/news"
          label="Manage News"
          disabled={!isAdmin}
        />

        <ActionLink
          to="/categories"
          label="Manage Categories"
          disabled={!isAdmin}
        />

      </div>
    </div>
  );
};

export default AdminQuickActions;

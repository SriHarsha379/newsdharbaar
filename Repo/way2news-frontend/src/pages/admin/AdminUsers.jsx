// src/pages/admin/AdminUsers.jsx
import { useState, useEffect } from "react";
import API from "../../api/axios";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/all-users");
      const payload = res.data?.data ?? res.data ?? [];
      setUsers(Array.isArray(payload) ? payload : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this user?")) return;
    await API.delete(`/admin/delete-user/${id}`);
    loadUsers();
  };

  return (
    <div className="text-slate-200">
      <h1 className="text-3xl font-bold mb-6">👤 Manage Users</h1>

      {loading ? (
        <p className="text-slate-400">Loading users...</p>
      ) : users.length === 0 ? (
        <p className="text-slate-400">No users found.</p>
      ) : (
        users.map((u) => (
          <div
            key={u._id}
            className="p-4 bg-slate-800 border border-slate-700 rounded-lg flex justify-between items-center shadow hover:bg-slate-700 transition mb-3"
          >
            <div>
              <p className="text-lg font-semibold text-white">{u.name}</p>
              <p className="text-sm text-slate-300">{u.email}</p>
            </div>

            <button
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-1.5 rounded-md"
              onClick={() => handleDelete(u._id)}
            >
              Delete
            </button>
          </div>
        ))
      )}
    </div>
  );
}

// src/pages/superadmin/ManageAdmins.jsx
import React, { useEffect, useState } from "react";
import axios from "../../api/axios";

export default function ManageAdmins() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    location: "",
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAdmins();
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && handleClose();
    if (showCreate) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showCreate]);

  const fetchAdmins = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get("/admin/admins");
      const data = res.data?.data || res.data || [];
      setAdmins(data);
    } catch (err) {
      setError("Failed to load admins");
      setAdmins([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this admin?")) return;
    try {
      await axios.delete(`/admin/admins/${id}`);
      setAdmins((prev) => prev.filter((a) => a._id !== id));
    } catch (err) {
      alert("Delete failed");
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError(null);

    if (!form.name || !form.email || !form.password || !form.location) {
      alert("Please fill all fields");
      setCreating(false);
      return;
    }

    try {
      const payload = {
        name: form.name,
        email: form.email,
        password: form.password,
        location: form.location,
        role: "admin",
        active: true,
      };

      const res = await axios.post("/admin/admins", payload, {
        headers: { "Content-Type": "application/json" },
        validateStatus: () => true,
      });

      if (res.status >= 200 && res.status < 300) {
        const created = res.data?.data || res.data;
        setAdmins((prev) => [created, ...prev]);
        handleClose();
      } else {
        alert("Create failed: " + (res.data?.message || "Unknown error"));
      }
    } catch (err) {
      alert("Create failed: " + err.message);
    }
    setCreating(false);
  };

  const handleClose = () => {
    setForm({ name: "", email: "", password: "", location: "" });
    setShowCreate(false);
  };

  return (
    <div className="sa-page text-slate-100">

      {/* TOP BAR */}
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-3xl font-bold text-white">Manage Admins</h1>
          <p className="text-sm text-slate-400 mt-1">
            View, create and manage admin accounts.
          </p>
        </div>

        <button
          className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 
                     text-white rounded-xl shadow-lg hover:scale-[1.03] transition"
          onClick={() => setShowCreate(true)}
        >
          + Create Admin
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="mb-4 p-4 bg-red-900/40 border border-red-700 rounded-xl text-red-300">
          {error}
        </div>
      )}

      {/* ADMIN TABLE CARD */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950/60 backdrop-blur-xl shadow-xl">

        <div className="px-6 py-3 border-b border-slate-800/70 bg-slate-900/60">
          <div className="text-sm font-semibold text-slate-300">
            All Admin Accounts
          </div>
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-4 text-slate-400">Loading...</div>
          ) : (
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                  <th className="px-6 py-3 text-left">Name</th>
                  <th className="px-6 py-3 text-left">Email</th>
                  <th className="px-6 py-3 text-left">Role</th>
                  <th className="px-6 py-3 text-center">Active</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {admins.length === 0 ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-6 py-6 text-center text-slate-500"
                    >
                      No admins found
                    </td>
                  </tr>
                ) : (
                  admins.map((a) => (
                    <tr
                      key={a._id}
                      className="border-b border-slate-800 hover:bg-slate-900/40"
                    >
                      <td className="px-6 py-3 text-slate-200">{a.name}</td>
                      <td className="px-6 py-3 text-slate-300">{a.email}</td>

                      {/* ROLE PILL */}
                      <td className="px-6 py-3">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold border
                          ${
                            a.role === "superadmin"
                              ? "bg-purple-500/20 text-purple-300 border-purple-500/40"
                              : "bg-emerald-500/15 text-emerald-300 border-emerald-400/40"
                          }`}
                        >
                          {a.role}
                        </span>
                      </td>

                      {/* ACTIVE STATE */}
                      <td className="px-6 py-3 text-center">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold border 
                          ${
                            a.active
                              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                              : "bg-rose-500/20 text-rose-300 border-rose-500/40"
                          }`}
                        >
                          {a.active ? "Yes" : "No"}
                        </span>
                      </td>

                      {/* DELETE BUTTON */}
                      <td className="px-6 py-3 text-right">
                        <button
                          className="px-3 py-1.5 bg-rose-600 text-white rounded-md 
                                     text-xs shadow hover:bg-rose-500"
                          onClick={() => handleDelete(a._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* CREATE MODAL */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={handleClose}
          />

          <div
            className="relative w-full max-w-md bg-slate-900/80 border border-slate-700 
                       rounded-2xl shadow-2xl backdrop-blur-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold">Create Admin</h3>
              <button
                className="text-slate-400 hover:text-white"
                onClick={handleClose}
              >
                ✖
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">

              {/* Name */}
              <div>
                <label className="text-sm text-slate-400">Name</label>
                <input
                  className="w-full mt-1 p-2 rounded bg-slate-800 border border-slate-700 text-white"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
              </div>

              {/* Email */}
              <div>
                <label className="text-sm text-slate-400">Email</label>
                <input
                  type="email"
                  className="w-full mt-1 p-2 rounded bg-slate-800 border border-slate-700 text-white"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                />
              </div>

              {/* Password */}
              <div>
                <label className="text-sm text-slate-400">Password</label>
                <input
                  type="password"
                  className="w-full mt-1 p-2 rounded bg-slate-800 border border-slate-700 text-white"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
              </div>

              {/* Location */}
              <div>
                <label className="text-sm text-slate-400">Location</label>
                <input
                  className="w-full mt-1 p-2 rounded bg-slate-800 border border-slate-700 text-white"
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                />
              </div>

              {/* MODAL FOOTER BUTTONS */}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  className="px-4 py-2 bg-slate-700/80 text-white rounded-lg"
                  onClick={handleClose}
                  disabled={creating}
                >
                  Close
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 
                             text-white rounded-lg shadow hover:scale-[1.03] transition"
                  disabled={creating}
                >
                  {creating ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

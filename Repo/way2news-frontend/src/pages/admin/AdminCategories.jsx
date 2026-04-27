// src/pages/admin/AdminCategories.jsx
import { useState, useEffect, useRef } from "react";
import API from "../../api/axios";

export default function AdminCategories() {
  const mountedRef = useRef(false);
  const [categories, setCategories] = useState([]);
  const [newCat, setNewCat] = useState({ name: "", description: "" });
  const [editCat, setEditCat] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    mountedRef.current = true;
    loadCategories();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const normalizePayload = (res) => {
    const payload = res?.data?.data ?? res?.data ?? [];
    return Array.isArray(payload) ? payload : [];
  };

  // ========= LOAD =========
  const loadCategories = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/categories");
      const payload = normalizePayload(res);
      if (mountedRef.current) {
        setCategories(payload);
        setMessage("");
      }
    } catch (err) {
      console.error("Category load error:", err);
      if (mountedRef.current) {
        setCategories([]);
        setMessage(
          err?.response?.data?.message || "Failed to load categories"
        );
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  // ========= ADD =========
  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newCat.name?.trim()) return alert("Name required");
    try {
      setLoading(true);
      await API.post("/admin/categories", {
        name: newCat.name.trim(),
        description: newCat.description?.trim() || "",
      });
      setNewCat({ name: "", description: "" });
      await loadCategories();
      setMessage("Category added");
    } catch (err) {
      console.error("Add category error:", err);
      alert(
        err?.response?.data?.message ||
          err.message ||
          "Failed to add category"
      );
    } finally {
      setLoading(false);
    }
  };

  // ========= UPDATE =========
  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editCat?.name?.trim()) return alert("Name required");
    try {
      setLoading(true);
      await API.put(`/admin/categories/${editCat._id}`, {
        name: editCat.name.trim(),
        description: editCat.description ?? "",
        status: editCat.status,
      });
      setEditCat(null);
      await loadCategories();
      setMessage("Category updated");
    } catch (err) {
      console.error("Update category error:", err);
      alert(
        err?.response?.data?.message ||
          err.message ||
          "Failed to update category"
      );
    } finally {
      setLoading(false);
    }
  };

  // ========= DELETE =========
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this category?"))
      return;
    try {
      setLoading(true);
      await API.delete(`/admin/categories/${id}`);
      await loadCategories();
      setMessage("Category deleted");
    } catch (err) {
      console.error("Delete category error:", err);
      alert(
        err?.response?.data?.message ||
          err.message ||
          "Failed to delete category"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/20 text-blue-400">
            🌐
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50">
            Manage Categories
          </h1>
        </div>

        {message && (
          <div className="text-xs sm:text-sm text-emerald-300 bg-emerald-900/30 border border-emerald-700 rounded-lg px-3 py-2">
            {message}
          </div>
        )}
      </div>

      {/* Add / Edit form */}
      <form
        onSubmit={editCat ? handleUpdate : handleAdd}
        className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3"
      >
        <h3 className="font-semibold text-slate-100 text-sm sm:text-base">
          {editCat ? "Edit Category" : "Add Category"}
        </h3>

        <input
          type="text"
          placeholder="Name"
          value={editCat ? editCat.name : newCat.name}
          onChange={(e) =>
            editCat
              ? setEditCat({ ...editCat, name: e.target.value })
              : setNewCat({ ...newCat, name: e.target.value })
          }
          className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-50 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          required
        />

        <textarea
          placeholder="Description"
          value={editCat ? editCat.description || "" : newCat.description}
          onChange={(e) =>
            editCat
              ? setEditCat({ ...editCat, description: e.target.value })
              : setNewCat({ ...newCat, description: e.target.value })
          }
          className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-950 text-slate-50 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          rows={3}
        />

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-60"
            disabled={loading}
          >
            {editCat ? "Update" : "Add"}
          </button>

          {editCat && (
            <button
              type="button"
              className="bg-slate-600 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
              onClick={() => setEditCat(null)}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Category list */}
      <div className="space-y-3">
        {loading && categories.length === 0 ? (
          <p className="text-slate-300 text-sm">Loading categories...</p>
        ) : categories.length === 0 ? (
          <p className="text-slate-300 text-sm">No categories found.</p>
        ) : (
          categories.map((cat) => (
            <div
              key={cat._id}
              className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm flex flex-col sm:flex-row justify-between gap-4"
            >
              <div>
                <p className="font-semibold text-slate-50 text-base sm:text-lg">
                  {cat.name}
                </p>
                <p className="text-sm text-slate-300 mt-1">
                  {cat.description || "No description"}
                </p>
              </div>

              <div className="flex items-center gap-2 sm:self-center">
                <button
                  onClick={() => setEditCat(cat)}
                  className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(cat._id)}
                  className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// src/pages/admin/AdminLogin.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

const STORAGE_KEY = "way2news_admin_credentials";

const AdminLogin = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const { email, password } = JSON.parse(saved);
        setFormData({ email: email || "", password: password || "" });
        setRemember(true);
      }
    } catch (e) {
      console.warn("Failed to read saved admin credentials", e);
    }
  }, []);

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const saveOrClearCredentials = (email, password) => {
    try {
      if (remember) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ email, password }));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      console.warn("Failed to save admin credentials", e);
    }
  };

  // robust helper to extract token/user from various shapes
  const extractTokenUser = (resData) => {
    if (!resData) return {};
    let token = resData?.token ?? resData?.data?.token ?? resData?.authToken ?? null;
    let user = resData?.user ?? resData?.data?.user ?? resData?.data ?? null;
    // if nested string
    if (!token && resData?.data && typeof resData.data === "string") {
      try {
        const parsed = JSON.parse(resData.data);
        token = token || parsed.token;
        user = user || parsed.user;
      } catch (e) { /* ignore */ }
    }
    return { token, user };
  };

  const tryFetchFallback = async (url) => {
    try {
      console.log("DEBUG: trying fallback fetch to", url);
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
        credentials: "include",
      });
      const data = await r.json();
      console.log("DEBUG: fallback fetch response:", r.status, data);
      return { ok: r.ok, data, status: r.status };
    } catch (err) {
      console.error("DEBUG: fallback fetch failed:", err);
      return { ok: false, error: err };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      console.log("DEBUG: API.defaults.baseURL =", API?.defaults?.baseURL);

      // 1) Try axios API first
      let res;
      try {
        res = await API.post("/auth/admin/login", formData);
        console.log("DEBUG: axios response:", res.status, res.data);
      } catch (axErr) {
        console.warn("DEBUG: axios call failed:", axErr?.response?.status, axErr?.response?.data || axErr.message);
        // try fallback using /api/auth/admin/login on same origin (common mismatch)
        const fallbackUrl = window.location.origin + "/api/auth/admin/login";
        const fb = await tryFetchFallback(fallbackUrl);
        if (fb.ok) {
          const { token, user } = extractTokenUser(fb.data);
          if (!token || !user) throw new Error("Fallback returned no token/user");
          // persist and login
          localStorage.setItem("token", token);
          localStorage.setItem("user", JSON.stringify(user));
          console.log("DEBUG: stored localStorage via fallback:", localStorage.getItem("user"));
          login(user, token);
          saveOrClearCredentials(formData.email, formData.password);
          setMessage("✅ Login successful (fallback). Redirecting...");
          setTimeout(() => navigate("/", { replace: true }), 100);
          return;
        } else {
          throw axErr;
        }
      }

      // 2) Extract token + user from axios response
      const { token, user } = extractTokenUser(res.data);
      console.log("DEBUG: extracted (axios) token,user:", token ? "OK" : null, user ? "OK" : null);

      if (!token || !user) {
        // if server returned an object wrapper e.g. { success:false, data:{...} }
        // try deeper shapes
        const deeper = res.data?.data ?? res.data?.payload ?? null;
        const deeperExtract = extractTokenUser(deeper);
        if (deeperExtract.token && deeperExtract.user) {
          // use deeper
          localStorage.setItem("token", deeperExtract.token);
          localStorage.setItem("user", JSON.stringify(deeperExtract.user));
          console.log("DEBUG: stored localStorage from deeper shape:", localStorage.getItem("user"));
          login(deeperExtract.user, deeperExtract.token);
          saveOrClearCredentials(formData.email, formData.password);
          setMessage("✅ Login successful (deeper). Redirecting...");
          setTimeout(() => navigate("/", { replace: true }), 100);
          return;
        }

        throw new Error("Invalid response shape (no token/user). Check server response in Network tab.");
      }

      // 3) Validate role
      if (user.role !== "admin" && user.role !== "superadmin") {
        setMessage("🚫 Only Admins & Super Admins can login here.");
        setLoading(false);
        return;
      }

      // 4) Persist -> login
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
      console.log("DEBUG: stored localStorage (axios):", localStorage.getItem("user"));

      login(user, token);
      saveOrClearCredentials(formData.email, formData.password);

      setMessage("✅ Login successful! Redirecting...");
      setTimeout(() => navigate("/", { replace: true }), 100);
    } catch (err) {
      console.error("Final login error:", err);
      setMessage(
        err?.response?.data?.message ||
        err?.message ||
        "❌ Login failed (see console)"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <form
        onSubmit={handleSubmit}
        autoComplete="off"
        className="bg-white shadow-lg rounded-lg p-8 w-full max-w-md"
      >
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">
          Admin Login 🔐
        </h2>

        <input
          type="email"
          name="email"
          autoComplete="new-email"
          placeholder="Admin Email"
          value={formData.email}
          onChange={handleChange}
          className="w-full mb-4 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />

        <input
          type="password"
          name="password"
          autoComplete="new-password"
          placeholder="Password"
          value={formData.password}
          onChange={handleChange}
          className="w-full mb-4 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />

        <div className="flex items-center justify-between mb-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={remember}
              onChange={() => setRemember((r) => !r)}
            />
            Remember me (autofill)
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`w-full py-2 rounded text-white transition ${
            loading ? "bg-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"
          }`}
        >
          {loading ? "Logging in..." : "Admin Login"}
        </button>

        {message && <p className="text-center text-sm mt-4 text-gray-600">{message}</p>}
      </form>
    </div>
  );
};

export default AdminLogin;

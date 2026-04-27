// src/api/axios.js  — REPLACE ENTIRE FILE WITH THIS
import axios from "axios";

const BACKEND_HOST = "http://localhost:5000"; // ← change 5000 if your backend uses a different port
const baseURL = `${BACKEND_HOST.replace(/\/+$/, "")}/api`;

const API = axios.create({
  baseURL,
  timeout: 10000,
});

// Attach token automatically from localStorage (if present)
API.interceptors.request.use(
  (req) => {
    try {
      const token = localStorage.getItem("token") || localStorage.getItem("authToken");
      if (token) {
        req.headers = req.headers || {};
        req.headers.Authorization = `Bearer ${token.replace(/(^"|"$)/g, "")}`;
      }
    } catch (e) {
      // ignore storage errors
    }
    return req;
  },
  (err) => Promise.reject(err)
);

API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (!err.response) return Promise.reject(err);
    if (err.response.status === 401) {
      try {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      } catch (e) {}
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

if (import.meta.env.DEV) window.__API__ = API;

export default API;

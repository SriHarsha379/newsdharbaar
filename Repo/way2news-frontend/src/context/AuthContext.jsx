import { createContext, useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const AuthContext = createContext();

const decodeJwtPayload = (token) => {
  try {
    if (!token) return null;
    const parts = token.split(".");
    if (parts.length < 2) return null;
    return JSON.parse(atob(parts[1]));
  } catch {
    return null;
  }
};

const normalizeUser = (raw) => {
  if (!raw) return null;
  const user = { ...raw };
  user.role = (user.role || user.roles || "user").toString();
  user.isApproved = !!user.isApproved;
  user.isRejected = !!user.isRejected;
  return user;
};

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    if (storedUser) {
      try {
        setUser(normalizeUser(JSON.parse(storedUser)));
      } catch {
        localStorage.removeItem("user");
      }
    } else if (token) {
      const payload = decodeJwtPayload(token);
      if (payload) {
        const id = payload.id || payload._id || payload.sub;
        const role = (payload.role || payload.roles || "user").toString();
        const minimal = normalizeUser({ _id: id, role });
        setUser(minimal);
        localStorage.setItem("user", JSON.stringify(minimal));
      }
    }

    setLoading(false);
  }, []);

  const login = (userData, token) => {
    const normalized = normalizeUser(userData);
    if (token) localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(normalized));
    setUser(normalized);
  };

  /**
   * logout(redirectTo)
   * - redirectTo (optional): path to navigate to after clearing auth.
   * - If not provided, defaults to '/login' for backwards compatibility.
   */
  const logout = (redirectTo = "/login") => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);

    // If you store axios default auth header, clear it here:
    // if (api && api.defaults && api.defaults.headers) delete api.defaults.headers.common["Authorization"];

    // Navigate to the requested route
    if (redirectTo) navigate(redirectTo);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, setUser }}>
      {loading ? (
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-lg text-gray-600">Checking session...</p>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

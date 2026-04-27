
// 📌 Auto detect location during registration (No manual input)
import { useState, useEffect } from "react";
import API from "../api/axios";
import { useNavigate } from "react-router-dom";

const Register = () => {
  const navigate = useNavigate();

  // 👇 Registration form state — location will be filled automatically
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "user",
    location: "", // location will be auto-updated using GPS + reverse geocoding
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [detectingLocation, setDetectingLocation] = useState(true);

  // 🌍 Use Effect — Detect location when page loads
  useEffect(() => {
    // Check if browser supports geolocation
    if (!navigator.geolocation) {
      setDetectingLocation(false);
      return;
    }

    // Get GPS coordinates
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;

        try {
          // Reverse geocoding API (Free)
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
          );
          const data = await res.json();

          // Extract city and state from response
          const city =
            data.address.city ||
            data.address.town ||
            data.address.village ||
            data.address.suburb ||
            data.address.district;
          const state = data.address.state;

          // Store formatted location in formData
          setFormData((prev) => ({
            ...prev,
            location: `${city}, ${state}`,
          }));
        } catch (error) {
          console.log("❌ Reverse geocoding failed");
        }

        // Stop loading message
        setDetectingLocation(false);
      },

      // If user rejects GPS permission
      () => {
        console.log("⚠ User denied location access");
        setDetectingLocation(false);
      }
    );
  }, []);

  // 📝 Input handler (only for name, email, password, role)
const handleChange = (e) => {
  const fieldMap = {
    register_name: "name",
    register_email: "email",
    register_password: "password",
    role: "role",
  };

  setFormData({
    ...formData,
    [fieldMap[e.target.name]]: e.target.value,
  });
};

  // 🚀 Submit form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      await API.post("/auth/register", formData);

      setMessage("✔ Registration successful! Redirecting...");
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      console.error("Registration error:", err);
      setMessage(err.response?.data?.message || "❌ Registration failed");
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
          Create an Account
        </h2>

        {/* Name */}
        <input
          type="text"
          name="register_name"
          placeholder="Full Name"
          value={formData.name}
          onChange={handleChange}
          required
          className="w-full mb-4 px-3 py-2 border rounded"
        />

        {/* Email */}
        <input
          type="email"
          name="register_email"
          autoComplete="off"
          placeholder="Email"
          value={formData.email}
          onChange={handleChange}
          required
          className="w-full mb-4 px-3 py-2 border rounded"
        />

        {/* Password */}
        <input
          type="password"
          name="register_password"
          autoComplete="new-password"
          placeholder="Password"
          value={formData.password}
          onChange={handleChange}
          required
          className="w-full mb-4 px-3 py-2 border rounded"
        />

        {/* 🌍 Auto Location Display (No manual input field) */}
        <div className="w-full mb-4 px-3 py-2 border rounded bg-gray-100 text-gray-700">
          {detectingLocation
            ? "📍 Detecting location..."
            : formData.location || "⚠ Location unavailable"}
        </div>

        {/* Role */}
        <select
          name="role"
          value={formData.role}
          onChange={handleChange}
          className="w-full mb-4 px-3 py-2 border rounded"
        >
          <option value="user">User</option>
          <option value="editor">Editor</option>
        </select>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || detectingLocation}
          className={`w-full py-2 rounded text-white ${
            loading || detectingLocation
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-green-600 hover:bg-green-700"
          }`}
        >
          {loading ? "Registering..." : "Register"}
        </button>

        {/* Message */}
        {message && (
          <p className="text-center mt-4 text-gray-600 font-medium">{message}</p>
        )}
      </form>
    </div>
  );
};

export default Register;

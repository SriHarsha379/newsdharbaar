// src/pages/Profile.jsx
import { useEffect, useState } from "react";
import PremiumNavbar from "../components/common/PremiumNavbar";
import { useAuth } from "../context/AuthContext";
import API from "../api/axios";

/**
 * Profile Page
 * - View & Edit profile
 * - Upload avatar
 * - Update DOB, language, gender
 * - Change password
 * - Deactivate / Delete account (inside Edit Profile)
 */
export default function Profile() {
  const { user, setUser } = useAuth();

  /* =====================
     PROFILE STATES
  ===================== */
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [language, setLanguage] = useState("");
  const [gender, setGender] = useState(""); // ✅ NEW
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [avatar, setAvatar] = useState(null);
  const [saving, setSaving] = useState(false);

  /* =====================
     PASSWORD STATES
  ===================== */
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  /* =====================
     ACTIVITY STATS
  ===================== */
  const [stats, setStats] = useState({
    reads: 0,
    likes: 0,
    comments: 0,
  });

  /* =====================
     INIT PROFILE DATA
  ===================== */
  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setLanguage(user.language || "");
      setGender(user.gender || "");
      setDateOfBirth(
        user.dateOfBirth ? user.dateOfBirth.split("T")[0] : ""
      );
    }
  }, [user]);

  /* =====================
     FETCH ACTIVITY STATS
  ===================== */
  useEffect(() => {
    API.get("/users/activity")
      .then((res) => setStats(res.data))
      .catch(() =>
        setStats({ reads: 0, likes: 0, comments: 0 })
      );
  }, []);

  /* =====================
     SAVE PROFILE
  ===================== */
  const handleSaveProfile = async () => {
    try {
      setSaving(true);

      const formData = new FormData();
      formData.append("name", name);
      formData.append("language", language);
      formData.append("gender", gender); // ✅ SEND GENDER
      formData.append("dateOfBirth", dateOfBirth);
      if (avatar) formData.append("avatar", avatar);

      const res = await API.put("/users/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setUser(res.data.user);
      setEditing(false);
      alert("Profile updated successfully");
    } catch (err) {
      alert("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  /* =====================
     CHANGE PASSWORD
  ===================== */
  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      alert("Please fill all password fields");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    try {
      setPasswordLoading(true);

      await API.put("/users/change-password", {
        currentPassword,
        newPassword,
        confirmPassword,
      });

      alert("Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      alert(err?.response?.data?.message || "Password update failed");
    } finally {
      setPasswordLoading(false);
    }
  };

  /* =====================
     DEACTIVATE ACCOUNT
  ===================== */
  const deactivateAccount = async () => {
    if (!window.confirm("Deactivate your account?")) return;
    await API.patch("/users/deactivate");
    alert("Account deactivated");
  };

  /* =====================
     DELETE ACCOUNT
  ===================== */
  const deleteAccount = async () => {
    if (!window.confirm("Delete account permanently?")) return;
    await API.delete("/users/delete");
    localStorage.clear();
    window.location.href = "/register";
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <PremiumNavbar />

      <div className="max-w-4xl mx-auto px-4 pt-10">
        {/* ================= PROFILE CARD ================= */}
        <div className="bg-white border rounded-2xl shadow-sm p-6">
          {/* HEADER */}
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-4">
              {/* AVATAR */}
              <label className="cursor-pointer">
                <input
                  type="file"
                  hidden
                  accept="image/*"
                  onChange={(e) => setAvatar(e.target.files[0])}
                />
                <div className="h-16 w-16 rounded-full bg-blue-600 text-white flex items-center justify-center text-2xl font-semibold overflow-hidden">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt="avatar"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    user.name?.[0]?.toUpperCase() || "U"
                  )}
                </div>
              </label>

              <div>
                {editing ? (
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="border rounded px-3 py-1 text-lg font-semibold"
                  />
                ) : (
                  <h2 className="text-2xl font-semibold">{user.name}</h2>
                )}
                <p className="text-sm text-slate-500 capitalize">
                  {user.role}
                </p>
              </div>
            </div>

            <button
              onClick={() =>
                editing ? handleSaveProfile() : setEditing(true)
              }
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white"
            >
              {editing ? "Save Profile" : "Edit Profile"}
            </button>
          </div>

          {/* DETAILS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Info label="Email" value={user.email} />
            <Info label="Role" value={user.role} />

            {/* DOB */}
            <Field
              label="Date of Birth"
              editing={editing}
              value={
                user.dateOfBirth
                  ? new Date(user.dateOfBirth).toLocaleDateString()
                  : "Not set"
              }
            >
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full border rounded px-3 py-2"
              />
            </Field>

            {/* GENDER */}
            <Field
              label="Gender"
              editing={editing}
              value={user.gender || "Not set"}
            >
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full border rounded px-3 py-2"
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </Field>
          </div>

          {/* ================= EDIT MODE EXTRAS ================= */}
          {editing && (
            <>
              {/* CHANGE PASSWORD */}
              <div className="mt-8 border-t pt-6">
                <h3 className="font-semibold mb-4">🔐 Change Password</h3>

                <input
                  type="password"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full border rounded px-3 py-2 mb-2"
                />

                <input
                  type="password"
                  placeholder="New password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full border rounded px-3 py-2 mb-2"
                />

                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full border rounded px-3 py-2 mb-3"
                />

                <button
                  onClick={handleChangePassword}
                  disabled={passwordLoading}
                  className="bg-red-600 text-white px-4 py-2 rounded"
                >
                  {passwordLoading ? "Updating..." : "Update Password"}
                </button>
              </div>

              {/* DANGER ZONE INSIDE EDIT */}
              <div className="mt-8 border-t pt-6">
                

                <button
                  onClick={deactivateAccount}
                  className="bg-orange-500 text-white px-4 py-2 rounded mr-3"
                >
                  Deactivate Account
                </button>

                <button
                  onClick={deleteAccount}
                  className="bg-red-600 text-white px-4 py-2 rounded"
                >
                  Delete Account
                </button>
              </div>
            </>
          )}
        </div>

        {/* ================= ACTIVITY STATS ================= */}
        <div className="bg-white border rounded-2xl shadow-sm p-6 mt-6">
          <h3 className="font-semibold mb-4">📊 Activity Summary</h3>

          <div className="grid grid-cols-3 gap-4 text-center">
            <StatBox label="Reads" value={stats.reads} />
            <StatBox label="Likes" value={stats.likes} />
            <StatBox label="Comments" value={stats.comments} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* =====================
   REUSABLE COMPONENTS
===================== */
function Info({ label, value }) {
  return (
    <div>
      <p className="text-xs uppercase text-slate-500 mb-1">{label}</p>
      <p className="font-medium">{value || "—"}</p>
    </div>
  );
}

function Field({ label, editing, value, children }) {
  return (
    <div>
      <p className="text-xs uppercase text-slate-500 mb-1">{label}</p>
      {editing ? children : <p className="font-medium">{value}</p>}
    </div>
  );
}

function StatBox({ label, value }) {
  return (
    <div className="border rounded-xl p-4">
      <p className="text-2xl font-bold text-blue-600">{value}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}

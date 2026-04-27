// src/pages/admin/AdminEditors.jsx
import { useState, useEffect } from "react";
import API from "../../api/axios";

export default function AdminEditors() {
  const [pending, setPending] = useState([]);
  const [approved, setApproved] = useState([]);
  const [rejected, setRejected] = useState([]);

  const [tab, setTab] = useState("approved");
  const [locationFilter, setLocationFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const keywordMatch = (text, query) => {
    if (!text || !query) return false;
    const words = text.toLowerCase().split(/[\s,.\-:;!?()]+/);
    return words.includes(query.toLowerCase());
  };

  const loadEditors = async () => {
    try {
      const p = await API.get("/admin/pending-editors");
      const a = await API.get("/admin/approved-editors");
      const r = await API.get("/admin/rejected-editors");

      setPending(Array.isArray(p.data) ? p.data : []);
      setApproved(Array.isArray(a.data) ? a.data : []);
      setRejected(Array.isArray(r.data) ? r.data : []);
    } catch (err) {
      console.error("Editor load error:", err);
      setPending([]);
      setApproved([]);
      setRejected([]);
    }
  };

  useEffect(() => {
    loadEditors();
  }, []);

  const handleApprove = async (id) => {
    await API.put(`/admin/approve-editor/${id}`);
    loadEditors();
  };

  const handleReject = async (id) => {
    await API.delete(`/admin/cancel-editor/${id}`);
    loadEditors();
  };

  const allEditors = [...pending, ...approved, ...rejected];

  const uniqueLocations = [
    "all",
    ...Array.from(
      new Set(allEditors.map((ed) => (ed.location ? ed.location.trim() : "Unknown")))
    ),
  ];

  const getFilteredList = () => {
    let list =
      tab === "pending"
        ? pending
        : tab === "approved"
        ? approved
        : rejected;

    if (locationFilter !== "all") {
      list = list.filter(
        (e) =>
          (e.location || "Unknown").toLowerCase() ===
          locationFilter.toLowerCase()
      );
    }

    if (searchQuery.trim() !== "") {
      const q = searchQuery.trim().toLowerCase();

      list = list.filter((ed) => {
        return (
          keywordMatch(ed.name, q) ||
          keywordMatch(ed.email, q) ||
          keywordMatch(ed.location, q)
        );
      });
    }

    return list;
  };

  const displayedList = getFilteredList();

  const locationCounts = {};
  allEditors.forEach((ed) => {
    const loc = ed.location || "Unknown";
    locationCounts[loc] = (locationCounts[loc] || 0) + 1;
  });

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-600/20 text-purple-400">
          👥
        </div>
        <h1 className="text-3xl font-bold text-white">Manage Editors</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setTab("pending")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === "pending"
              ? "bg-blue-600 text-white"
              : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
        >
          Pending
        </button>

        <button
          onClick={() => setTab("approved")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === "approved"
              ? "bg-green-600 text-white"
              : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
        >
          Approved
        </button>

        <button
          onClick={() => setTab("rejected")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === "rejected"
              ? "bg-red-600 text-white"
              : "bg-slate-800 text-slate-200 hover:bg-slate-700"
          }`}
        >
          Rejected
        </button>
      </div>

      {/* Search + filter row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Search */}
        <div>
          <label className="block text-slate-300 mb-2 font-medium">
            Search by Name / Email / Location
          </label>
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Location Filter */}
        <div>
          <label className="block text-slate-300 mb-2 font-medium">
            Filter by Location
          </label>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {uniqueLocations.map((loc) => (
              <option key={loc} value={loc} className="text-black">
                {loc.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Location Analytics */}
<div className="mb-8 rounded-2xl bg-slate-100 border border-slate-200 shadow-sm px-6 py-5">
  {/* Header */}
  <div className="flex items-center gap-3 mb-3">
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/10">
      <span className="text-lg">📊</span>
    </div>
    <div>
      <h2 className="text-base md:text-lg font-semibold text-slate-900">
        Location Analytics
      </h2>
      <p className="text-xs text-slate-500">
        Distribution of editors across locations
      </p>
    </div>
  </div>

  {/* Total */}
  <p className="text-sm font-medium text-slate-800 mb-3">
    Total Editors:{" "}
    <span className="font-semibold text-slate-900">
      {allEditors.length}
    </span>
  </p>

  {/* Locations list */}
  <div className="space-y-1.5">
    {Object.entries(locationCounts).map(([loc, count]) => (
      <div
        key={loc}
        className="flex items-center gap-2 text-sm text-slate-700"
      >
        <span className="text-pink-500 text-base leading-none">📍</span>
        <span>
          <span className="font-semibold">
            {loc || "Unknown"}
          </span>{" "}
          — {count} editor(s)
        </span>
      </div>
    ))}
  </div>
</div>


      {/* Editors List */}
      <div className="space-y-4">
        {displayedList.length === 0 ? (
          <p className="text-slate-400">No editors found.</p>
        ) : (
          displayedList.map((ed) => (
            <div
              key={ed._id}
              className="p-5 border border-slate-800 rounded-xl bg-slate-900 text-slate-100 shadow-md flex justify-between"
            >
              <div>
                <p className="font-semibold text-lg text-white">
                  {ed.name}
                </p>

                <p className="text-sm text-slate-300">{ed.email}</p>

                <p className="text-sm mt-1 text-slate-200">
                  📍 Location:{" "}
                  <span className="text-slate-100 font-medium">
                    {ed.location || "Not Provided"}
                  </span>
                </p>
              </div>

              <div className="space-x-2 flex items-start">
                {tab === "pending" && (
                  <>
                    <button
                      onClick={() => handleApprove(ed.id)}
                      className="bg-green-600 hover:bg-green-500 text-white px-3 py-1.5 rounded-lg text-sm"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject(ed.id)}
                      className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg text-sm"
                    >
                      Reject
                    </button>
                  </>
                )}

                {tab === "approved" && (
                  <button
                    onClick={() => handleReject(ed.id)}
                    className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg text-sm"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

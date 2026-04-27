// src/components/UploadMedia.jsx
import React, { useState } from "react";
import API from "../api/axios"; // your axios instance

/**
 * Props:
 * - multiple (bool) - allow multiple files
 * - onComplete (function) - called with array of uploaded file objects returned by backend
 */
export default function UploadMedia({ multiple = false, onComplete }) {
  const [files, setFiles] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploaded, setUploaded] = useState([]); // backend response objects
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    setFiles(e.target.files);
    setError("");
  };

  const handleUpload = async () => {
    if (!files || files.length === 0) {
      setError("Please choose a file first.");
      return;
    }

    const formData = new FormData();
    // backend expects "files" field (multer.array('files'))
    for (let i = 0; i < files.length; i++) {
      formData.append("files", files[i]);
    }

    try {
      setUploading(true);
      setProgress(0);
      setError("");

      const res = await API.post("/uploads/media", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (evt) => {
          if (evt.total) {
            const percent = Math.round((evt.loaded * 100) / evt.total);
            setProgress(percent);
          }
        },
      });

      // expected: { success: true, data: [ { kind, url, filename, providerId, ... } ] }
      const data = res.data?.data || [];
      setUploaded(data);
      if (onComplete) onComplete(data);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const removeUploaded = (index) => {
    const copy = [...uploaded];
    copy.splice(index, 1);
    setUploaded(copy);
    if (onComplete) onComplete(copy);
  };

  return (
    <div className="space-y-4 text-slate-100">
      {/* File chooser */}
      <div>
        <label className="block text-sm font-medium text-slate-200 mb-2">
          Choose file{multiple ? "s" : ""}:
        </label>

        <input
          type="file"
          multiple={multiple}
          onChange={handleFileChange}
          accept="image/*,video/*"
          className="
            block w-full rounded-lg cursor-pointer
            border border-slate-700 bg-slate-900
            text-slate-200
            file:mr-4 file:py-2 file:px-4
            file:rounded-lg file:border-0
            file:bg-indigo-600 file:text-white
            hover:file:bg-indigo-500
            focus:outline-none focus:ring-2 focus:ring-indigo-500
          "
        />
      </div>

      {/* Upload button + progress */}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={handleUpload}
          disabled={uploading || !files || files.length === 0}
          className={`
            inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold
            ${uploading || !files || files.length === 0
              ? "bg-slate-700 text-slate-300 cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm"}
          `}
        >
          {uploading ? `Uploading ${progress}%` : "Upload"}
        </button>

        {uploading && (
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <div className="w-40 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span>{progress}%</span>
          </div>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-md px-3 py-2">
          {error}
        </div>
      )}

      {/* Uploaded items */}
      {uploaded.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-100">Uploaded</h4>
          <div className="flex flex-wrap gap-4">
            {uploaded.map((u, i) => (
              <div
                key={i}
                className="w-40 rounded-2xl border border-slate-700 bg-slate-900/80 p-3 text-center"
              >
                {u.kind === "image" ? (
                  <img
                    src={u.url}
                    alt={u.filename || "uploaded"}
                    className="w-full h-24 rounded-xl object-cover mb-2 border border-slate-700/70"
                  />
                ) : (
                  <div className="w-full h-24 rounded-xl bg-slate-800 flex items-center justify-center text-xs text-slate-200 mb-2 border border-slate-700/70">
                    {u.kind || "file"}
                  </div>
                )}

                <div className="text-[11px] text-slate-200 truncate">
                  {u.filename}
                </div>
                <div className="text-[10px] text-slate-500 truncate">
                  {u.providerId}
                </div>

                <button
                  type="button"
                  onClick={() => removeUploaded(i)}
                  className="mt-2 inline-flex items-center justify-center rounded-lg bg-red-600 hover:bg-red-500 text-[11px] text-white px-3 py-1"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

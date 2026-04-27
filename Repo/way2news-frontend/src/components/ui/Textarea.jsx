import React from "react";

export default function Textarea({
  label,
  error,
  required,
  rows = 4,
  className = "",
  ...props
}) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label className="text-sm font-medium text-slate-200">
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      <textarea
        rows={rows}
        className="
          w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2.5 text-sm
          text-slate-50 shadow-sm
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
          placeholder:text-slate-500
          resize-y
        "
        {...props}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

import React from "react";

export default function Badge({
  children,
  variant = "default",
  className = "",
}) {
  const variants = {
    default: "bg-slate-800 text-slate-100",
    success: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/40",
    warning: "bg-amber-500/15 text-amber-300 border border-amber-500/40",
    danger: "bg-red-500/15 text-red-300 border border-red-500/40",
    info: "bg-blue-500/15 text-blue-300 border border-blue-500/40",
  };

  return (
    <span
      className={`
        inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium
        ${variants[variant]} ${className}
      `}
    >
      {children}
    </span>
  );
}

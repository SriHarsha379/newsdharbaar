import React from "react";

export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) {
  const base =
    "inline-flex items-center justify-center font-medium rounded-xl transition-all duration-150 " +
    "focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-500 " +
    "disabled:opacity-50 disabled:cursor-not-allowed";

  const variants = {
    primary:
      "bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow-md",
    outline:
      "border border-slate-500/60 text-slate-100 bg-slate-900 hover:bg-slate-800",
    ghost:
      "text-slate-200 hover:bg-slate-800/70",
    danger:
      "bg-red-600 text-white hover:bg-red-700 shadow-sm hover:shadow-md",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-5 py-2.5 text-base",
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

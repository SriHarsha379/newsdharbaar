import React from "react";

export default function Card({ children, className = "" }) {
  return (
    <div
      className={`
        rounded-2xl border border-slate-800 bg-slate-900/80
        shadow-lg shadow-slate-950/40 backdrop-blur
        ${className}
      `}
    >
      {children}
    </div>
  );
}

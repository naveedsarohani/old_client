import React, { useState } from 'react';
import { Check, Copy, Info, CircleCheck, CircleX, AlertTriangle, X } from 'lucide-react';
import { normalizeSeverity } from '../cloudConstants';

export const Btn = ({ variant = "primary", size = "md", className = "", children, ...rest }) => {
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm", lg: "px-5 py-2.5 text-sm" };
  const variants = {
    primary: "bg-primary text-white hover:bg-[#40407B] shadow-sm",
    secondary: "bg-white text-[#40407B] border border-gray-300 hover:border-primary hover:bg-[#EDEDFD]",
    ghost: "text-gray-600 hover:text-guardian-navy hover:bg-gray-100",
    accent: "bg-primary text-white hover:bg-[#40407B] shadow-sm",
    danger: "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100",
  };
  return (
    <button className={`inline-flex items-center gap-2 font-medium rounded-md transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed ${sizes[size]} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
};

export const Pill = ({ tone = "slate", className = "", children }) => {
  const tones = {
    slate: "bg-gray-100 text-gray-600 border-gray-200",
    red: "bg-red-50 text-red-700 border-red-200",
    orange: "bg-orange-50 text-orange-700 border-orange-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    sky: "bg-sky-50 text-sky-700 border-sky-200",
    green: "bg-emerald-50 text-emerald-700 border-emerald-200",
    indigo: "bg-[#EDEDFD] text-primary border-[#A5A6D0]",
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
};

export const SeverityPill = ({ severity, className = "" }) => {
  const sev = normalizeSeverity(severity);
  const toneMap = { Critical: "red", High: "orange", Medium: "amber", Low: "sky", Informational: "slate", Unknown: "slate" };
  return <Pill tone={toneMap[sev]} className={className}>{sev}</Pill>;
};

export const Field = ({ label, value, onChange, placeholder, type = "text", mono = false, hint, error }) => (
  <label className="block">
    <div className="flex items-center justify-between mb-1.5">
      <span className="text-xs font-medium text-gray-700">{label}</span>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full px-3 py-2 text-sm bg-white border rounded-md text-guardian-navy placeholder-slate-400 transition focus:outline-none focus:ring-2 focus:ring-[#EDEDFD] focus:border-primary ${mono ? "font-mono" : ""} ${error ? "border-red-300" : "border-gray-300"}`}
    />
    {hint && <div className="text-xs text-gray-500 mt-1.5 leading-relaxed">{hint}</div>}
  </label>
);

export const CopyField = ({ value, label }) => {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      {label && <div className="text-xs font-medium text-gray-700 mb-1.5">{label}</div>}
      <div className="flex items-stretch border border-gray-300 rounded-md bg-gray-50 overflow-hidden">
        <code className="flex-1 px-3 py-2 text-xs font-mono text-gray-700 truncate select-all">{value}</code>
        <button
          onClick={async () => { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
          className="px-3 border-l border-gray-300 text-gray-500 hover:text-primary hover:bg-white transition"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
        </button>
      </div>
    </div>
  );
};

export const Toast = ({ kind = "info", children, onClose }) => {
  const styles = {
    info: "bg-sky-50 border-sky-200 text-sky-900",
    success: "bg-emerald-50 border-emerald-200 text-emerald-900",
    warn: "bg-amber-50 border-amber-200 text-amber-900",
    error: "bg-red-50 border-red-200 text-red-900",
  };
  const Icon = { info: Info, success: CircleCheck, warn: AlertTriangle, error: CircleX }[kind];
  return (
    <div className={`flex items-start gap-3 px-4 py-3 border rounded-lg ${styles[kind]}`}>
      <Icon size={16} className="mt-0.5 shrink-0" />
      <div className="flex-1 text-sm">{children}</div>
      {onClose && <button onClick={onClose}><X size={14} className="opacity-60 hover:opacity-100" /></button>}
    </div>
  );
};

export const SetupSection = ({ number, title, children }) => (
  <div className="mb-5 last:mb-0">
    <div className="flex items-baseline gap-2 mb-3">
      <span className="font-mono text-[10px] text-gray-400 uppercase tracking-wider">Step {number}</span>
      <h3 className="text-sm font-semibold text-guardian-navy">{title}</h3>
    </div>
    <div className="pl-4 border-l-2 border-gray-100">{children}</div>
  </div>
);

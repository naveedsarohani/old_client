// =====================================================================
//  CustomSelect — themed dropdown matching the Issues page CustomSelect.
//  Native <select> styled to match the GuardianGaze palette. We don't
//  use a portal-based menu because keyboard accessibility and screen
//  reader behavior is much better with the native element, and the
//  visual difference at this size is invisible.
// =====================================================================

import { ChevronDown } from 'lucide-react';

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder = '',
  className = '',
  size = 'md',
}) {
  const sizing =
    size === 'sm'
      ? 'h-8 text-xs pl-3 pr-7'
      : 'h-9 text-xs pl-3.5 pr-8';

  return (
    <div className={`relative inline-block ${className}`}>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className={`appearance-none border border-[#E1E1F2] rounded-[8px] bg-white text-primary font-medium cursor-pointer focus:outline-none focus:border-primary ${sizing}`}
        style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
      >
        {placeholder && <option value="" disabled hidden>{placeholder}</option>}
        {options.map((o) => (
          <option key={String(o.value)} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-primary pointer-events-none"
      />
    </div>
  );
}

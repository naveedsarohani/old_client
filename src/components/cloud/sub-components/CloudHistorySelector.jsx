import React from 'react';
import { ChevronDown } from 'lucide-react';

const CloudHistorySelector = ({ scans, selectedScanId, onSelect }) => {
  if (!scans || scans.length === 0) return null;

  const selected = scans.find(s => s.scan_id === selectedScanId) || scans[0];

  return (
    <div className="mb-4 flex items-center gap-3">
      <div className="relative">
        <select
          value={selected?.scan_id || ''}
          onChange={(e) => onSelect(e.target.value)}
          className="appearance-none bg-white border border-gray-200 text-gray-700 text-sm rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-[#EDEDFD] focus:border-primary cursor-pointer"
        >
          {scans.map(s => {
            const dateStr = s.completed_at
              ? new Date(s.completed_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
              : '—';
            return (
              <option key={s.scan_id} value={s.scan_id}>
                {dateStr} · {s.summary?.total ?? 0} findings · {s.duration_seconds ? `${s.duration_seconds}s` : ''}
              </option>
            );
          })}
        </select>
        <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>
      <span className="text-[11px] text-gray-400">{scans.length} scan{scans.length !== 1 ? 's' : ''} available</span>
    </div>
  );
};

export default CloudHistorySelector;

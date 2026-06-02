import React from 'react';
import { ShieldAlert, Database } from 'lucide-react';
import DashboardCard from '../../../common/DashboardCard';
import Badge from '../../../common/Badge';

const CrownJewelsWidget = ({ data, onFindingClick, isLoading = false }) => {
  if (!isLoading && (!data || data.length === 0)) return null;
  return (
    <DashboardCard className="h-fit" cardIcon={<ShieldAlert size={18} />} cardIconClass="bg-amber-100 text-amber-700" title="Crown Jewels at Risk" subtitle="Critical assets with outsized blast radius" infoText="Top cloud resources appearing in the most high-severity findings — a compromise here has the biggest impact." isLoading={isLoading}>
      <div className="divide-y divide-gray-100 mt-2">
        {data.map((j, idx) => (
          <div
            key={idx}
            className="flex items-center gap-3 py-2.5 cursor-pointer hover:bg-gray-50/80 transition-colors rounded-lg px-1"
            onClick={() => j.findings[0] && onFindingClick?.(j.findings[0])}
          >
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
              <Database size={14} className="text-amber-700" />
            </div>
            <div className="flex-1 min-w-0">
              <code className="text-[12px] font-semibold text-gray-900 truncate block">{j.name}</code>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] text-gray-400">{j.type}</span>
                {j.region && <span className="text-[10px] bg-gray-100 px-1.5 rounded text-gray-500">{j.region}</span>}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <Badge label={j.topSev} />
              <span className="text-[10px] text-gray-400">{j.findings.length} finding{j.findings.length !== 1 ? 's' : ''}</span>
            </div>
          </div>
        ))}
      </div>
    </DashboardCard>
  );
};

export default CrownJewelsWidget;

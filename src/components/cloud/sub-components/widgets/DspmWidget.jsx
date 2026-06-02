import React from 'react';
import { HardDrive } from 'lucide-react';
import DashboardCard from '../../../common/DashboardCard';

const DspmWidget = ({ data, isLoading = false }) => {
  return (
    <DashboardCard className="h-fit" cardIcon={<HardDrive size={18} />} cardIconClass="bg-emerald-100 text-emerald-700" title="Data Security Posture (DSPM)" subtitle="Where sensitive data lives — and how it's protected" infoText="Storage, logging, and Key Vault findings grouped by data security posture categories." isLoading={isLoading}>
      <div className="grid grid-cols-2 gap-2 mt-3">
        {data.map(d => {
          const toneMap = { critical: 'text-critical', warn: 'text-medium', neutral: 'text-gray-800' };
          return (
            <div key={d.label} className="rounded-lg bg-gray-50 p-3">
              <div className={`text-[20px] font-bold tabular-nums ${toneMap[d.tone] || 'text-gray-800'}`}>{d.value}</div>
              <div className="mt-0.5 text-[10px] text-gray-500">{d.label}</div>
            </div>
          );
        })}
      </div>
    </DashboardCard>
  );
};

export default DspmWidget;

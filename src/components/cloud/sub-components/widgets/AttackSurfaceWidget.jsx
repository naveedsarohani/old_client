import React from 'react';
import { Globe } from 'lucide-react';
import DashboardCard from '../../../common/DashboardCard';

const AttackSurfaceWidget = ({ data, isLoading = false }) => {
  return (
    <DashboardCard className="h-fit" cardIcon={<Globe size={18} />} cardIconClass="bg-sky-100 text-sky-700" title="Attack Surface Exposure" subtitle="What an attacker sees from outside" infoText="Internet-facing assets, public storage, compute misconfigs, and exposed secrets derived from scan findings." isLoading={isLoading}>
      <div className="grid grid-cols-2 gap-2 mt-3">
        {data.map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="rounded-xl bg-gray-50 border border-gray-100 shadow-sm p-3">
              <div className="flex items-center justify-between mb-2">
                <Icon size={13} className="text-gray-400" />
                <span className="text-[20px] font-extrabold tabular-nums text-gray-800 leading-none">{s.value}</span>
              </div>
              <p className="text-[11px] font-semibold text-gray-700">{s.label}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">{s.meta}</p>
            </div>
          );
        })}
      </div>
    </DashboardCard>
  );
};

export default AttackSurfaceWidget;

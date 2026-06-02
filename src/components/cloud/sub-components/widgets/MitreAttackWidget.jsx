import React from 'react';
import { Network as NetworkIcon } from 'lucide-react';
import DashboardCard from '../../../common/DashboardCard';

const MitreAttackWidget = ({ data, isLoading = false }) => {
  return (
    <DashboardCard className="h-fit" cardIcon={<NetworkIcon size={18} />} cardIconClass="bg-gray-100 text-gray-700" title="MITRE ATT&CK Coverage" subtitle="Tactic exposure derived from scan findings" infoText="Color-coded by exposure: red = high, amber = some, green = clean. Each count shows relevant service findings." isLoading={isLoading}>
      <div className="grid grid-cols-2 gap-1.5 mt-3">
        {data.map(t => {
          const bg = { high: 'bg-critical-secondary', low: 'bg-medium-secondary', none: 'bg-success-secondary' }[t.level];
          const tc = { high: 'text-critical', low: 'text-medium', none: 'text-success' }[t.level];
          const dot = { high: 'bg-critical', low: 'bg-medium', none: 'bg-success' }[t.level];
          return (
            <div key={t.name} className={`rounded-lg ${bg} px-2.5 py-2`}>
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
                <span className="text-[10px] font-semibold text-gray-700 truncate">{t.name}</span>
              </div>
              <div className={`text-[14px] font-bold tabular-nums ${tc}`}>{t.count}</div>
            </div>
          );
        })}
      </div>
    </DashboardCard>
  );
};

export default MitreAttackWidget;

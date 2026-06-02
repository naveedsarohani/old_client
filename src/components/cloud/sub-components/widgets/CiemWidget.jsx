import React from 'react';
import { Users } from 'lucide-react';
import DashboardCard from '../../../common/DashboardCard';

const CiemWidget = ({ data, isLoading = false }) => {
  return (
    <DashboardCard className="h-fit" cardIcon={<Users size={18} />} cardIconClass="bg-amber-100 text-amber-700" title="Identity & Access (CIEM)" subtitle="Who can do what — and where you're over-exposed" infoText="IAM/RBAC, Key Vault, Defender, and Monitor findings grouped by identity and access risk categories." isLoading={isLoading}>
      <div className="grid grid-cols-2 gap-2 mt-3">
        {data.map(c => {
          const toneMap = { critical: { bar: 'bg-critical', text: 'text-critical' }, warn: { bar: 'bg-medium', text: 'text-medium' }, neutral: { bar: 'bg-gray-300', text: 'text-gray-600' } };
          const t = toneMap[c.tone] || toneMap.neutral;
          return (
            <div key={c.label} className="rounded-lg bg-gray-50 p-3">
              <p className="text-[10px] text-gray-500 mb-1">{c.label}</p>
              <div className={`text-[20px] font-bold leading-none tabular-nums ${t.text}`}>{c.value}</div>
              <div className="mt-2 h-1 rounded-full bg-white overflow-hidden">
                <div className={`h-full rounded-full ${t.bar}`} style={{ width: `${c.risk}%` }} />
              </div>
              <p className="mt-1 text-[10px] text-gray-400">{c.sub}</p>
            </div>
          );
        })}
      </div>
    </DashboardCard>
  );
};

export default CiemWidget;

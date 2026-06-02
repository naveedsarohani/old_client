import React from 'react';
import { MapPin } from 'lucide-react';
import DashboardCard from '../../../common/DashboardCard';
import Badge from '../../../common/Badge';

const RegionOverviewWidget = ({ data, isLoading = false }) => {
  if (!isLoading && (!data || data.length === 0)) return null;
  return (
    <DashboardCard className="h-fit" cardIcon={<MapPin size={18} />} cardIconClass="bg-indigo-100 text-indigo-700" title="Region Overview" subtitle="Findings and resources by region" infoText="Breakdown of findings and affected resources across all scanned regions." isLoading={isLoading}>
      <div className="mt-3 overflow-hidden rounded-lg border border-gray-100">
        <table className="w-full text-[11px]">
          <thead><tr className="bg-gray-50 text-gray-500">
            <th className="text-left px-3 py-1.5 font-semibold">Region</th>
            <th className="text-right px-3 py-1.5 font-semibold">Resources</th>
            <th className="text-right px-3 py-1.5 font-semibold">Findings</th>
            <th className="text-right px-3 py-1.5 font-semibold">Top Sev</th>
          </tr></thead>
          <tbody className="divide-y divide-gray-50">
            {data.slice(0, 8).map(r => (
              <tr key={r.name} className="hover:bg-gray-50/60 transition-colors">
                <td className="px-3 py-1.5 font-medium text-gray-800">{r.name}</td>
                <td className="px-3 py-1.5 text-right text-gray-600 tabular-nums">{r.resources}</td>
                <td className="px-3 py-1.5 text-right font-semibold text-gray-800 tabular-nums">{r.findings}</td>
                <td className="px-3 py-1.5 text-right"><Badge label={r.topSev} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardCard>
  );
};

export default RegionOverviewWidget;

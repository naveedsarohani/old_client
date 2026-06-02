import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts';
import DashboardCard from '../../../common/DashboardCard';

const PRIMARY = {
  High:   '#c13737',
  Medium: '#ca8a04',
  Low:    '#84cc16',
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const service = payload[0].payload.service;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-xl px-3 py-2 text-xs">
      <div className="font-semibold text-gray-800 mb-1.5">{service}</div>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center justify-between gap-4 mb-0.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PRIMARY[p.name] }} />
            <span className="font-medium" style={{ color: PRIMARY[p.name] }}>{p.name}</span>
          </div>
          <span className="font-bold text-gray-800">{p.value}</span>
        </div>
      ))}
    </div>
  );
};

const ServiceRiskHeatmapWidget = ({ data, isLoading = false }) => {
  if (!isLoading && (!data || data.length === 0)) return null;
  return (
    <DashboardCard className="h-fit" title="Service Risk Heatmap" subtitle="Severity breakdown per service" infoText="Stacked bar showing High / Medium / Low findings per cloud service — sorted by total risk weight." isLoading={isLoading}>
      <div className="mt-2">
        <ResponsiveContainer width="100%" height={Math.max(180, data.length * 28)}>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#f3f4f6" strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" hide />
            <YAxis dataKey="service" type="category" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 10 }} width={90} />
            <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
            <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
            <Bar dataKey="High" stackId="a" fill={PRIMARY.High} fillOpacity={0.65} barSize={10} name="High" />
            <Bar dataKey="Medium" stackId="a" fill={PRIMARY.Medium} fillOpacity={0.65} barSize={10} name="Medium" />
            <Bar dataKey="Low" stackId="a" fill={PRIMARY.Low} fillOpacity={0.65} barSize={10} radius={[0, 3, 3, 0]} name="Low" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </DashboardCard>
  );
};

export default ServiceRiskHeatmapWidget;

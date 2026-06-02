import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import DashboardCard from '../../../common/DashboardCard';

const PRIMARY = '#6060A6';

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const entry = payload[0];
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-xl px-3 py-2 text-xs">
      <div className="font-semibold mb-1" style={{ color: PRIMARY }}>{entry.payload.name}</div>
      <div className="font-bold text-gray-800">{entry.value} findings</div>
    </div>
  );
};

const ServiceRiskOverviewWidget = ({ data, isLoading = false }) => {
  if (!isLoading && (!data || data.length === 0)) return null;
  return (
    <DashboardCard className="h-fit" title="Service Risk Overview" subtitle="All services by total finding count" infoText="A side-by-side bar comparison of total findings across every scanned cloud service." isLoading={isLoading}>
      <div className="mt-2">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 30, left: 10, bottom: 0 }}>
            <CartesianGrid stroke="#f3f4f6" strokeDasharray="3 3" vertical={false} />
            <XAxis type="number" hide />
            <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: PRIMARY, fontSize: 11 }} width={80} />
            <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
            <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={12} fill={PRIMARY} fillOpacity={0.65} name="Findings" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </DashboardCard>
  );
};

export default ServiceRiskOverviewWidget;

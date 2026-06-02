import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';
import DashboardCard from '../../../common/DashboardCard';

const PRIMARY = {
  Critical: '#b91c1c',
  High:     '#c13737',
  Medium:   '#ca8a04',
  Low:      '#84cc16',
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const entry = payload[0];
  const name = entry.name;
  const color = PRIMARY[name];
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-xl px-3 py-2 text-xs">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
        <span className="font-semibold" style={{ color }}>{name}</span>
      </div>
      <div className="font-bold text-gray-800">{entry.value} findings</div>
    </div>
  );
};

const SeverityDistributionWidget = ({ data, isLoading = false }) => {
  if (!isLoading && (!data || data.length === 0)) return null;
  return (
    <DashboardCard className="h-fit" title="Severity Distribution" subtitle="Finding breakdown by severity level" infoText="Proportional breakdown of all identified security risks across severity levels." isLoading={isLoading}>
      <div className="mt-2">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={70}
              paddingAngle={3}
              label={({ name, value }) => `${name}: ${value}`}
              labelLine={false}
              labelStyle={{ fill: '#374151', fontSize: 11, fontWeight: 600 }}
            >
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.color} fillOpacity={entry.fillOpacity} />
              ))}
            </Pie>
            <RechartsTooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </DashboardCard>
  );
};

export default SeverityDistributionWidget;

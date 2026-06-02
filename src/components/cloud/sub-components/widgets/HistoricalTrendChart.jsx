import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import DashboardCard from '../../../common/DashboardCard';

const COLORS = {
  historical: '#6b7280',
  current: '#6060A6',
  grid: '#f3f4f6',
  axis: '#6060A6',
};

const formatDate = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  const value = payload[0].value;

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-xl px-3 py-2 text-xs">
      <div className="font-semibold text-gray-800 mb-1">{label}</div>
      <div className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS.current }} />
        <span className="text-gray-600">Findings:</span>
        <span className="font-bold" style={{ color: COLORS.current }}>{value}</span>
      </div>
    </div>
  );
};

const HistoricalTrendChart = ({ scans, isLoading = false }) => {
  const chartData = React.useMemo(() => {
    if (!scans || scans.length === 0) return [];

    return [...scans]
      .filter(s => s.completed_at)
      .sort((a, b) => new Date(a.completed_at) - new Date(b.completed_at))
      .map(s => ({
        date: formatDate(s.completed_at),
        total: s.summary?.total ?? 0,
      }));
  }, [scans]);

  const hasMultiPoint = chartData.length > 1;

  return (
    <DashboardCard
      className="h-fit"
      cardIcon={<TrendingUp size={18} />}
      cardIconClass="bg-primary-secondary text-primary"
      title="Historical Findings Trend"
      subtitle="Security posture trajectory over time"
      infoText="Chronological view of total findings per scan over time."
      isLoading={isLoading}
    >
      <div className="mt-2">
        {!hasMultiPoint ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <TrendingUp size={28} className="text-gray-300 mb-2" />
            <p className="text-sm text-gray-500 font-medium">More scans needed to generate a trendline</p>
            <p className="text-xs text-gray-400 mt-1">Run additional scans to see your security posture over time.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData} margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="historicalFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.current} stopOpacity={0.15} />
                  <stop offset="95%" stopColor={COLORS.current} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                stroke={COLORS.axis}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                stroke={COLORS.axis}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <RechartsTooltip
                content={<CustomTooltip />}
                cursor={{ stroke: '#E5E7EB' }}
              />
              <Area
                type="monotone"
                dataKey="total"
                fill="url(#historicalFill)"
                dot={{ r: 3, fill: COLORS.current }}
                activeDot={{ r: 5 }}
                name="Findings"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </DashboardCard>
  );
};

export default HistoricalTrendChart;

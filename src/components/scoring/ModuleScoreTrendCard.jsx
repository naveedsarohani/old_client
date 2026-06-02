import { AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip as ReTooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Minus, Sparkles, Calendar } from 'lucide-react';
import LoadingState from '../common/LoadingState';
import {
    normalizeHistory,
    computeTrend,
    getRiskTone,
    getTrendVariant,
} from '../../utils/scoreHistory';
import { CHART, BORDER, TEXT } from '../../configs/theme.tokens';

// ─────────────────────────────────────────────────────────────────────────────
// Score Trend Card — visualizes historical risk movement.
//
// Three render branches:
//   1. No history at all      → empty state ("No history yet")
//   2. Exactly ONE entry      → "Initial Assessment" state (no fake trend)
//   3. Multiple entries       → area chart + delta pill
//
// Uses the shared scoring utilities so every module renders trends the same
// way. Recharts is already pulled in by Compliance.jsx, so no new dependency.
// ─────────────────────────────────────────────────────────────────────────────

const ModuleScoreTrendCard = ({
    title = 'Risk Trend',
    subtitle = 'Score history & movement',
    isLoading,
    historyRecords = [],
}) => {
    const points = normalizeHistory(historyRecords);
    const trend  = computeTrend(points);

    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 h-full flex flex-col">
            <header className="mb-3">
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-500">{title}</div>
                <div className="text-[12px] text-gray-400 mt-1">{subtitle}</div>
            </header>

            {isLoading ? (
                <div className="flex-1 flex justify-center items-center">
                    <LoadingState minHeight="180px" size="h-10 w-10" />
                </div>
            ) : points.length === 0 ? (
                <EmptyHistory />
            ) : points.length === 1 ? (
                <InitialAssessment point={points[0]} />
            ) : (
                <MultiPointTrend points={points} trend={trend} />
            )}
        </div>
    );
};

// ── Branch 1: zero history ──────────────────────────────────────────────────
const EmptyHistory = () => (
    <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
        <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-3">
            <Calendar className="w-5 h-5 text-gray-400" />
        </div>
        <div className="text-sm font-medium text-gray-500">No history yet</div>
        <div className="text-[12px] text-gray-400 mt-1 max-w-xs">
            Run an assessment to start tracking how this module's score changes over time.
        </div>
    </div>
);

// ── Branch 2: single entry (initial assessment) ─────────────────────────────
const InitialAssessment = ({ point }) => {
    const tone = getRiskTone(point.risk);
    return (
        <div className="flex-1 flex flex-col">
            <div className="flex items-start justify-between">
                <div>
                    <div className="text-[10px] uppercase tracking-[0.12em] text-gray-400 font-semibold">Initial assessment</div>
                    <div className={`text-[40px] font-extrabold mt-1 leading-none ${tone.textClass}`}>{point.risk}</div>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-info-secondary text-info text-[11px] font-semibold">
                    <Sparkles size={13} />
                    <span>First scan</span>
                </div>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center mt-4 py-6 rounded-xl bg-gray-50 border border-dashed border-gray-200">
                <div className="text-[12px] text-gray-500 font-medium">No historical trend yet</div>
                <div className="text-[11px] text-gray-400 mt-1 max-w-xs text-center">
                    Re-run the assessment to compare progress and see how the risk score evolves.
                </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] text-gray-400">
                <span>Recorded</span>
                <span className="font-medium text-gray-600">{point.label}</span>
            </div>
        </div>
    );
};

// ── Branch 3: multi-point area chart ────────────────────────────────────────
const MultiPointTrend = ({ points, trend }) => {
    const variant   = getTrendVariant(trend.direction);
    const tone      = getRiskTone(trend.current);
    const IconCmp   = trend.direction === 'up' ? TrendingUp
                    : trend.direction === 'down' ? TrendingDown
                    : Minus;
    const gradientId = `score-trend-grad-${tone.color.replace('#', '')}`;

    return (
        <div className="flex-1 flex flex-col">
            <div className="flex items-start justify-between">
                <div>
                    <div className="text-[10px] uppercase tracking-[0.12em] text-gray-400 font-semibold">Latest score</div>
                    <div className={`text-[40px] font-extrabold mt-1 leading-none ${tone.textClass}`}>{trend.current}</div>
                    <div className="text-[11px] text-gray-400 mt-1">
                        Previous <span className="font-semibold text-gray-600">{trend.previous}</span>
                    </div>
                </div>
                <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold ${variant.pillClass}`}>
                    <IconCmp size={13} />
                    <span>{variant.formatDelta(trend.delta)}</span>
                </div>
            </div>

            <div className="flex-1 mt-4 min-h-[140px]">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={points} margin={{ top: 6, right: 10, bottom: 0, left: -28 }}>
                        <defs>
                            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%"   stopColor={tone.color} stopOpacity={0.32} />
                                <stop offset="100%" stopColor={tone.color} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
                        <XAxis
                            dataKey="label"
                            stroke={CHART.muted}
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                            interval="preserveStartEnd"
                        />
                        <YAxis
                            stroke={CHART.muted}
                            fontSize={10}
                            tickLine={false}
                            axisLine={false}
                            domain={[0, 100]}
                            ticks={[0, 50, 100]}
                        />
                        <ReTooltip
                            contentStyle={{
                                fontSize: 11,
                                borderRadius: 8,
                                border: `1px solid ${BORDER.subtle}`,
                                padding: '6px 10px',
                            }}
                            labelStyle={{ color: TEXT.primary, fontWeight: 600 }}
                            formatter={(v) => [`${v} / 100`, 'Risk']}
                        />
                        <Area
                            type="monotone"
                            dataKey="risk"
                            stroke={tone.color}
                            strokeWidth={2}
                            fill={`url(#${gradientId})`}
                            dot={{ r: 3, fill: tone.color, strokeWidth: 0 }}
                            activeDot={{ r: 5, fill: tone.color }}
                            isAnimationActive
                            animationDuration={600}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className="text-gray-500 font-medium">{variant.label}</span>
                <span className="text-gray-400">{points.length} data points</span>
            </div>
        </div>
    );
};

export default ModuleScoreTrendCard;

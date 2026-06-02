import { useMemo } from 'react';
import { LineChart, Line, ResponsiveContainer } from 'recharts';

/**
 * Reusable mini trend panel for module scoring cards.
 * Renders a spark-line chart + previous/current/delta summary.
 *
 * Props:
 *   - historyRecords: array of backend history records
 *   - unit:           string suffix for numeric scores (e.g. '%')
 *
 * Strictly backend-driven — no posture = 100 − risk or trend calculations.
 */
const ModuleTrendPanel = ({ historyRecords = [], unit = '' }) => {
    const trendData = useMemo(() => {
        if (!Array.isArray(historyRecords) || historyRecords.length === 0) return [];
        const sorted = [...historyRecords].sort(
            (a, b) => new Date(a.created_at || a.scored_at || 0) - new Date(b.created_at || b.scored_at || 0)
        );
        return sorted.map((r, i) => {
            const risk = r.module_score?.risk ?? r.risk_score ?? r.overall?.risk_score ?? 0;
            return { idx: i + 1, score: Math.round(risk) };
        });
    }, [historyRecords]);

    // Use backend-provided trend object first; derive from 2+ history records as fallback.
    const trend = useMemo(() => {
        const last = historyRecords?.[historyRecords.length - 1];
        const t = last?.trend || last?.risk_movement;
        if (t && (t.direction != null || t.delta != null)) {
            const previousScore = t.previous_score ?? t.previousScore ?? 0;
            const latestScore   = t.latest_score   ?? t.latestScore   ?? 0;
            const delta         = t.delta ?? 0;
            const isImproving   = delta < 0;
            const isDeclining   = delta > 0;
            const label = t.label || (isImproving ? 'Improving' : isDeclining ? 'Declining' : 'Stable');
            return { previousScore, latestScore, delta, isImproving, isDeclining, label };
        }
        // Derive from 2+ sorted history records when no backend trend object
        if (trendData.length >= 2) {
            const latestScore   = trendData[trendData.length - 1].score;
            const previousScore = trendData[trendData.length - 2].score;
            const delta         = latestScore - previousScore;
            const isImproving   = delta < 0;
            const isDeclining   = delta > 0;
            return {
                previousScore,
                latestScore,
                delta,
                isImproving,
                isDeclining,
                label: isImproving ? 'Improving' : isDeclining ? 'Declining' : 'Stable',
            };
        }
        return null;
    }, [historyRecords, trendData]);

    const arrow = trend?.isImproving ? '↓' : trend?.isDeclining ? '↑' : '→';

    return (
        <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="flex gap-3 items-center">
                {/* Chart area */}
                <div className="flex-1">
                    {trendData.length > 1 ? (
                        <ResponsiveContainer width="100%" height={50}>
                            <LineChart data={trendData} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                                <Line
                                    type="monotone"
                                    dataKey="score"
                                    stroke="#6060A6"
                                    strokeWidth={2}
                                    dot={{ r: 3, fill: '#6060A6' }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : trendData.length === 1 ? (
                        <div className="h-[50px] flex items-center justify-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-primary" />
                            <span className="text-[10px] text-gray-500">Baseline established</span>
                        </div>
                    ) : (
                        <div className="h-[50px] flex items-center justify-center text-[10px] text-gray-400">
                            No history yet
                        </div>
                    )}
                </div>

                {/* Delta / summary area */}
                <div className="w-24 text-right flex-shrink-0">
                    {trend ? (
                        <>
                            <div className="text-[10px] text-gray-400">
                                Prev: {Math.round(trend.previousScore)}{unit}
                            </div>
                            <div className="text-[10px] text-gray-400">
                                Now: {Math.round(trend.latestScore)}{unit}
                            </div>
                            <div
                                className={`text-[11px] font-bold mt-0.5 ${
                                    trend.isImproving
                                        ? 'text-success'
                                        : trend.isDeclining
                                            ? 'text-critical'
                                            : 'text-medium'
                                }`}
                            >
                                {arrow} {Math.abs(trend.delta)} pts
                            </div>
                            <div className="text-[9px] text-gray-500 mt-0.5">{trend.label}</div>
                        </>
                    ) : trendData.length === 1 ? (
                        <>
                            <div className="text-[10px] text-gray-400">Score</div>
                            <div className="text-[13px] font-bold text-gray-700">{trendData[0].score}{unit}</div>
                            <div className="text-[9px] text-gray-400 mt-0.5">Baseline</div>
                        </>
                    ) : (
                        <div className="text-[10px] text-gray-400">No data yet</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ModuleTrendPanel;

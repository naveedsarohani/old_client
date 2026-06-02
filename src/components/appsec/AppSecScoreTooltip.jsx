import Tooltip from "../common/ToolTip";

// Dimension bar colors — based on fraction of the dimension's max consumed
const ratioOf = (pts, max) => (max > 0 ? pts / max : 0);

const ptsTextClass = (pts, max) => {
    const r = ratioOf(pts, max);
    return r >= 0.7 ? 'text-critical' : r >= 0.4 ? 'text-medium' : 'text-success';
};

const ptsBgClass = (pts, max) => {
    const r = ratioOf(pts, max);
    return r >= 0.7 ? 'bg-critical' : r >= 0.4 ? 'bg-medium' : 'bg-success';
};

// Threshold bar — matches image: Safe | Low (<30) | Med (30-50) | High (>50)
const THRESHOLD_ZONES = [
    { label: 'Safe',       pct: 1,  cls: 'bg-success' },
    { label: 'Low (<30)',  pct: 29, cls: 'bg-low'     },
    { label: 'Med (30-50)',pct: 20, cls: 'bg-medium'  },
    { label: 'High (>50)', pct: 50, cls: 'bg-high'    },
];

// Indicator color matches the arc: same threshold boundaries
const getIndicatorClass = (score) => {
    if (score === 0)   return 'bg-success';
    if (score < 30)    return 'bg-low';
    if (score <= 50)   return 'bg-medium';
    return 'bg-high';
};

const AppSecScoreTooltip = ({ targetId, riskBreakdown = [], riskScore = 0 }) => (
    <Tooltip targetId={targetId}>
        <div className="min-w-[300px] max-w-[360px]">
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-gray-100">
                <span className="text-[12px] font-semibold text-gray-700">Risk Score Breakdown</span>
                <span className="text-[13px] font-bold text-gray-900">
                    {riskScore} <span className="text-[10px] font-normal text-gray-400">/ 100</span>
                </span>
            </div>

            {riskBreakdown.length === 0 ? (
                <p className="text-[11px] text-success font-medium py-1">No threats detected — score is 0</p>
            ) : (
                <ul className="space-y-[10px]">
                    {riskBreakdown.map((item, i) => (
                        <li key={i}>
                            <div className="flex justify-between items-start gap-2 mb-[2px]">
                                <div className="flex-1">
                                    <span className="text-[11px] text-gray-700 font-semibold leading-snug block">{item.label}</span>
                                    {item.subLabel && (
                                        <span className="text-[9px] text-gray-400 leading-snug block">{item.subLabel}</span>
                                    )}
                                </div>
                                <span className={`text-[11px] font-bold shrink-0 ${ptsTextClass(item.points, item.max)}`}>
                                    {item.points}<span className="text-[9px] font-normal text-gray-400">/{item.max}</span>
                                </span>
                            </div>
                            <div className="h-[3px] bg-gray-100 rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full ${ptsBgClass(item.points, item.max)}`}
                                    style={{ width: `${Math.min(ratioOf(item.points, item.max) * 100, 100)}%` }}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {/* ── Risk Threshold Bar ── */}
            <div className="mt-4 pt-3 border-t border-gray-100">
                <p className="text-[9px] text-gray-400 mb-2 font-medium uppercase tracking-wide">Risk Thresholds</p>

                {/* Colored zone bar */}
                <div className="relative h-[6px] rounded-full overflow-hidden flex">
                    {THRESHOLD_ZONES.map(({ label, pct, cls }) => (
                        <div key={label} className={cls} style={{ width: `${pct}%` }} />
                    ))}
                </div>

                {/* Indicator line — colored to match the arc */}
                <div className="relative h-[10px] mt-[-1px]">
                    <div
                        className={`absolute top-0 w-[2px] h-[8px] rounded-full ${getIndicatorClass(riskScore)}`}
                        style={{ left: `${Math.min(riskScore, 99)}%`, transform: 'translateX(-50%)' }}
                    />
                </div>

                {/* Zone labels */}
                <div className="flex justify-between text-[9px] text-gray-400 mt-[-2px]">
                    {THRESHOLD_ZONES.map(({ label }) => (
                        <span key={label}>{label}</span>
                    ))}
                </div>
            </div>
        </div>
    </Tooltip>
);

export default AppSecScoreTooltip;

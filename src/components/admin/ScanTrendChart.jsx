/**
 * ScanTrendChart
 *
 * Lightweight SVG bar chart for scan history over time.
 * Pure SVG + Tailwind — zero external chart library dependency.
 *
 * Props
 * ─────
 * series    {Array<{ label: string, value: number }>} — from buildScanTrendSeries()
 * isLoading {boolean}
 * height    {number}  — SVG canvas height in px (default: 100)
 */
import { CHART } from '../../configs/theme.tokens';

const ScanTrendChart = ({ series = [], isLoading = false, height = 100 }) => {
    if (isLoading) {
        return (
            <div className="space-y-2">
                <div className="flex items-end gap-1.5" style={{ height }}>
                    {[60, 40, 80, 55, 70, 35, 90, 50].map((h, i) => (
                        <div
                            key={i}
                            className="flex-1 bg-gray-100 rounded-t animate-pulse"
                            style={{ height: `${h}%` }}
                        />
                    ))}
                </div>
            </div>
        );
    }

    if (series.length === 0) {
        return <p className="text-xs text-info italic text-center py-4">No scan trend data available.</p>;
    }

    const maxVal = Math.max(...series.map((s) => s.value), 1);
    const barW   = Math.max(6, Math.floor(220 / series.length) - 4);
    const gap    = 4;
    const svgW   = series.length * (barW + gap);

    return (
        <div className="space-y-2 overflow-x-auto">
            <svg
                viewBox={`0 0 ${svgW} ${height}`}
                width="100%"
                height={height}
                preserveAspectRatio="none"
                className="block"
            >
                {series.map((s, i) => {
                    const barH  = Math.max(4, Math.round((s.value / maxVal) * (height - 16)));
                    const x     = i * (barW + gap);
                    const y     = height - barH - 2;
                    return (
                        <g key={i}>
                            <rect
                                x={x}
                                y={y}
                                width={barW}
                                height={barH}
                                rx={3}
                                fill={CHART.primary}
                                opacity="0.85"
                                className="hover:opacity-100 transition-opacity"
                            >
                                <title>{s.label}: {s.value} scan{s.value !== 1 ? 's' : ''}</title>
                            </rect>
                            {/* Value label on tall bars */}
                            {barH > 18 && (
                                <text
                                    x={x + barW / 2}
                                    y={y + 11}
                                    textAnchor="middle"
                                    fill="white"
                                    fontSize={8}
                                    fontWeight="700"
                                >
                                    {s.value}
                                </text>
                            )}
                        </g>
                    );
                })}
            </svg>

            {/* X-axis labels */}
            <div className="flex gap-1" style={{ gap }}>
                {series.map((s, i) => (
                    <span
                        key={i}
                        className="text-[9px] text-info text-center truncate flex-1"
                        style={{ minWidth: barW }}
                    >
                        {s.label}
                    </span>
                ))}
            </div>
        </div>
    );
};

export default ScanTrendChart;

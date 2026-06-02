/**
 * SeverityHeatmap
 *
 * Colour-coded grid — one row per company, four columns (Critical/High/Medium/Low).
 * Cell colour intensity is based on issue count relative to the column max.
 *
 * Props
 * ─────
 * rows      {Array<{ company, critical, high, medium, low }>} — from buildHeatmapData()
 * isLoading {boolean}
 */

import { RISK, TEXT } from '../../configs/theme.tokens';

const COLS = [
    { key: 'critical', label: 'Crit', base: RISK.critical.secondary, fill: RISK.critical.DEFAULT },
    { key: 'high',     label: 'High', base: RISK.high.secondary,     fill: RISK.high.DEFAULT     },
    { key: 'medium',   label: 'Med',  base: RISK.medium.secondary,   fill: RISK.medium.DEFAULT   },
    { key: 'low',      label: 'Low',  base: RISK.healthy.secondary,  fill: RISK.healthy.DEFAULT  },
];

const cellColor = (value, max, fill, base) => {
    if (value === 0 || max === 0) return base;
    const intensity = Math.min(1, value / max);
    // Interpolate from base (0) → fill (max)
    return intensity > 0.6 ? fill : intensity > 0.3 ? fill + 'bb' : fill + '66';
};

const SeverityHeatmap = ({ rows = [], isLoading = false }) => {
    if (isLoading) {
        return (
            <div className="space-y-1.5">
                {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex gap-1.5 items-center">
                        <div className="h-3 w-24 bg-gray-100 rounded animate-pulse" />
                        {[...Array(4)].map((__, j) => (
                            <div key={j} className="h-7 w-12 bg-gray-100 rounded animate-pulse" />
                        ))}
                    </div>
                ))}
            </div>
        );
    }

    if (rows.length === 0) {
        return <p className="text-xs text-info italic text-center py-4">No company data available for heatmap.</p>;
    }

    const colMaxes = COLS.reduce((acc, col) => {
        acc[col.key] = Math.max(...rows.map((r) => r[col.key] ?? 0), 1);
        return acc;
    }, {});

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
                <thead>
                    <tr>
                        <th className="text-left text-info font-semibold pb-2 pr-3 min-w-[100px]">Company</th>
                        {COLS.map((col) => (
                            <th key={col.key} className="text-center font-semibold pb-2 px-1 w-14">
                                <span className="text-info">{col.label}</span>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={i} className="group">
                            <td className="pr-3 py-1 truncate max-w-[120px] font-medium text-gray-700 group-hover:text-guardian-navy transition-colors">
                                {row.company}
                            </td>
                            {COLS.map((col) => {
                                const val = row[col.key] ?? 0;
                                const bg  = cellColor(val, colMaxes[col.key], col.fill, col.base);
                                return (
                                    <td key={col.key} className="px-1 py-1">
                                        <div
                                            className="flex items-center justify-center w-full h-7 rounded font-bold text-[11px] transition-transform group-hover:scale-105"
                                            style={{ backgroundColor: bg, color: val > 0 ? TEXT.onAccent : TEXT.muted }}
                                            title={`${row.company} — ${col.label}: ${val}`}
                                        >
                                            {val}
                                        </div>
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default SeverityHeatmap;

/**
 * SeverityBar
 *
 * Horizontal stacked bar chart for global issue severity distribution.
 * Pure CSS + Tailwind — zero external chart dependency.
 *
 * Props
 * ─────
 * segments  {Array<{ label, count, colorClass, pct }>} — from buildSeverityDistribution()
 * isLoading {boolean}
 */
const SeverityBar = ({ segments = [], isLoading = false }) => {
    const total = segments.reduce((s, seg) => s + seg.count, 0);

    if (isLoading) {
        return (
            <div className="space-y-3">
                <div className="h-5 bg-gray-100 rounded-full animate-pulse" />
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="flex justify-between items-center">
                        <div className="h-3 w-16 bg-gray-100 rounded animate-pulse" />
                        <div className="h-3 w-8  bg-gray-100 rounded animate-pulse" />
                    </div>
                ))}
            </div>
        );
    }

    if (total === 0) {
        return <p className="text-xs text-info italic text-center py-4">No issues detected across the platform.</p>;
    }

    return (
        <div className="space-y-3">
            {/* Stacked bar */}
            <div className="flex h-5 rounded-full overflow-hidden gap-0.5">
                {segments.filter((s) => s.pct > 0).map((seg) => (
                    <div
                        key={seg.label}
                        className={`${seg.colorClass} transition-all duration-500`}
                        style={{ width: `${seg.pct}%` }}
                        title={`${seg.label}: ${seg.count} (${seg.pct}%)`}
                    />
                ))}
            </div>

            {/* Legend */}
            <div className="flex flex-col gap-1.5">
                {segments.map((seg) => (
                    <div key={seg.label} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.colorClass}`} />
                            <span className="text-gray-700 font-medium">{seg.label}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className="text-info">{seg.pct}%</span>
                            <span className="font-bold text-guardian-navy w-8 text-right">{seg.count}</span>
                        </div>
                    </div>
                ))}
                <div className="border-t border-gray-100 mt-1 pt-1 flex justify-between text-xs">
                    <span className="text-info font-medium">Total issues</span>
                    <span className="font-bold text-guardian-navy">{total}</span>
                </div>
            </div>
        </div>
    );
};

export default SeverityBar;

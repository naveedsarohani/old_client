// Horizontal SVG bar chart of velocity_score per provider.
// Pure SVG — no chart library dependency. Top 10 providers by score.
import { RISK, BRAND, CHART } from '../../configs/theme.tokens';

const ProviderVelocityChart = ({ data = [] }) => {
    const sorted = [...data]
        .filter((d) => d.velocity_score !== null && d.velocity_score !== undefined)
        .sort((a, b) => Number(b.velocity_score) - Number(a.velocity_score))
        .slice(0, 10);

    if (sorted.length === 0) {
        return (
            <div className="text-[12px] text-info border border-dashed border-gray-300 rounded p-6 text-center">
                No velocity data yet — at least 3 terminal submissions per provider needed.
            </div>
        );
    }

    const rowH = 26;
    const barX = 130;
    const barWidth = 240;

    // Pure-SVG fills can't read Tailwind classes, so they pull straight
    // from the same theme tokens that drive the rest of the platform.
    const axisLabelFill = '#334155';

    return (
        <svg width="100%" height={sorted.length * rowH + 20} className="block">
            {sorted.map((d, i) => {
                const score = Number(d.velocity_score ?? 0);
                const w = Math.max(0, (score / 100) * barWidth);
                const tone =
                    score >= 75 ? RISK.healthy.DEFAULT  :
                    score >= 50 ? BRAND.primary         :
                    score >= 25 ? RISK.medium.DEFAULT   :
                                  RISK.critical.DEFAULT;
                return (
                    <g key={d.provider_id} transform={`translate(0, ${i * rowH + 10})`}>
                        <text x={0} y={14} fontSize={11} fill={axisLabelFill} fontFamily="monospace">
                            {d.provider_id}
                        </text>
                        <rect x={barX} y={4} width={barWidth} height={14} fill={CHART.grid} rx={2} />
                        <rect x={barX} y={4} width={w} height={14} fill={tone} rx={2} />
                        <text x={barX + w + 6} y={14} fontSize={11} fill={axisLabelFill}>
                            {score.toFixed(1)}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
};

export default ProviderVelocityChart;

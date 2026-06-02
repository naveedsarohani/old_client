import { Fragment } from "react";
import resolveConfig from 'tailwindcss/resolveConfig';
import tailwindConfig from '../../../tailwind.config.js';

const fullConfig = resolveConfig(tailwindConfig);

const ScoreBar = ({ label, score, position, displayValue, riskLevel }) => {

    const getRiskColor = (level) => {
        const colors = fullConfig.theme.colors;
        const map = {
            'Safe':     colors.success.DEFAULT,
            'Low':      colors.low.DEFAULT,
            'Medium':   colors.medium.DEFAULT,
            'Moderate': colors.medium.DEFAULT,
            'Elevated': colors.high.DEFAULT,
            'High':     colors.high.DEFAULT,
            'Critical': colors.critical.DEFAULT,
        };
        return map[level] || colors.primary.DEFAULT;
    };

    const arcColor = getRiskColor(riskLevel);
    const safeScore = Number.isFinite(Number(score)) ? Math.round(Number(score)) : 0;
    const safeDisplay = displayValue !== undefined
        ? (Number.isFinite(Number(displayValue)) ? Math.round(Number(displayValue)) : displayValue)
        : safeScore;

    return (
        <Fragment>
            <svg viewBox="0 0 120 68" className="gauge-svg">
                <path d="M10,63 A50,50 0 0,1 110,63" fill="none" stroke="#e5e7eb" strokeWidth="10" strokeLinecap="round" />
                {/* SVG stroke mein dynamic color */}
                <path
                    d="M10,63 A50,50 0 0,1 110,63"
                    fill="none"
                    stroke={arcColor}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${(safeScore / 100) * 157} 157`}
                    className="transition-all duration-500 ease-out"
                />
            </svg>

            <div className="gauge-label" style={{ ...position }}>
                <span className="gauge-pct" style={{ color: arcColor }}>
                    {safeDisplay}
                </span>
                <span className="gauge-text">{label}</span>
            </div>
        </Fragment>
    )
}

export default ScoreBar;
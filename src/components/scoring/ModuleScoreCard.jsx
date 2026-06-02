import { AreaChart, Area, ResponsiveContainer } from 'recharts';
import { Info, TrendingUp, TrendingDown, Minus, Sparkles, Calendar } from 'lucide-react';
import LoadingState from '../common/LoadingState';
import {
    getRiskTone,
    normalizeHistory,
    computeTrend,
    getTrendVariant,
} from '../../utils/scoreHistory';
import { CHART } from '../../configs/theme.tokens';

// ─────────────────────────────────────────────────────────────────────────────
// Compact single-card score widget — INTERNAL LEFT-RIGHT layout.
//
// One outer card. Header sits full-width on top. Below the header, the card
// body splits horizontally:
//
//   LEFT  → compact radial gauge + score number + tier pill
//   RIGHT → trend strip (sparkline + delta pill + before/after labels)
//
// This keeps the card SHORT (vertically compact) while still showing both
// the current score and historical movement at a glance. On very narrow
// viewports (sm and below) the two columns stack — but on tablet+ they
// always sit side-by-side.
// ─────────────────────────────────────────────────────────────────────────────

const GAUGE_SIZE  = 120;
const STROKE      = 10;
const PADDING     = 4;
const RADIUS      = (GAUGE_SIZE - STROKE) / 2 - PADDING;
const CENTER      = GAUGE_SIZE / 2;
const START_ANGLE = 225;  // bottom-left
const SWEEP       = 270;

const polar = (angleDeg, r = RADIUS) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: CENTER + r * Math.cos(rad), y: CENTER + r * Math.sin(rad) };
};

const arcPath = (fromAngle, toAngle) => {
    const sweep    = Math.abs(toAngle - fromAngle);
    const largeArc = sweep > 180 ? 1 : 0;
    const start    = polar(fromAngle);
    const end      = polar(toAngle);
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
};

const ModuleScoreCard = ({
    id,
    title    = 'Risk Score',
    subtitle,
    infoText,
    isLoading,
    score,
    tier,
    hasScore = true,
    historyRecords,
    unavailableMessage = 'Score unavailable — scan in progress',
    onClick,
    style,
    onMouseMove,
    onMouseLeave,
    className = '',
}) => {
    const safeScore   = Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : 0;
    const tone        = getRiskTone(safeScore);
    const displayTier = tier || tone.tier;

    const points      = hasScore ? normalizeHistory(historyRecords) : [];
    const trend       = computeTrend(points);

    const trackPath   = arcPath(START_ANGLE, START_ANGLE + SWEEP);
    const showFill    = hasScore && safeScore > 0;
    const fillSweep   = showFill ? Math.max(0.5, SWEEP * (safeScore / 100)) : 0;
    const fillPath    = showFill ? arcPath(START_ANGLE, START_ANGLE + fillSweep) : null;

    return (
        <div
            id={id}
            className={`bg-white rounded-xl border border-gray-100 shadow-sm p-4 h-full flex flex-col ${onClick ? 'cursor-pointer' : ''} ${className}`}
            style={style}
            onClick={onClick}
            onMouseMove={onMouseMove}
            onMouseLeave={onMouseLeave}
            role={onClick ? 'button' : undefined}
        >
            {/* ── Header (full width on top) ──────────────────────────── */}
            <header className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-gray-700 truncate">{title}</div>
                    {subtitle && (
                        <div className="text-[11px] text-gray-400 mt-0.5 truncate">{subtitle}</div>
                    )}
                </div>
                {infoText && (
                    <span title={infoText} className="text-gray-300 hover:text-gray-500 cursor-help shrink-0 mt-0.5">
                        <Info size={14} />
                    </span>
                )}
            </header>

            {isLoading ? (
                <div className="flex-1 flex justify-center items-center py-4">
                    <LoadingState minHeight="120px" size="h-8 w-8" />
                </div>
            ) : !hasScore ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2">
                        <Info className="w-4 h-4 text-gray-400" />
                    </div>
                    <div className="text-[11px] text-gray-400">{unavailableMessage}</div>
                </div>
            ) : (
                // ── Horizontal split: LEFT gauge+tier, RIGHT trend strip ──
                <div className="flex-1 flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch">
                    {/* ── LEFT: gauge + tier badge ────────────────────── */}
                    <div className="flex flex-col items-center justify-center shrink-0 sm:w-[120px]">
                        <div
                            className="relative"
                            style={{ width: GAUGE_SIZE, height: Math.round(GAUGE_SIZE * 0.85) }}
                        >
                            <svg
                                viewBox={`0 0 ${GAUGE_SIZE} ${GAUGE_SIZE}`}
                                width={GAUGE_SIZE}
                                height={GAUGE_SIZE}
                                style={{ display: 'block' }}
                                aria-label={`Risk score ${Math.round(safeScore)} out of 100`}
                                role="img"
                            >
                                <path
                                    d={trackPath}
                                    stroke={CHART.grid}
                                    strokeWidth={STROKE}
                                    fill="none"
                                    strokeLinecap="round"
                                />
                                {fillPath && (
                                    <path
                                        d={fillPath}
                                        stroke={tone.color}
                                        strokeWidth={STROKE}
                                        fill="none"
                                        strokeLinecap="round"
                                    />
                                )}
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <div className={`text-[26px] leading-none font-extrabold ${tone.textClass}`}>
                                    {Math.round(safeScore)}
                                </div>
                                <div className="text-[8px] uppercase tracking-[0.12em] text-gray-400 mt-1">
                                    / 100
                                </div>
                            </div>
                        </div>

                        <div className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-[0.08em] ${tone.badgeClass}`}>
                            <span className={`w-1 h-1 rounded-full ${tone.barClass}`} />
                            <span>{displayTier}</span>
                        </div>
                    </div>

                    {/* ── RIGHT: trend strip ─────────────────────────── */}
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <TrendStrip points={points} trend={trend} tone={tone} />
                    </div>
                </div>
            )}
        </div>
    );
};

// ─────────────────────────────────────────────────────────────────────────────
// TrendStrip — three render branches based on available history:
//   • 0 points  → empty-state hint (Calendar icon + label)
//   • 1 point   → "Initial assessment · date" badge
//   • 2+ points → delta pill + sparkline + before/after dates
// ─────────────────────────────────────────────────────────────────────────────
const TrendStrip = ({ points, trend, tone }) => {
    if (points.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center text-center py-2 px-1">
                <Calendar className="w-4 h-4 text-gray-300 mb-1" />
                <div className="text-[10px] text-gray-500 font-medium">No history yet</div>
                <div className="text-[9px] text-gray-400 mt-0.5 leading-tight">
                    Re-scan to track score over time.
                </div>
            </div>
        );
    }

    if (points.length === 1) {
        return (
            <div className="flex flex-col justify-center h-full gap-1.5">
                <div className="text-[9px] uppercase tracking-[0.1em] text-gray-400 font-semibold">
                    Score history
                </div>
                <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-info-secondary text-info text-[10px] font-semibold self-start">
                    <Sparkles size={11} />
                    <span>Initial assessment</span>
                </div>
                <div className="text-[10px] text-gray-400">
                    Recorded {points[0].label}
                </div>
                <div className="text-[9px] text-gray-400 leading-tight">
                    Re-scan to compare progress.
                </div>
            </div>
        );
    }

    const variant = getTrendVariant(trend.direction);
    const Icon    = trend.direction === 'up' ? TrendingUp
                  : trend.direction === 'down' ? TrendingDown
                  : Minus;
    const gradId  = `score-spark-${tone.color.replace('#', '')}`;

    return (
        <div className="flex flex-col h-full">
            <div className="flex items-center justify-between gap-2 mb-1">
                <div className="text-[9px] uppercase tracking-[0.1em] text-gray-500 font-semibold">
                    Score history
                </div>
                <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-semibold ${variant.pillClass}`}>
                    <Icon size={9} />
                    <span>{variant.formatDelta(trend.delta)}</span>
                </div>
            </div>

            <div className="flex-1 min-h-[42px]">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={points} margin={{ top: 4, right: 2, bottom: 0, left: 2 }}>
                        <defs>
                            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%"   stopColor={tone.color} stopOpacity={0.4} />
                                <stop offset="100%" stopColor={tone.color} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <Area
                            type="monotone"
                            dataKey="risk"
                            stroke={tone.color}
                            strokeWidth={1.5}
                            fill={`url(#${gradId})`}
                            dot={false}
                            isAnimationActive={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            <div className="flex items-center justify-between text-[8px] text-gray-400 mt-0.5 leading-tight">
                <span className="truncate">{points[0].label}</span>
                <span className="font-medium text-gray-500 truncate mx-1">{variant.label}</span>
                <span className="truncate">{points[points.length - 1].label}</span>
            </div>
        </div>
    );
};

export default ModuleScoreCard;

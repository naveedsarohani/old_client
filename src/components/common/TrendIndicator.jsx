import { Activity, TrendingDown, TrendingUp } from 'lucide-react';

const getTrendData = (source = {}) => {
    if (source == null) return null;
    const movement = source.risk_movement || source.movement || source.trend || {};
    const direction = typeof movement === 'string'
        ? movement
        : movement.direction || movement.status || source.trend_status || source.trendDirection || source.direction;
    const delta = source.trend_delta ?? source.trendDelta ?? source.delta ?? source.change ?? movement.delta ?? movement.change;
    const label = source.trend_label || movement.label || direction;

    if (!direction && delta == null) return null;

    const normalized = String(direction || '').toLowerCase();
    const isImproving = ['improving', 'improved', 'up', 'positive', 'better'].includes(normalized);
    const isDeclining = ['declining', 'degrading', 'degraded', 'down', 'negative', 'worse', 'worsening'].includes(normalized);

    return {
        label: label || 'Stable',
        delta,
        isImproving,
        isDeclining,
    };
};

function TrendIndicator({ source, className = '' }) {
    const trend = getTrendData(source);
    if (!trend) return null;

    const tone = trend.isImproving
        ? 'text-success bg-success-secondary border-success/10'
        : trend.isDeclining
            ? 'text-critical bg-critical-secondary border-critical/10'
            : 'text-medium bg-medium-secondary border-medium/10';
    const Icon = trend.isImproving ? TrendingUp : trend.isDeclining ? TrendingDown : Activity;
    const arrow = trend.isImproving ? '↑' : trend.isDeclining ? '↓' : '→';
    const deltaText = trend.delta != null ? `${Number(trend.delta) > 0 ? '+' : ''}${trend.delta}` : null;

    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tone} ${className}`}>
            <Icon size={11} />
            <span>{arrow}</span>
            {deltaText && <span>{deltaText}</span>}
        </span>
    );
}

export default TrendIndicator;

// ─────────────────────────────────────────────────────────────────────────────
// Shared scoring helpers — risk-tone mapping, history normalization, trend.
//
// Used by the integrated ModuleScoreCard component (single card with the
// trend strip rendered inline). Backend-driven only — no synthesized scores
// or fabricated
// history. When history is empty / single, callers must render an "initial
// assessment" empty state rather than mock data.
// ─────────────────────────────────────────────────────────────────────────────

// Risk score thresholds (0 = healthiest, 100 = most critical).
// Each tier carries:
//   - tier:       human-readable label
//   - color:      hex token (used for inline SVG fill/stroke; Tailwind cannot
//                 see dynamic class names at build time, so we use raw colors
//                 for chart strokes/gradients and pair them with the static
//                 token classes below for HTML elements).
//   - badgeClass: Tailwind classes for tier pill (matches Badge tokens)
//   - textClass:  Tailwind text color for the score number
//   - barClass:   Tailwind bg color for fills/bars
export const RISK_THRESHOLDS = [
    { max: 25,  tier: 'Healthy',  color: '#16a34a', badgeClass: 'bg-success-secondary text-success border border-success/20',  textClass: 'text-success',  barClass: 'bg-success'  },
    { max: 50,  tier: 'Moderate', color: '#ca8a04', badgeClass: 'bg-medium-secondary text-medium border border-medium/20',    textClass: 'text-medium',   barClass: 'bg-medium'   },
    { max: 75,  tier: 'High',     color: '#c13737', badgeClass: 'bg-high-secondary text-high border border-high/20',          textClass: 'text-high',     barClass: 'bg-high'     },
    { max: 100, tier: 'Critical', color: '#b91c1c', badgeClass: 'bg-critical-secondary text-critical border border-critical/20', textClass: 'text-critical', barClass: 'bg-critical' },
];

/**
 * Map a 0-100 risk score to its tier tone bundle.
 * Defaults to the Critical tone for out-of-range or non-numeric input
 * (fail safe — we'd rather over-warn than miss a true critical).
 */
export const getRiskTone = (score) => {
    const n = Number(score);
    if (!Number.isFinite(n)) return RISK_THRESHOLDS[0];
    return RISK_THRESHOLDS.find((t) => n <= t.max) ?? RISK_THRESHOLDS[RISK_THRESHOLDS.length - 1];
};

/**
 * Normalize a heterogeneous history array into clean chart points.
 *
 * The backend has emitted multiple shapes over time, so we defensively
 * try several keys: `module_score.risk`, `module_score.risk_score`,
 * `risk_score`, `overall.risk_score`, `risk`.
 *
 * Records without a usable risk value or timestamp are filtered out.
 * Output is sorted oldest → newest so the chart x-axis flows left-to-right.
 *
 * @returns {Array<{ date: Date, ts: number, label: string, risk: number, raw: object }>}
 */
export const normalizeHistory = (records = []) => {
    if (!Array.isArray(records)) return [];

    return records
        .map((r) => {
            const ts  = r?.created_at || r?.scored_at || r?.generated_at;
            const date = ts ? new Date(ts) : null;
            const riskCandidate =
                r?.module_score?.risk
                ?? r?.module_score?.risk_score
                ?? r?.risk_score
                ?? r?.overall?.risk_score
                ?? r?.risk;
            const risk = Number(riskCandidate);
            return {
                date,
                ts: date && !Number.isNaN(date.getTime()) ? date.getTime() : 0,
                label: date && !Number.isNaN(date.getTime())
                    ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
                    : '—',
                risk: Number.isFinite(risk) ? Math.round(risk) : null,
                raw:  r,
            };
        })
        .filter((p) => p.risk !== null && p.ts > 0)
        .sort((a, b) => a.ts - b.ts);
};

/**
 * Compute the delta between the most recent two normalized points.
 *
 *   direction: 'initial' (only one record), 'up' (worse), 'down' (better), 'stable'
 *   delta:     latest − previous (so positive = worse since risk goes up)
 *
 * Returns null if there are zero points.
 */
export const computeTrend = (normalized = []) => {
    if (!normalized.length) return null;
    const current  = normalized[normalized.length - 1].risk;
    if (normalized.length === 1) {
        return { direction: 'initial', delta: 0, current, previous: null };
    }
    const previous = normalized[normalized.length - 2].risk;
    const delta    = current - previous;
    const direction =
        delta >= 1  ? 'up'
        : delta <= -1 ? 'down'
        :               'stable';
    return { direction, delta, current, previous };
};

/**
 * Tone bundle for trend direction (independent from risk tier tone).
 *   up    → risk got worse  → critical tone
 *   down  → risk improved   → success tone
 *   stable→ unchanged        → info tone
 *   initial→ first data point → info tone (neutral)
 */
export const TREND_VARIANTS = {
    initial: { pillClass: 'bg-info-secondary text-info',         label: 'Initial assessment',   formatDelta: () => 'new' },
    stable:  { pillClass: 'bg-info-secondary text-info',         label: 'Risk stable',          formatDelta: () => '0 pts' },
    up:      { pillClass: 'bg-critical-secondary text-critical', label: 'Risk worsened',        formatDelta: (d) => `+${Math.abs(d)} pts` },
    down:    { pillClass: 'bg-success-secondary text-success',   label: 'Risk improved',        formatDelta: (d) => `−${Math.abs(d)} pts` },
};

export const getTrendVariant = (direction) =>
    TREND_VARIANTS[direction] || TREND_VARIANTS.stable;

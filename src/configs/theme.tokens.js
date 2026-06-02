/**
 * theme.tokens.js — single source of truth for the brand / risk / surface
 * palette used across the product.
 *
 * Two consumers read from this file:
 *
 *   1. `tailwind.config.js`         → builds utility classes (bg-risk-low, etc.)
 *   2. JS that writes inline styles or Recharts fills (`getTierColor`,
 *      `SEV_COLOR`, etc.) → reads the same hex constants directly.
 *
 * To tune the palette platform-wide, change the values here once. Adding a
 * new token requires updating BOTH the export below AND the corresponding
 * key in `tailwind.config.js` so the utility class becomes available.
 *
 * Design choices for the current palette:
 *   - Risk colors are calibrated for executive dashboards: slightly
 *     desaturated, no neon. Boss preference: the existing `low` lime
 *     green (#84CC16) is the anchor — other tiers reference its tone.
 *   - Surfaces use a five-level system (base/sunken/muted/elevated/raised)
 *     so cards can layer without depending on shadow alone.
 *   - Chart colors are a 6-stop categorical palette aligned with the
 *     six security modules so module-attributed series remain visually
 *     stable across pages.
 */

// ── Brand ────────────────────────────────────────────────────────────────────
export const BRAND = {
    navy:             '#1a1f4e', // primary brand — headers, sidebar, deep accents
    primary:          '#6060A6', // main interactive accent
    primarySecondary: 'rgba(96, 96, 166, 0.1)',
};

// ── Risk tiers (lower = safer) ───────────────────────────────────────────────
// Both `DEFAULT` (badge fill / strong text) and `secondary` (soft pill bg).
//
// LOW and HEALTHY share the SAME forest green. The earlier two-tone system
// (lime for "low", forest for "healthy") created a visible split between
// scoring cards (which collapsed LOW → HEALTHY and rendered forest) and the
// Badge / InsightBanner / Reports components (which kept the lime). The
// platform now treats both tiers as a single "all good" green so every
// surface — badges, banners, charts, scoring cards, reports — reads the
// same regardless of whether the backend tier label is `LOW` or `HEALTHY`.
//
// If a future requirement needs a visually distinct LOW band, restore
// `low.DEFAULT` to `#84CC16` (lime) here — all consumers will pick it up
// automatically because they import from this map.
export const RISK = {
    healthy:  { DEFAULT: '#16a34a', secondary: '#dcfce7' }, // all good
    low:      { DEFAULT: '#16a34a', secondary: '#dcfce7' }, // unified with healthy
    medium:   { DEFAULT: '#ca8a04', secondary: '#fef9c3' }, // amber
    high:     { DEFAULT: '#c13737', secondary: '#fee2e2' }, // muted red
    critical: { DEFAULT: '#b91c1c', secondary: '#fee2e2' }, // deep red
    neutral:  { DEFAULT: '#6b7280', secondary: '#f3f4f6' }, // unknown / N/A
};

// ── Surface layers ───────────────────────────────────────────────────────────
// Used by cards, panels, tooltips, modals.
export const SURFACE = {
    base:     '#ffffff',
    sunken:   '#f3f4f6',
    muted:    '#f8fafc',
    elevated: '#ffffff',
    raised:   '#ffffff',
    overlay:  'rgba(15, 23, 42, 0.5)',
};

// ── Border tones ─────────────────────────────────────────────────────────────
export const BORDER = {
    subtle:  '#e5e7eb',
    default: '#d1d5db',
    strong:  '#9ca3af',
    focus:   '#6060A6',
};

// ── Text tones ───────────────────────────────────────────────────────────────
export const TEXT = {
    strong:    '#111827',
    primary:   '#1f2937',
    secondary: '#4b5563',
    tertiary:  '#6b7280',
    muted:     '#9ca3af',
    disabled:  '#d1d5db',
    onAccent:  '#ffffff',
};

// ── Chart palette ────────────────────────────────────────────────────────────
// Categorical, module-aligned. Use these for Recharts fills/strokes instead
// of hardcoding hex values inline so module colour-coding stays consistent
// across the platform.
export const CHART = {
    primary:   '#6060A6', // platform primary — fallback for unknown series
    secondary: '#8B5CF6', // Brand Protection
    tertiary:  '#2563EB', // Domain Security
    accent:    '#0891B2', // Application Security
    success:   '#059669', // Network Security (positive-leaning tone)
    warning:   '#D97706', // Compliance
    indigo:    '#4F46E5', // Cloud Security
    muted:     '#94A3B8', // axes / gridlines reference
    grid:      '#F1F5F9',
};

// ── Module ↔ chart colour map ────────────────────────────────────────────────
// Components that draw module-attributed series can read from here so the
// mapping stays consistent if marketing rebrands a module's identity colour.
export const MODULE_COLOR = {
    brand_protection:     CHART.secondary,
    domain_security:      CHART.tertiary,
    application_security: CHART.accent,
    network_security:     CHART.success,
    compliance:           CHART.warning,
    cloud_security:       CHART.indigo,
};

// ── Tier → color helper (re-used by getTierColor + SEV_COLOR) ────────────────
// Keep this in sync with `getTierBadgeAndLabel` in src/utils/scoring.js.
export const tierColor = (tier) => {
    const t = (tier || '').toUpperCase();
    if (t === 'HEALTHY' || t === 'SAFE') return RISK.healthy.DEFAULT;
    if (t === 'LOW')                     return RISK.low.DEFAULT;
    if (t === 'MODERATE' || t === 'MEDIUM') return RISK.medium.DEFAULT;
    if (t === 'HIGH')                    return RISK.high.DEFAULT;
    if (t === 'CRITICAL')                return RISK.critical.DEFAULT;
    return RISK.neutral.DEFAULT;
};

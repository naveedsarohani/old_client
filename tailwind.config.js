/**
 * Tailwind configuration.
 *
 * All palette values come from `src/configs/theme.tokens.js` so any tone
 * tweak happens in one place — Tailwind utility classes here and runtime
 * JS (Recharts fills, inline styles, `getTierColor`, `SEV_COLOR`) all
 * resolve to the same hex.
 *
 * Legacy class names (critical / high / medium / low / info / success)
 * are preserved verbatim so the existing component library does not break
 * during the colour-token rollout. New code should prefer the semantic
 * names: `risk-*`, `surface-*`, `border-*`, `text-*`, `chart-*`.
 */
/** @type {import('tailwindcss').Config} */
import { BRAND, RISK, SURFACE, BORDER, TEXT, CHART } from './src/configs/theme.tokens.js';

export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // ── Brand ─────────────────────────────────────────────────────
        'guardian-navy': BRAND.navy,
        primary: {
          DEFAULT:   BRAND.primary,
          secondary: BRAND.primarySecondary,
        },

        // ── Legacy severity tokens (kept for existing components) ─────
        // These are intentionally identical to the corresponding `risk-*`
        // tokens below — DO NOT diverge them. Migrate consumers gradually,
        // then remove these once the codebase has converged.
        critical: { DEFAULT: RISK.critical.DEFAULT, secondary: RISK.critical.secondary },
        high:     { DEFAULT: RISK.high.DEFAULT,     secondary: RISK.high.secondary     },
        medium:   { DEFAULT: RISK.medium.DEFAULT,   secondary: RISK.medium.secondary   },
        low:      { DEFAULT: RISK.low.DEFAULT,      secondary: RISK.low.secondary      },
        info:     { DEFAULT: RISK.neutral.DEFAULT,  secondary: RISK.neutral.secondary  },
        success:  { DEFAULT: RISK.healthy.DEFAULT,  secondary: RISK.healthy.secondary  },

        // ── Semantic risk tokens (preferred for new code) ────────────
        // Lower = safer. Use `bg-risk-low`, `text-risk-high`, etc.
        risk: {
          healthy:           RISK.healthy.DEFAULT,
          'healthy-soft':    RISK.healthy.secondary,
          low:               RISK.low.DEFAULT,
          'low-soft':        RISK.low.secondary,
          medium:            RISK.medium.DEFAULT,
          'medium-soft':     RISK.medium.secondary,
          high:              RISK.high.DEFAULT,
          'high-soft':       RISK.high.secondary,
          critical:          RISK.critical.DEFAULT,
          'critical-soft':   RISK.critical.secondary,
          neutral:           RISK.neutral.DEFAULT,
          'neutral-soft':    RISK.neutral.secondary,
        },

        // ── Surface layers ───────────────────────────────────────────
        surface: {
          base:     SURFACE.base,
          sunken:   SURFACE.sunken,
          muted:    SURFACE.muted,
          elevated: SURFACE.elevated,
          raised:   SURFACE.raised,
          overlay:  SURFACE.overlay,
        },

        // ── Borders ──────────────────────────────────────────────────
        border: {
          subtle:  BORDER.subtle,
          DEFAULT: BORDER.default,
          strong:  BORDER.strong,
          focus:   BORDER.focus,
        },

        // ── Text tones (use `text-ink-*` to avoid clashing with the
        //   reserved `text-*` utility namespace). ─────────────────────
        ink: {
          strong:    TEXT.strong,
          primary:   TEXT.primary,
          secondary: TEXT.secondary,
          tertiary:  TEXT.tertiary,
          muted:     TEXT.muted,
          disabled:  TEXT.disabled,
          'on-accent': TEXT.onAccent,
        },

        // ── Chart palette (categorical, module-aligned) ──────────────
        chart: {
          primary:   CHART.primary,
          secondary: CHART.secondary,
          tertiary:  CHART.tertiary,
          accent:    CHART.accent,
          success:   CHART.success,
          warning:   CHART.warning,
          indigo:    CHART.indigo,
          muted:     CHART.muted,
          grid:      CHART.grid,
        },
      },
      boxShadow: {
        // Card elevations — kept in tokens so all surfaces share the same
        // depth language regardless of where the card lives.
        'card':       '0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 1px rgba(15, 23, 42, 0.03)',
        'card-hover': '0 4px 10px rgba(15, 23, 42, 0.06), 0 2px 4px rgba(15, 23, 42, 0.04)',
        'pop':        '0 8px 24px rgba(15, 23, 42, 0.08)',
      },
    },
  },
  plugins: [],
};

/**
 * IndustryBenchmarkCard
 *
 * Compares the viewer's company against peers in its industry.
 *
 * Score convention (matches backend IndustryBenchmarkService):
 *   - All scores are RAW RISK SCORES — lower = safer.
 *   - `industry_best_score` is the LOWEST risk in the industry.
 *   - `industry_worst_score` is the HIGHEST risk.
 *   - `delta_vs_average = company_score - industry_average_score`
 *     A NEGATIVE delta means the viewer is SAFER than the industry.
 *
 * States (from backend `data.state`):
 *   - 'ok'                 → populated metrics, viewer overlaid
 *   - 'viewer_unscored'    → industry has peers, viewer not scored yet
 *   - 'no_peers'           → industry has no scored companies yet
 *   - 'industry_missing'   → company has no industry set
 *   - 'company_not_found'  → unknown id
 *
 * Card never hides itself — every state has a populated layout so the
 * dashboard hierarchy stays intact.
 */

import { useMemo } from 'react';
import { Building2, ShieldCheck, ShieldAlert, Sparkles, TrendingDown, TrendingUp, Users2, Info } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';

// ─── Position → (label, tone, icon) ──────────────────────────────────────────
const POSITION_META = {
    TOP_TIER:      { label: 'Top tier',       tone: 'success',  icon: Sparkles },
    ABOVE_AVERAGE: { label: 'Above average',  tone: 'success',  icon: TrendingDown }, // ↓ risk = good
    AVERAGE:       { label: 'Average',        tone: 'info',     icon: Users2 },
    BELOW_AVERAGE: { label: 'Below average',  tone: 'medium',   icon: TrendingUp },   // ↑ risk = bad
    BOTTOM_TIER:   { label: 'Bottom tier',    tone: 'critical', icon: ShieldAlert },
    UNRANKED:      { label: 'Not yet ranked', tone: 'info',     icon: Info },
};

const TONE = {
    success:  { text: 'text-success',  bg: 'bg-success-secondary',  fill: 'bg-success'  },
    info:     { text: 'text-info',     bg: 'bg-info-secondary',     fill: 'bg-info'     },
    medium:   { text: 'text-medium',   bg: 'bg-medium-secondary',   fill: 'bg-medium'   },
    critical: { text: 'text-critical', bg: 'bg-critical-secondary', fill: 'bg-critical' },
};

// ─── Compact stat used in the bottom strip ───────────────────────────────────
function Stat({ label, value, tone = 'text-gray-700', suffix = '' }) {
    if (value === null || value === undefined) {
        return (
            <div className="text-center flex-1 min-w-0">
                <div className="text-sm font-bold text-gray-300">—</div>
                <div className="text-[10px] uppercase tracking-wider text-gray-400 mt-0.5">{label}</div>
            </div>
        );
    }
    return (
        <div className="text-center flex-1 min-w-0">
            <div className={`text-sm font-bold ${tone}`}>
                {typeof value === 'number' ? value.toFixed(2) : value}
                {suffix && <span className="text-[10px] text-gray-400 ml-0.5">{suffix}</span>}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-gray-400 mt-0.5">{label}</div>
        </div>
    );
}

// ─── Small banner shown when the dataset is too thin for high confidence ─────
function LowConfidenceBanner({ count }) {
    return (
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-info-secondary border border-info/20 text-[11px] text-info">
            <Info size={12} strokeWidth={2.5} />
            <span>
                <strong className="font-semibold">Limited industry dataset</strong>
                {' '}
                — based on {count} {count === 1 ? 'company' : 'companies'}. Confidence will improve as more peers are scored.
            </span>
        </div>
    );
}

// ─── Empty state: viewer's industry has no scored peers yet ──────────────────
function NoPeersState({ data }) {
    return (
        <div className="mt-2 flex flex-col gap-3">
            <div className="rounded-xl bg-primary-secondary px-4 py-3 border border-primary/15">
                <div className="text-[10px] uppercase tracking-wider text-primary/70 font-semibold">
                    Your security score
                </div>
                <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-base text-gray-400 italic">Not scored yet</span>
                </div>
            </div>
            <div className="flex items-center gap-2 px-2.5 py-2 rounded-md bg-info-secondary border border-info/20 text-[11px] text-info">
                <Building2 size={14} className="opacity-70" />
                <span>
                    No other companies in <strong>{data.industry}</strong> have been benchmarked yet — you'll be among the first to set the baseline.
                </span>
            </div>
        </div>
    );
}

// ─── Industry-missing state (no industry on the company) ─────────────────────
function IndustryMissingState() {
    return (
        <div className="mt-2 flex items-center gap-2 px-2.5 py-2 rounded-md bg-info-secondary border border-info/20 text-[11px] text-info">
            <Info size={14} className="opacity-70" />
            <span>
                Set your company industry in <strong>Company Profile</strong> to unlock peer benchmarking.
            </span>
        </div>
    );
}

// ─── Main populated layout (state === 'ok' or 'viewer_unscored') ─────────────
function PopulatedBenchmark({ data }) {
    const viewerUnscored = data.viewer_unscored;
    const positionMeta   = POSITION_META[data.company_position] || POSITION_META.UNRANKED;
    const positionTone   = TONE[positionMeta.tone];
    const PositionIcon   = positionMeta.icon;

    // Delta: negative = safer. Tone follows raw-risk semantics.
    const delta     = data.delta_vs_average;
    const deltaTone = delta == null
        ? TONE.info
        : delta < 0 ? TONE.success
        : delta > 0 ? TONE.medium
        : TONE.info;
    const deltaSign = delta == null ? '' : (delta > 0 ? '+' : '');

    // Percentile bar — clamped 0..100 for safety.
    const percentile = Math.max(0, Math.min(100, data.company_percentile ?? 0));

    // Headline copy mirrors the brief: "Better than X% of peers" / "X.YZ points safer than average".
    const peerCopy = useMemo(() => {
        if (viewerUnscored) {
            const n = data.companies_benchmarked || 0;
            return `${n} ${data.industry} ${n === 1 ? 'company has' : 'companies have'} been benchmarked. Run an assessment to see where you stand.`;
        }
        if (delta == null) {
            return `Ranked among ${data.companies_benchmarked} ${data.industry} peers.`;
        }
        const safer = delta < 0;
        const magnitude = Math.abs(delta).toFixed(2);
        const pct = data.company_percentile ?? 0;
        if (safer) {
            return `Better than ${pct}% of ${data.industry} peers — ${magnitude} points safer than industry average.`;
        }
        if (delta > 0) {
            return `${magnitude} points more exposed than industry average — ahead of only ${100 - pct}% of peers.`;
        }
        return `Exactly at the industry average for ${data.industry}.`;
    }, [data, delta, viewerUnscored]);

    return (
        <div className="mt-2 flex flex-col gap-3">
            {/* ── Score row: your score vs industry average ── */}
            <div className="flex items-stretch gap-2.5">
                <div className="flex-1 min-w-0 rounded-xl bg-primary-secondary px-3.5 py-3 border border-primary/15">
                    <div className="text-[10px] uppercase tracking-wider text-primary/70 font-semibold flex items-center gap-1">
                        <ShieldCheck size={11} strokeWidth={2.5} />
                        Your risk score
                    </div>
                    <div className="flex items-baseline gap-1.5 mt-1">
                        {viewerUnscored ? (
                            <span className="text-sm text-gray-400 italic">Not scored yet</span>
                        ) : (
                            <>
                                <span className="text-[26px] leading-none font-bold text-guardian-navy">
                                    {Number(data.company_score).toFixed(2)}
                                </span>
                                <span className="text-[10px] text-gray-400">/ 100</span>
                            </>
                        )}
                    </div>
                </div>
                <div className="flex-1 min-w-0 rounded-xl bg-gray-50 px-3.5 py-3 border border-gray-200">
                    <div className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                        Industry average
                    </div>
                    <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="text-[26px] leading-none font-bold text-gray-700">
                            {Number(data.industry_average_score).toFixed(2)}
                        </span>
                        <span className="text-[10px] text-gray-400">/ 100</span>
                    </div>
                </div>
            </div>

            {/* ── Position badge + delta ── */}
            {!viewerUnscored && (
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${positionTone.bg} ${positionTone.text}`}>
                        <PositionIcon size={12} strokeWidth={2.5} />
                        <span className="text-[11px] font-semibold uppercase tracking-wide">
                            {positionMeta.label}
                        </span>
                    </div>
                    {delta != null && (
                        <div className={`text-[11px] font-semibold ${deltaTone.text}`}>
                            {deltaSign}{delta.toFixed(2)} vs avg
                            <span className="ml-1 text-[10px] font-normal text-gray-400">
                                ({delta < 0 ? 'safer' : delta > 0 ? 'more exposed' : 'on par'})
                            </span>
                        </div>
                    )}
                </div>
            )}

            {/* ── Percentile bar with industry-average marker ── */}
            {!viewerUnscored && (
                <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-gray-500">Safer than peers</span>
                        <span className="font-bold text-guardian-navy">{percentile}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden relative">
                        <div
                            className={`h-full rounded-full transition-all duration-700 ease-out ${deltaTone.fill}`}
                            style={{ width: `${percentile}%` }}
                        />
                    </div>
                </div>
            )}

            {/* ── Headline copy ── */}
            <p className="text-[11px] text-gray-600 leading-relaxed">{peerCopy}</p>

            {/* ── Low-confidence advisory ── */}
            {data.low_confidence && data.companies_benchmarked > 0 && (
                <LowConfidenceBanner count={data.companies_benchmarked} />
            )}

            {/* ── Industry stat strip ── */}
            <div className="flex items-center justify-between gap-1 pt-2 border-t border-gray-100">
                <Stat label="Best" value={data.industry_best_score} tone="text-success" />
                <Stat label="Median" value={data.industry_median_score} tone="text-primary" />
                <Stat label="Worst" value={data.industry_worst_score} tone="text-critical" />
                <Stat label="Peers" value={data.companies_benchmarked} tone="text-gray-600" />
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Public component
// ─────────────────────────────────────────────────────────────────────────────
export default function IndustryBenchmarkCard({ data, isLoading, error }) {
    // Loading shell — when no cached data exists. Always renders so the
    // masonry grid layout doesn't shift while the benchmark fetch runs.
    if (isLoading && !data) {
        return (
            <DashboardCard
                title="Industry Benchmark"
                subtitle="Computing peer comparison…"
                infoText="See how your security score compares to other companies in your industry. Updates after every assessment."
                isLoading
            >
                <div style={{ minHeight: 180 }} />
            </DashboardCard>
        );
    }

    // Hard error — keep the card visible so layout is preserved.
    if (error && !data) {
        return (
            <DashboardCard
                title="Industry Benchmark"
                subtitle="Peer comparison"
                infoText="See how your security score compares to other companies in your industry."
            >
                <p className="text-xs text-gray-500 py-4 text-center">
                    Could not load industry benchmark. It will retry on next refresh.
                </p>
            </DashboardCard>
        );
    }

    // Idle state — page mounted but the benchmark thunk has not been
    // dispatched yet (e.g., companyId hasn't resolved). Previously this
    // returned `null` and the card silently disappeared from the masonry
    // grid; now it renders a calm idle placeholder so the dashboard
    // layout stays stable.
    if (!data) {
        return (
            <DashboardCard
                title="Industry Benchmark"
                subtitle="Peer comparison"
                infoText="Compares your overall risk score against peers in the same industry."
            >
                <p className="text-xs text-gray-400 italic py-6 text-center">
                    Industry benchmark loads after the first assessment completes.
                </p>
            </DashboardCard>
        );
    }

    const state    = data.state || 'ok';
    const subtitle = data.industry ? `${data.industry} sector` : 'Peer comparison';

    return (
        <DashboardCard
            title="Industry Benchmark"
            subtitle={subtitle}
            infoText="Compares your overall risk score against peers in the same industry. Lower is safer. Updates automatically after each assessment."
        >
            {state === 'industry_missing'    && <IndustryMissingState />}
            {state === 'company_not_found'   && <IndustryMissingState />}
            {state === 'no_peers'            && <NoPeersState data={data} />}
            {(state === 'ok' || state === 'viewer_unscored') && <PopulatedBenchmark data={data} />}
        </DashboardCard>
    );
}

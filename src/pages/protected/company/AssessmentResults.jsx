import { useSelector, useDispatch } from 'react-redux';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import useResolvedDomain from '../../../hooks/useResolvedDomain';
import MainContent from '../../../components/app/MainContent.jsx';
import DashboardCard from '../../../components/common/DashboardCard.jsx';
import Badge from '../../../components/common/Badge.jsx';
import LoadingState from '../../../components/common/LoadingState.jsx';

import {
    selectScoringByDomain,
    selectScoringDomainLoading,
    fetchModuleScoring,
    SCORING_MODULES,
} from '../../../features/scoringSlice';

// ── Severity helpers — consistent with rest of app ────────────────────────────
function tierToBadge(tier) {
    const t = (tier || '').toUpperCase();
    if (t === 'HEALTHY') return 'safe';
    if (t === 'LOW') return 'low';
    if (t === 'MODERATE') return 'medium';
    if (t === 'HIGH') return 'high';
    if (t === 'CRITICAL') return 'critical';
    return 'info';
}

function tierToLabel(tier) {
    const t = (tier || '').toUpperCase();
    if (t === 'HEALTHY') return 'Healthy';
    if (t === 'LOW') return 'Low Risk';
    if (t === 'MODERATE') return 'Moderate';
    if (t === 'HIGH') return 'High Risk';
    if (t === 'CRITICAL') return 'Critical';
    return tier || 'Pending';
}

// Risk score 0–100 (lower = safer)
function scoreToHex(score) {
    if (score == null) return '#6b7280';
    if (score <= 20) return '#16a34a';
    if (score <= 40) return '#84CC16';
    if (score <= 60) return '#ca8a04';
    if (score <= 80) return '#c13737';
    return '#b91c1c';
}

function scoreToGaugeColor(score) { return scoreToHex(score); }

const SEV_HEX = {
    critical: '#b91c1c',
    high:     '#c13737',
    medium:   '#ca8a04',
    low:      '#84CC16',
    info:     '#6b7280',
};

const MODULE_LABELS = {
    [SCORING_MODULES.brand]:      'Brand Protection',
    [SCORING_MODULES.domain]:     'Domain Security',
    [SCORING_MODULES.app]:        'Application Security',
    [SCORING_MODULES.network]:    'Network Security',
    [SCORING_MODULES.compliance]: 'Compliance',
    [SCORING_MODULES.cloud]:      'Cloud Security',
};

// ── Module score bar ──────────────────────────────────────────────────────────
function ModuleBar({ label, score, tier }) {
    const pct = score != null ? Math.min(Math.round(score), 100) : null;
    const color = pct != null ? scoreToHex(pct) : '#e5e7eb';
    const badgeClass = tier ? tierToBadge(tier) : (pct != null ? tierToBadge(pct <= 20 ? 'HEALTHY' : pct <= 40 ? 'LOW' : pct <= 60 ? 'MODERATE' : pct <= 80 ? 'HIGH' : 'CRITICAL') : 'info');
    return (
        <div>
            <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                    {label}
                </span>
                <div className="flex items-center gap-1.5">
                    {pct != null && <span className="text-xs font-semibold" style={{ color }}>{pct}</span>}
                    {tier && <Badge label={tierToLabel(tier)} className={badgeClass} />}
                </div>
            </div>
            <div className="relative h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                    className="absolute left-0 top-0 h-full rounded-full transition-all duration-500"
                    style={{ width: pct != null ? `${pct}%` : '0%', backgroundColor: color }}
                />
            </div>
        </div>
    );
}

// ── Main page ─────────────────────────────────────────────────────────────────
function AssessmentResults() {
    const dispatch = useDispatch();
    // Centralized selected domain — single source of truth (Header switcher)
    const { domainId, selectedDomain } = useResolvedDomain();
    const { company } = useSelector((state) => state.company);
    const companyName = company?.name || selectedDomain?.domain || 'Your Company';

    // ── Page-level data loading (cache-aware via scoringSlice condition guard) ──
    useEffect(() => {
        if (!domainId) return;
        Object.values(SCORING_MODULES).forEach((moduleName) => {
            dispatch(fetchModuleScoring({ domainId, moduleName }));
        });
    }, [dispatch, domainId]);

    const scoringData = useSelector((state) => selectScoringByDomain(state, domainId));
    const scoringLoading = useSelector((state) => selectScoringDomainLoading(state, domainId));

    const overall = scoringData?.overall ?? null;
    const riskScore = overall?.risk_score != null ? Math.round(overall.risk_score) : null;
    const tier = overall?.tier ?? null;
    const coverage = scoringData?.coverage ?? null;
    const moduleScores = scoringData?.module_scores ?? {};
    const topRisks = scoringData?.top_risks ?? [];
    const scoringMeta = scoringData?.scoring_meta ?? null;
    const gaugeColor = riskScore != null ? scoreToGaugeColor(riskScore) : '#6b7280';
    const gaugePct = riskScore != null ? riskScore : 0;
    const circumference = 2 * Math.PI * 56;

    // Module rows — only show modules that have data
    const moduleRows = Object.entries(MODULE_LABELS)
        .map(([key, label]) => ({
            key,
            label,
            score: moduleScores[key]?.risk ?? moduleScores[key]?.risk_score ?? null,
            tier: moduleScores[key]?.tier ?? null,
            status: moduleScores[key]?.status ?? null,
        }))
        .filter((m) => m.score != null || (m.status && m.status !== 'not_provided'));

    // Top 3 findings
    const topThree = topRisks.slice(0, 3);

    // Summary items driven by real backend data
    const summaryItems = [
        coverage?.active_modules != null && {
            label: `${coverage.active_modules} module${coverage.active_modules !== 1 ? 's' : ''} scanned`,
            sub: `${coverage.coverage_pct?.toFixed(0) ?? 0}% coverage`,
        },
        scoringMeta?.scored_findings_count != null && {
            label: `${scoringMeta.scored_findings_count} findings scored`,
            sub: `${scoringMeta.findings_count ?? 0} total · ${scoringMeta.observations_count ?? 0} observations`,
        },
        overall?.scoring_basis && {
            label: 'Baseline risk generated',
            sub: `${riskScore ?? '—'} / 100 · ${tierToLabel(tier)}`,
        },
        scoringData?.domain && {
            label: `Domain scanned`,
            sub: scoringData.domain,
        },
    ].filter(Boolean);

    return (
        <MainContent title="Assessment Result" description="Your brand assessment result stats">
            {/* Header */}
            <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
                <div className="flex items-start justify-between flex-wrap gap-4">
                    <div>
                        <h1
                            className="text-2xl font-bold text-[#111827] mb-1"
                            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                        >
                            {companyName}
                        </h1>
                        <div className="flex items-center gap-2 mt-1">
                            {tier && <Badge label={tierToLabel(tier)} className={tierToBadge(tier)} />}
                            {riskScore != null && (
                                <span className="text-sm text-gray-500">
                                    Overall risk score: <strong style={{ color: gaugeColor }}>{riskScore}</strong>/100
                                </span>
                            )}
                            {!scoringData && !scoringLoading && (
                                <span className="text-sm text-gray-400">Generating score…</span>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => navigate('/company/assessment')}
                            className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-full font-medium text-sm hover:bg-[#4F4F8A] transition-colors"
                            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                        >
                            Add New
                        </button>
                    </div>
                </div>
            </div>

            {/* Main 3-column grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

                {/* Performance Summary */}
                <DashboardCard title="Performance Summary">
                    <div className="flex flex-col items-center pt-2">
                        {scoringLoading && !scoringData ? (
                            <LoadingState minHeight="160px" size="h-8 w-8" />
                        ) : (
                            <>
                                {/* Circular gauge */}
                                <div className="relative w-32 h-32 mb-3">
                                    <svg className="transform -rotate-90 w-32 h-32" viewBox="0 0 128 128">
                                        <circle cx="64" cy="64" r="56" stroke="#E5E7EB" strokeWidth="12" fill="none" />
                                        <circle
                                            cx="64" cy="64" r="56"
                                            stroke={gaugeColor}
                                            strokeWidth="12"
                                            fill="none"
                                            strokeDasharray={circumference}
                                            strokeDashoffset={circumference * (1 - gaugePct / 100)}
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                                        <span className="text-2xl font-bold" style={{ color: gaugeColor }}>
                                            {riskScore ?? '—'}
                                        </span>
                                        <span className="text-[10px] text-gray-400">/100</span>
                                    </div>
                                </div>

                                {tier && (
                                    <Badge label={tierToLabel(tier)} className={tierToBadge(tier)} />
                                )}

                                {coverage && (
                                    <div className="mt-3 w-full grid grid-cols-2 gap-2">
                                        <div className="bg-info-secondary rounded-lg p-2 text-center">
                                            <div className="text-lg font-bold text-primary">
                                                {coverage.completed_checks ?? '—'}
                                            </div>
                                            <div className="text-[10px] text-gray-500">Checks done</div>
                                        </div>
                                        <div className="bg-info-secondary rounded-lg p-2 text-center">
                                            <div className="text-lg font-bold text-primary">
                                                {coverage.coverage_pct != null ? `${coverage.coverage_pct.toFixed(0)}%` : '—'}
                                            </div>
                                            <div className="text-[10px] text-gray-500">Coverage</div>
                                        </div>
                                    </div>
                                )}

                                <div className="w-full mt-4 space-y-2">
                                    <button
                                        onClick={() => navigate('/company/results-dashboard')}
                                        className="w-full flex items-center justify-center gap-2 px-6 py-2.5 bg-primary text-white rounded-full font-medium text-sm hover:bg-[#4F4F8A] transition-colors"
                                        style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                                    >
                                        View Dashboard
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </DashboardCard>

                {/* Module Risk Scores */}
                <DashboardCard
                    title="Module Risk Scores"
                    infoText="Risk score per module (0–100). Lower is safer. Driven entirely by backend scoring engine."
                    isLoading={scoringLoading && !scoringData}
                >
                    {moduleRows.length > 0 ? (
                        <div className="space-y-3 mt-1">
                            {moduleRows.map((m) => (
                                <ModuleBar
                                    key={m.key}
                                    label={m.label}
                                    score={m.score}
                                    tier={m.tier}
                                />
                            ))}
                        </div>
                    ) : !scoringLoading && (
                        <p className="text-xs text-gray-400 text-center py-6">
                            Module scores will appear once scoring completes.
                        </p>
                    )}
                    {/* Severity legend */}
                    {moduleRows.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap gap-2">
                            {[['safe', '#16a34a', '0–20'], ['low', '#84CC16', '21–40'], ['medium', '#ca8a04', '41–60'], ['high', '#c13737', '61–80'], ['critical', '#b91c1c', '81–100']].map(([, color, range]) => (
                                <div key={range} className="flex items-center gap-1">
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                                    <span className="text-[10px] text-gray-400">{range}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </DashboardCard>

                {/* Top Issues */}
                <DashboardCard
                    title="Top Issues"
                    infoText="Highest-scoring findings from the backend scoring engine, sorted by risk impact."
                    isLoading={scoringLoading && !scoringData}
                >
                    {topThree.length > 0 ? (
                        <div className="space-y-3 mt-1">
                            {topThree.map((issue, i) => {
                                const sev = (issue.severity || 'info').toLowerCase();
                                const color = SEV_HEX[sev] ?? SEV_HEX.info;
                                return (
                                    <div key={i} className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                                        <div
                                            className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
                                            style={{ backgroundColor: color }}
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-800 leading-snug">
                                                {issue.title}
                                            </p>
                                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                                                <Badge label={issue.severity} className={sev} />
                                                <span className="text-[10px] text-gray-400 font-mono">
                                                    {issue.finding_key}
                                                </span>
                                                {issue.final_score != null && (
                                                    <span className="text-[10px] text-gray-500">
                                                        {issue.final_score} pts
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : !scoringLoading && (
                        <p className="text-xs text-gray-400 text-center py-6">
                            No scored findings yet.
                        </p>
                    )}
                </DashboardCard>
            </div>

            {/* Assessment Result Summary */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
                <h3
                    className="text-lg font-semibold text-[#111827] mb-4"
                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                >
                    Assessment Result Summary
                </h3>

                {/* Scan coverage bar */}
                <div className="mb-6">
                    <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-500">Scan coverage</span>
                        <span className="text-xs font-semibold" style={{ color: gaugeColor }}>
                            {coverage?.coverage_pct != null ? `${coverage.coverage_pct.toFixed(0)}%` : 'Pending'}
                        </span>
                    </div>
                    <div className="relative h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                                width: coverage?.coverage_pct != null ? `${coverage.coverage_pct}%` : '0%',
                                backgroundColor: gaugeColor,
                            }}
                        />
                    </div>
                </div>

                {/* Summary items */}
                {scoringLoading && !scoringData ? (
                    <LoadingState minHeight="100px" size="h-6 w-6" />
                ) : summaryItems.length > 0 ? (
                    <div className="space-y-0">
                        {summaryItems.map((item, i) => (
                            <div key={i}>
                                <div className="flex items-start gap-4 py-3">
                                    <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0 bg-primary" />
                                    <div className="flex-1">
                                        <p
                                            className="text-sm font-medium text-[#111827]"
                                            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                                        >
                                            {item.label}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-0.5">{item.sub}</p>
                                    </div>
                                </div>
                                {i < summaryItems.length - 1 && (
                                    <div className="ml-1 w-px h-4 bg-gray-200 ml-1" />
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-xs text-gray-400 text-center py-4">
                        Summary will appear once scoring completes.
                    </p>
                )}

                {/* Findings severity breakdown */}
                {scoringData?.scoring_meta?.score_impacting_keys?.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                        <p className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold mb-2">
                            Score-impacting findings
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {scoringData.scoring_meta.score_impacting_keys.map((key) => (
                                <span
                                    key={key}
                                    className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary-secondary text-primary border border-primary/10"
                                >
                                    {key}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </MainContent>
    );
}

export default AssessmentResults;

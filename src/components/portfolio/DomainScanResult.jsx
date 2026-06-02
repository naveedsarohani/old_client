import { useState } from 'react';
import { CheckCircle, XCircle, MinusCircle } from 'lucide-react';
import Badge from '../common/Badge';

/* ── Module metadata ─────────────────────────────────────────────────────── */
const MODULE_LABELS = {
    brand_protection:     'Brand Protection',
    domain_security:      'Domain Security',
    application_security: 'Application Security',
    network_security:     'Network Security',
    cloud_security:       'Cloud Security',
    compliance:           'Compliance',
};

const MODULE_ORDER = [
    'domain_security',
    'brand_protection',
    'application_security',
    'network_security',
    'cloud_security',
    'compliance',
];

/* ── Helpers ─────────────────────────────────────────────────────────────── */
const riskColor = (r) =>
    r == null       ? 'text-gray-400'
    : r <= 15       ? 'text-green-600'
    : r <= 40       ? 'text-amber-600'
    : r <= 70       ? 'text-orange-600'
    :                 'text-red-700';

const tierStyle = (tier) => {
    const t = (tier || '').toUpperCase();
    if (t === 'HEALTHY')  return 'bg-green-50  text-green-700  border-green-200';
    if (t === 'MODERATE') return 'bg-amber-50  text-amber-700  border-amber-200';
    if (t === 'HIGH')     return 'bg-orange-50 text-orange-700 border-orange-200';
    if (t === 'CRITICAL') return 'bg-red-50    text-red-700    border-red-200';
    return 'bg-gray-50 text-gray-500 border-gray-200';
};

const sevBadgeClass = (sev) => {
    const s = (sev || '').toLowerCase();
    if (s === 'critical') return 'critical';
    if (s === 'high')     return 'high';
    if (s === 'medium')   return 'medium';
    return 'low';
};

function StatusIcon({ status }) {
    if (status === 'checked' || status === 'completed')
        return <CheckCircle size={13} className="text-green-500 shrink-0" />;
    if (status === 'failed')
        return <XCircle size={13} className="text-red-500 shrink-0" />;
    return <MinusCircle size={13} className="text-gray-400 shrink-0" />;
}

/* ══════════════════════════════════════════════════════════════════════════
   DomainScanResult
   Expects: scanData = the result stored in domainScans[domainId].data
   Shape from POST /portfolio/domain/process (and GET /portfolio/scan/{id}/status):
   {
     scan_id, domain_id, domain, status, risk_score, tier, execution_time_ms,
     score: {
       overall_risk_score, overall_tier, executive_summary, asset_value,
       module_scores: { [moduleName]: { risk, status, status_label, active_findings,
                                        severity_breakdown, included_in_score, message, ... } },
       findings: { [key]: boolean },
       scored_findings: [ { title, module, severity, final_score, description, sla, ... } ]
     }
   }
   ══════════════════════════════════════════════════════════════════════════ */
export default function DomainScanResult({ scanData }) {
    const [showAllFindings, setShowAllFindings] = useState(false);

    if (!scanData) return null;

    const score         = scanData.score || {};
    const moduleScores  = score.module_scores || {};
    const scoredFindings = score.scored_findings || [];
    const execSummary   = score.executive_summary || '';
    const overallRisk   = scanData.risk_score ?? score.overall_risk_score;
    const overallTier   = scanData.tier ?? score.overall_tier;
    const execMs        = scanData.execution_time_ms;

    const visibleFindings = showAllFindings ? scoredFindings : scoredFindings.slice(0, 8);

    // Order modules canonically, include any extras at the end
    const orderedModuleKeys = [
        ...MODULE_ORDER.filter((k) => k in moduleScores),
        ...Object.keys(moduleScores).filter((k) => !MODULE_ORDER.includes(k)),
    ];

    return (
        <div className="mt-2 space-y-5">

            {/* ── Executive summary ───────────────────────────────────────── */}
            {execSummary && (
                <div className="text-xs text-gray-700 leading-relaxed p-3 bg-blue-50 border border-blue-100 rounded-xl">
                    <span className="font-bold text-guardian-navy">Summary: </span>
                    {execSummary}
                </div>
            )}

            {/* ── Overview tiles ───────────────────────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-white rounded-xl border border-gray-200 text-center">
                    <div className={`text-2xl font-bold ${riskColor(overallRisk)}`}>
                        {overallRisk != null ? Math.round(Number(overallRisk)) : '—'}
                    </div>
                    <div className="text-[10px] text-gray-500 mt-0.5">Overall Risk</div>
                </div>
                <div className="p-3 bg-white rounded-xl border border-gray-200 text-center flex flex-col items-center justify-center gap-1">
                    <span className={`px-2 py-0.5 text-xs font-bold rounded border ${tierStyle(overallTier)}`}>
                        {overallTier || '—'}
                    </span>
                    <div className="text-[10px] text-gray-500">Tier</div>
                </div>
                <div className="p-3 bg-white rounded-xl border border-gray-200 text-center">
                    <div className={`text-2xl font-bold ${scoredFindings.length > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                        {scoredFindings.length}
                    </div>
                    <div className="text-[10px] text-gray-500 mt-0.5">Scored Findings</div>
                </div>
                <div className="p-3 bg-white rounded-xl border border-gray-200 text-center">
                    <div className="text-2xl font-bold text-gray-600">
                        {execMs != null ? `${Math.round(execMs / 1000)}s` : '—'}
                    </div>
                    <div className="text-[10px] text-gray-500 mt-0.5">Scan Time</div>
                </div>
            </div>

            {/* ── Module risk scores ───────────────────────────────────────── */}
            {orderedModuleKeys.length > 0 && (
                <div>
                    <p className="text-xs font-bold text-guardian-navy mb-2">Module Risk Scores</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {orderedModuleKeys.map((key) => {
                            const m = moduleScores[key];
                            if (!m || typeof m !== 'object') return null;
                            const label    = MODULE_LABELS[key] || key.replace(/_/g, ' ');
                            const risk     = m.risk;
                            const status   = m.status;
                            const findings = m.active_findings ?? 0;
                            const sb       = m.severity_breakdown || {};
                            const covPct   = m.coverage_pct;
                            return (
                                <div key={key} className="p-3 bg-white rounded-xl border border-gray-200">
                                    <div className="flex items-center justify-between mb-1.5">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            <StatusIcon status={status} />
                                            <span className="text-xs font-semibold text-guardian-navy truncate">{label}</span>
                                        </div>
                                        <span className={`text-sm font-bold tabular-nums shrink-0 ml-2 ${riskColor(risk)}`}>
                                            {risk != null ? Math.round(Number(risk)) : '—'}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between text-[10px] text-gray-500">
                                        <span className="capitalize">
                                            {(m.status_label || status || '').replace(/_/g, ' ')}
                                            {covPct != null ? ` · ${Math.round(covPct)}% cov` : ''}
                                        </span>
                                        <span>{findings} finding{findings !== 1 ? 's' : ''}</span>
                                    </div>
                                    {m.included_in_score === false && m.message && (
                                        <div className="mt-1 text-[10px] text-gray-400 italic line-clamp-2">{m.message}</div>
                                    )}
                                    {(sb.critical > 0 || sb.high > 0 || sb.medium > 0) && (
                                        <div className="mt-1.5 flex flex-wrap gap-1 text-[10px]">
                                            {sb.critical > 0 && (
                                                <span className="px-1.5 py-0.5 bg-red-50 text-red-700 rounded font-medium">
                                                    {sb.critical} crit
                                                </span>
                                            )}
                                            {sb.high > 0 && (
                                                <span className="px-1.5 py-0.5 bg-orange-50 text-orange-700 rounded font-medium">
                                                    {sb.high} high
                                                </span>
                                            )}
                                            {sb.medium > 0 && (
                                                <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded font-medium">
                                                    {sb.medium} med
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ── Scored findings table ────────────────────────────────────── */}
            {scoredFindings.length > 0 && (
                <div>
                    <p className="text-xs font-bold text-guardian-navy mb-2">
                        Scored Findings ({scoredFindings.length})
                    </p>
                    <div className="overflow-x-auto rounded-lg border border-gray-200">
                        <table className="w-full text-xs">
                            <thead className="bg-gray-50">
                                <tr className="border-b border-gray-200">
                                    {['Finding', 'Module', 'Severity', 'Score', 'SLA'].map((h) => (
                                        <th
                                            key={h}
                                            className="text-left text-[10px] font-bold text-gray-500 uppercase tracking-wider py-2 px-3 first:pl-4"
                                        >
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {visibleFindings.map((f, i) => {
                                    const sev = (f.severity || 'low').toLowerCase();
                                    const modLabel = MODULE_LABELS[f.module || f.source_module]
                                        || (f.module || '').replace(/_/g, ' ');
                                    return (
                                        <tr key={i} className="hover:bg-gray-50 transition-colors">
                                            <td className="py-2.5 px-3 pl-4">
                                                <div className="font-medium text-guardian-navy leading-tight">
                                                    {f.title || f.finding_key || '—'}
                                                </div>
                                                {f.description && (
                                                    <div className="text-gray-400 text-[10px] mt-0.5 line-clamp-1">
                                                        {f.description}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-2.5 px-3 text-gray-600 whitespace-nowrap capitalize">
                                                {modLabel}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                <Badge
                                                    label={sev.charAt(0).toUpperCase() + sev.slice(1)}
                                                    className={sevBadgeClass(sev)}
                                                />
                                            </td>
                                            <td className="py-2.5 px-3 font-bold tabular-nums text-guardian-navy">
                                                {Math.round(f.final_score ?? f.base_score ?? 0)}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                {f.sla?.state === 'on_track' ? (
                                                    <span className="text-green-600 font-semibold">On Track</span>
                                                ) : f.sla?.state ? (
                                                    <span className="text-red-600 font-semibold">Overdue</span>
                                                ) : (
                                                    <span className="text-gray-400">—</span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    {scoredFindings.length > 8 && (
                        <button
                            type="button"
                            onClick={() => setShowAllFindings((p) => !p)}
                            className="mt-2 text-xs text-primary hover:underline font-medium"
                        >
                            {showAllFindings
                                ? 'Show less'
                                : `Show all ${scoredFindings.length} findings ↓`}
                        </button>
                    )}
                </div>
            )}

            {/* Empty state when no findings */}
            {scoredFindings.length === 0 && orderedModuleKeys.length > 0 && (
                <div className="flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                    <CheckCircle size={14} />
                    No scored findings — this domain is within acceptable risk thresholds.
                </div>
            )}
        </div>
    );
}

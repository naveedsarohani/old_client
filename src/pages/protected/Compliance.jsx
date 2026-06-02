import React, { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    BookOpen, Target, FileCheck, TrendingUp, TrendingDown, Minus,
    ShieldAlert, CheckCircle, Target as TargetIcon, Database,
    Filter, Download, ChevronRight, Layers, AlertTriangle,
    Activity, Zap, Clock, Eye, ArrowUpRight, Calendar,
} from 'lucide-react';
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis,
    CartesianGrid, Tooltip as ReTooltip, ResponsiveContainer,
} from 'recharts';
import resolveConfig from 'tailwindcss/resolveConfig';

import MainContent from '../../components/app/MainContent';
import DashboardCard from '../../components/common/DashboardCard';
import Badge from '../../components/common/Badge';
import ScoreBar from '../../components/brand/ScoreBar';
import CardRow from '../../components/brand/CardRow';
import InsightBanner from '../../components/common/InsightBanner';
import PriorityActions from '../../components/common/PriorityActions';
import CollapsibleTechDetail from '../../components/common/CollapsibleTechDetail';
import FrameworkAccordion from '../../components/compliance/FrameworkAccordion';
import MasonryGrid from '../../components/common/MasonryGrid';
import Table from '../../components/common/Table';
import SidePanel from '../../components/common/SidePanel';
import StatusRow from '../../components/common/StatusRow';
import Tooltip from '../../components/common/ToolTip';
import { fetchComplianceData } from '../../features/complianceSlice';
import useResolvedDomain from '../../hooks/useResolvedDomain';
import { fetchModuleScoring, SCORING_MODULES, selectModuleScoring, selectModuleScoringLoading, selectModuleHistory, selectModuleFindings, selectModuleRiskScore, selectModuleTier, selectModuleTrend, selectBackendModuleScore } from '../../features/scoringSlice';
import { scrollToTarget } from '../../utils/helpers';
import { getScoreTier } from '../../utils/scoring';
import ModuleScoreCard from '../../components/scoring/ModuleScoreCard';
import tailwindConfig from '../../../tailwind.config.js';

const fullConfig = resolveConfig(tailwindConfig);
const TC = fullConfig.theme.colors;

/* ------------------------------------------------------------------ */
/*  Sanitise internal IDs from any rendered string                    */
/* ------------------------------------------------------------------ */
const sanitizeId = (str) => {
    if (typeof str !== 'string') return str;
    return str.replace(/\b(nsc|job|dom|cmp|scan|task|req|rec|company|org|tenant)_[a-zA-Z0-9_-]+\b/gi, '[REDACTED]');
};

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */
const FINDING_KEYS_BY_MODULE = {
    'Brand Protection': ['typo_domains_registered', 'homoglyph_domains_registered', 'generated_tlds_registered', 'darkweb_findings_present', 'abuse_reports_present'],
    'Domain Security': ['spf_missing', 'dkim_missing', 'dmarc_not_enforced', 'mta_sts_missing', 'legacy_tls_enabled', 'weak_cipher_suites', 'mx_missing', 'mail_provider_unknown'],
    'Application Security': ['subdomain_exposed', 'sensitive_paths_exposed', 'missing_security_headers', 'cookie_security_issues', 'cors_misconfiguration', 'sri_issues', 'outdated_technology', 'critical_cves', 'high_cves', 'actively_exploited_cves'],
    'Network Security': ['unsecure_open_ports'],
};

/* ------------------------------------------------------------------ */
/*  Small helpers                                                     */
/* ------------------------------------------------------------------ */
const statusBadge = (status) => {
    if (status === 'Failed') return <Badge className="critical" label="Failed" />;
    if (status === 'Partial') return <Badge className="medium" label="Partial" />;
    return <Badge className="safe" label="Passed" />;
};

const TrendIcon = ({ trend }) => {
    if (trend === 'up') return <TrendingUp size={14} className="text-success" />;
    if (trend === 'down') return <TrendingDown size={14} className="text-critical" />;
    return <Minus size={14} className="text-info" />;
};

const heatColor = (v) => {
    if (v === null) return 'bg-info-secondary text-info';
    if (v === 0) return 'bg-success text-white';
    if (v <= 2) return 'bg-medium-secondary text-medium';
    return 'bg-critical-secondary text-critical';
};

// Note: getTone removed as local scoring is no longer used

const toneMap = {
    safe: { text: 'text-success', bar: 'bg-success', badge: 'safe', border: 'border-success' },
    warn: { text: 'text-medium', bar: 'bg-medium', badge: 'medium', border: 'border-medium' },
    critical: { text: 'text-critical', bar: 'bg-critical', badge: 'critical', border: 'border-critical' },
    high: { text: 'text-high', bar: 'bg-high', badge: 'high', border: 'border-high' },
    info: { text: 'text-info', bar: 'bg-info', badge: 'info', border: 'border-info' },
};

/* ------------------------------------------------------------------ */
/*  Transform live API response into UI shape                         */
/* ------------------------------------------------------------------ */
function transformReport(report, frameworksRaw) {
    if (!report?.violated_controls || !frameworksRaw?.length) return null;

    let violatedControls = report.violated_controls;
    if (typeof violatedControls === 'string') {
        try {
            violatedControls = JSON.parse(violatedControls);
        } catch (e) {
            console.error('Failed to parse violated_controls:', e);
            violatedControls = {};
        }
    }

    const fwNames = frameworksRaw.map((f) => f.key);

    // ── Per-module aggregation ──
    const modules = Object.entries(FINDING_KEYS_BY_MODULE).map(([modName, keys]) => {
        const seenControls = new Set();
        const allViolations = [];

        const frameworks = fwNames.map((fwName) => {
            const violations = (violatedControls[fwName] || []).filter((c) =>
                (c.triggered_by || []).some((t) => keys.includes(t))
            );
            violations.forEach((v) => {
                const uid = `${fwName}::${v.control}`;
                if (!seenControls.has(uid)) {
                    seenControls.add(uid);
                    allViolations.push({ ...v, frameworkName: fwName });
                }
            });

            const fw = frameworksRaw.find((f) => f.key === fwName);
            const controlCount = fw?.control_count ?? 10;
            const total = Math.max(violations.length, Math.round((controlCount * keys.length) / 24));
            return { name: fwName, total, failed: violations.length, passed: Math.max(0, total - violations.length), partial: 0 };
        });

        const totalMapped = frameworks.reduce((s, f) => s + f.total, 0);
        const totalFailed = frameworks.reduce((s, f) => s + f.failed, 0);

        return {
            name: modName, total: totalMapped, passed: totalMapped - totalFailed, failed: totalFailed, partial: 0,
            description: `Live assessment of ${modName} compliance based on current scan findings.`,
            frameworks, controls: allViolations.map((v) => ({ framework: `${v.frameworkName} ${v.control}`, description: v.description || '', status: 'Failed', rawControl: v })),
        };
    });

    // ── Framework performance ──
    const fwPerformance = fwNames.map((fwName) => {
        const violations = violatedControls[fwName] || [];
        const fw = frameworksRaw.find((f) => f.key === fwName);
        const total = fw?.control_count ?? 10;
        const failed = violations.length;
        const passed = Math.max(0, total - failed);
        const cat = ['GDPR', 'HIPAA', 'DORA', 'PCI DSS'].includes(fwName) ? 'regulatory' : 'security';
        return { name: fwName, meta: `${total} controls`, cat, total, failed, passed };
    }).sort((a, b) => b.failed - a.failed);

    // ── Heatmap rows ──
    const heatmapRows = fwNames.map((fwName) => {
        const violations = violatedControls[fwName] || [];
        const cells = Object.keys(FINDING_KEYS_BY_MODULE).map((modName) => {
            const keys = FINDING_KEYS_BY_MODULE[modName];
            const modViolations = violations.filter((c) => (c.triggered_by || []).some((t) => keys.includes(t))).length;
            return modViolations;
        });
        return { fw: fwName, cells };
    });

    // ── Remediation priorities ──
    const allControls = [];
    fwNames.forEach((fwName) => {
        (violatedControls[fwName] || []).forEach((c) => {
            allControls.push({ ...c, frameworkName: fwName });
        });
    });
    const controlImpact = {};
    allControls.forEach((c) => {
        const key = c.control;
        if (!controlImpact[key]) controlImpact[key] = { ...c, frameworks: new Set(), modules: new Set() };
        controlImpact[key].frameworks.add(c.frameworkName);
        (c.triggered_by || []).forEach((t) => {
            Object.entries(FINDING_KEYS_BY_MODULE).forEach(([mod, keys]) => { if (keys.includes(t)) controlImpact[key].modules.add(mod); });
        });
    });
    const priorities = Object.values(controlImpact)
        .sort((a, b) => b.frameworks.size - a.frameworks.size || (b.modules.size - a.modules.size))
        .slice(0, 6)
        .map((c, i) => ({
            rank: String(i + 1).padStart(2, '0'),
            title: c.description || `Control ${c.control}`,
            module: Array.from(c.modules)[0] || 'Cross-module',
            meta: `Maps to ${c.frameworks.size} framework${c.frameworks.size > 1 ? 's' : ''}`,
            severity: c.frameworks.size >= 3 ? 'critical' : 'high',
            effort: c.frameworks.size >= 3 ? 'Medium' : 'Low',
            rawControl: c,
        }));

    // ── Priority action buckets ──
    const fixNow = modules.filter((m) => m.failed > 0).sort((a, b) => b.failed - a.failed).slice(0, 3).map((m) => ({
        plainLabel: `${m.name}: ${m.failed} failed control${m.failed === 1 ? '' : 's'} require immediate attention`,
        module: m.name.replace(' Security', '').replace(' Protection', ''),
    }));
    const fixNext = modules.filter((m) => m.failed > 0 && m.failed < 5).slice(0, 3).map((m) => ({
        plainLabel: `Strengthen evidence and remediate partial controls in ${m.name}`,
        module: m.name.replace(' Security', ''),
    }));
    const monitor = [{ plainLabel: 'Controls that recently passed after remediation — verify stability over the next cycle', module: 'All Modules' }];

    return { modules, fwNames, fwPerformance, heatmapRows, priorities, fixNow, fixNext, monitor };
}

/* ------------------------------------------------------------------ */
/*  Investigation SidePanel                                           */
/* ------------------------------------------------------------------ */
const InvestigationPanel = ({ selectedItem, rawPayload, onClose }) => {
    const title = selectedItem?.framework || selectedItem?.module || 'Investigation';
    const description = selectedItem?.description || selectedItem?.plainLabel || 'Detailed review of this control.';
    const rawControl = selectedItem?.rawControl;

    const techEvidence = useMemo(() => {
        if (!selectedItem || !rawPayload || !rawControl?.triggered_by) return [];
        const evidenceBlocks = [];
        try {
            const parsedPayload = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;
            const triggerMapping = {
                spf_: parsedPayload?.spf_check?.data?.result,
                dkim_: parsedPayload?.dkim_check?.data?.result,
                dmarc_: parsedPayload?.dmarc_check?.data?.result,
                legacy_tls: parsedPayload?.ssl_scan?.data?.result,
                weak_cipher: parsedPayload?.ssl_scan?.data?.result,
                mx_: parsedPayload?.mx_records?.data?.result,
                typo_: parsedPayload?.domain_typo?.data,
                darkweb_: parsedPayload?.domain_darkweb?.data,
                unsecure_: parsedPayload?.nmap_confirmed_open?.data,
                missing_security_headers: parsedPayload?.missing_headers,
            };
            rawControl.triggered_by.forEach((trigger) => {
                const matchedKey = Object.keys(triggerMapping).find((k) => trigger.includes(k) || trigger === k);
                if (matchedKey && triggerMapping[matchedKey]) {
                    evidenceBlocks.push({ trigger, data: triggerMapping[matchedKey] });
                }
            });
        } catch (e) {
            console.error('Failed to parse raw payload for evidence generation', e);
        }
        return evidenceBlocks;
    }, [selectedItem, rawControl, rawPayload]);

    return (
        <SidePanel title="Compliance Investigation" subtitle={sanitizeId(title)} onClose={onClose}>
            <div className="p-4 space-y-5">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-start gap-3 mb-4">
                        <div className="p-2 rounded-lg bg-critical-secondary text-critical">
                            <ShieldAlert size={16} />
                        </div>
                        <div>
                            <div className="text-[14px] font-bold text-gray-900">{sanitizeId(title)}</div>
                            <div className="text-[12px] text-gray-600 font-medium leading-relaxed mt-1">{sanitizeId(description)}</div>
                        </div>
                    </div>
                    {selectedItem.status && (
                        <div className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-gray-100">
                            <span className="text-[12px] font-semibold text-gray-500">Status</span>
                            {statusBadge(selectedItem.status)}
                        </div>
                    )}
                </div>

                {rawControl?.triggered_by && (
                    <div>
                        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <TargetIcon size={13} /> Triggered By Findings
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            {rawControl.triggered_by.map((trigger, i) => (
                                <Badge key={i} className="critical" label={sanitizeId(trigger).replace(/_/g, ' ')} />
                            ))}
                        </div>
                    </div>
                )}

                {techEvidence.length > 0 && (
                    <div>
                        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <CheckCircle size={13} /> Remediation & Evidence
                        </h3>
                        <div className="space-y-3">
                            {techEvidence.map((block, i) => {
                                const hasRecommendations = block.data?.recommendations?.length > 0;
                                const hasFindings = block.data?.findings?.length > 0;
                                return (
                                    <div key={i} className="bg-white border border-gray-100 rounded-lg p-3">
                                        <div className="text-xs font-bold text-guardian-navy uppercase mb-2 border-b border-gray-50 pb-2">
                                            Module: {block.trigger.replace(/_/g, ' ')}
                                        </div>
                                        {hasRecommendations && (
                                            <div className="mb-3">
                                                <div className="text-[11px] font-semibold text-gray-500 mb-1">Recommended Fix:</div>
                                                <ul className="list-disc list-inside text-[12px] text-gray-700 space-y-1">
                                                    {block.data.recommendations.map((rec, rIdx) => (
                                                        <li key={rIdx}>{sanitizeId(rec)}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                        <CollapsibleTechDetail label="Raw Audit Log / Telemetry">
                                            <pre className="text-[10px] text-gray-600 bg-gray-50 p-2 rounded border border-gray-200 overflow-x-auto cs-scrollbar-thin">
                                                {sanitizeId(JSON.stringify(hasFindings ? block.data.findings : block.data, null, 2))}
                                            </pre>
                                        </CollapsibleTechDetail>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
            <SidePanel.Footer>
                <button className="flex-1 p-[9px_6px] bg-gray-100 text-gray-700 rounded-lg text-[12px] font-bold hover:bg-gray-200 transition-colors" onClick={onClose}>
                    Close
                </button>
            </SidePanel.Footer>
        </SidePanel>
    );
};

/* ------------------------------------------------------------------ */
/*  Main Page                                                         */
/* ------------------------------------------------------------------ */
function Compliance() {
    const dispatch = useDispatch();
    const { domainId, selectedDomain } = useResolvedDomain();
    const { company } = useSelector((state) => state.company);
    const { report, frameworks: frameworksRaw, loading, error, source } = useSelector((state) => state.compliance);
    const domainName = selectedDomain?.domain || selectedDomain?.name || company?.domain || 'your organization';
    const moduleRecord = useSelector((state) => selectModuleScoring(state, domainId, SCORING_MODULES.compliance));
    const moduleScore = useSelector((state) => selectBackendModuleScore(state, domainId, SCORING_MODULES.compliance));
    const historyRecords = useSelector((state) => selectModuleHistory(state, domainId, SCORING_MODULES.compliance));
    const scoringLoading = useSelector((state) => selectModuleScoringLoading(state, domainId, SCORING_MODULES.compliance));

    const [selectedItem, setSelectedItem] = useState(null);
    const [fwFilter, setFwFilter] = useState('all');

    useEffect(() => {
        if (!domainId) return;
        dispatch(fetchComplianceData(domainId));
        dispatch(fetchModuleScoring({ domainId, moduleName: SCORING_MODULES.compliance }));
    }, [dispatch, domainId]);

    const live = useMemo(() => transformReport(report, frameworksRaw), [report, frameworksRaw]);
    const modulesData = live?.modules ?? [];
    const effectiveScoring = moduleRecord;
    // Backend-only scoring — no synthetic fallbacks
    const rawBackendRisk = moduleScore?.risk ?? moduleScore?.risk_score ?? moduleScore?.score;
    const hasBackendScore = rawBackendRisk != null && Number.isFinite(Number(rawBackendRisk));
    const riskScore = hasBackendScore ? Math.round(Number(rawBackendRisk)) : null;
    const riskLevel = hasBackendScore ? getScoreTier(effectiveScoring, moduleScore) : null;

    const fwList = live?.fwNames ?? [];
    const fwPerformance = live?.fwPerformance ?? [];
    const heatmapRows = live?.heatmapRows ?? [];
    const priorities = live?.priorities ?? [];
    const isLive = !!live;

    const totalFailed = modulesData.reduce((s, m) => s + m.failed, 0);
    const totalPartial = modulesData.reduce((s, m) => s + (m.partial || 0), 0);
    const totalMapped = modulesData.reduce((s, m) => s + m.total, 0);
    const totalPassed = modulesData.reduce((s, m) => s + m.passed, 0);

    const comparisonData = modulesData.map((m) => ({ module: m.name, mapped: m.total, passed: m.passed, failed: m.failed, partial: m.partial || 0, topFramework: m.frameworks?.[0]?.name ?? '—' }));

    const trendData = useMemo(() => {
        // Strictly backend-driven: use raw risk scores directly.
        // No posture = 100 − risk calculations.
        if (!Array.isArray(historyRecords) || historyRecords.length === 0) {
            return [{ month: 'Current', risk: riskScore, peer: null }];
        }
        const sorted = [...historyRecords].sort(
            (a, b) => new Date(a.created_at || a.scored_at || 0) - new Date(b.created_at || b.scored_at || 0)
        );
        return sorted.map((record) => {
            const date = new Date(record.created_at || record.scored_at || '2000-01-01T00:00:00Z');
            const month = date.toLocaleString('default', { month: 'short' });
            const risk = record.module_score?.risk ?? record.risk_score ?? record.overall?.risk_score ?? 0;
            return { month, risk, peer: null };
        });
    }, [historyRecords, riskScore]);

    // Strictly backend-driven: use severity_breakdown from backend if available.
    // No frontend-derived fake severity percentages.
    const failureData = modulesData.map((m) => {
        const breakdown = m.severity_breakdown || {};
        return {
            module: m.name.split(' ')[0],
            critical: breakdown.critical ?? 0,
            medium: breakdown.medium ?? 0,
        };
    });

    const bannerMsg = isLive
        ? (totalFailed > 0
            ? `Action Required. ${totalFailed} compliance controls are currently failing across your profile.`
            : 'Your infrastructure is currently meeting all mapped compliance requirements.')
        : 'Action Required. Several GuardianGaze modules are failing mapped compliance controls. Application Security and Network Security currently contain the highest number of failed controls across your selected frameworks.';

    const filteredFw = fwPerformance.filter((f) => (fwFilter === 'all' ? true : f.cat === fwFilter));

    return (
        <MainContent
            title="Compliance Mapping"
            description={
                <>Mapping findings from all GuardianGaze modules to compliance frameworks for{' '}
                    <strong className="text-gray-700">{domainName}</strong>
                    {isLive && source === 'cache' && (
                        <span className="ml-2 text-[11px] font-normal text-info bg-info-secondary px-1.5 py-0.5 rounded inline-flex items-center gap-1">
                            <Clock size={12} /> Cached {report?.cached_at ? `· ${new Date(report.cached_at).toLocaleDateString()}` : ''}
                        </span>
                    )}
                    {isLive && source === 'api' && (
                        <span className="ml-2 text-[11px] font-normal text-success bg-success-secondary px-1.5 py-0.5 rounded inline-flex items-center gap-1">
                            <Zap size={12} /> Live
                        </span>
                    )}
                    {isLive && source === 'mock' && (
                        <span className="ml-2 text-[11px] font-normal text-medium bg-medium-secondary px-1.5 py-0.5 rounded inline-flex items-center gap-1">
                            <Database size={12} /> Mock
                        </span>
                    )}
                    {error && <span className="ml-2 text-[11px] font-normal text-medium bg-medium-secondary px-1.5 py-0.5 rounded">Showing cached data — API pending</span>}
                </>
            }
            isLoading={loading || scoringLoading}
        >
            {selectedItem && (
                <InvestigationPanel selectedItem={selectedItem} rawPayload={report?.raw_payload || '{}'} onClose={() => setSelectedItem(null)} />
            )}

            <div className="bp-page">
                <div className="bp-content">

                    <InsightBanner severity={riskLevel?.toLowerCase()} message={bannerMsg} />

                    <Tooltip targetId="cm-score-card">
                        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Compliance Posture</p>
                        <div className="space-y-1.5 text-gray-600">
                            <div className="flex justify-between text-xs"><span>Overall Score</span><span className="font-semibold">{riskScore}</span></div>
                            <div className="flex justify-between text-xs"><span>Risk Level</span><span className="font-semibold">{riskLevel}</span></div>
                            <div className="flex justify-between text-xs"><span>Mapped Controls</span><span className="font-semibold">{totalMapped}</span></div>
                            <div className="flex justify-between text-xs"><span>Passed</span><span className="font-semibold text-success">{totalPassed}</span></div>
                            <div className="flex justify-between text-xs"><span>Failed</span><span className="font-semibold text-critical">{totalFailed}</span></div>
                            {totalPartial > 0 && <div className="flex justify-between text-xs"><span>Partial / No Evidence</span><span className="font-semibold text-medium">{totalPartial}</span></div>}
                        </div>
                    </Tooltip>
                    <Tooltip targetId="cm-controls-card">
                        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Controls by Framework</p>
                        <div className="space-y-1.5 text-gray-600">
                            {fwPerformance.map(fw => (
                                <div key={fw.name} className="flex justify-between text-xs">
                                    <span>{fw.name}</span>
                                    <span className="font-semibold">{fw.total} controls</span>
                                </div>
                            ))}
                        </div>
                        <div className="mt-2 pt-2 border-t border-gray-200">
                            <div className="flex justify-between text-xs font-bold text-gray-900"><span>Total Controls</span><span>{totalMapped}</span></div>
                            <div className="flex justify-between text-xs text-gray-600"><span>Frameworks Selected</span><span>{fwList.length}</span></div>
                        </div>
                    </Tooltip>
                    <Tooltip targetId="cm-module-card">
                        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Module Compliance</p>
                        <div className="space-y-1.5 text-gray-600">
                            {modulesData.map(m => (
                                <div key={m.name} className="flex justify-between text-xs">
                                    <span>{m.name}</span>
                                    <span className="font-semibold">{m.passed} passed · {m.failed} failed</span>
                                </div>
                            ))}
                        </div>
                    </Tooltip>
                    <Tooltip targetId="cm-violations-card">
                        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Critical Violations</p>
                        <div className="space-y-1.5 text-gray-600">
                            <div className="flex justify-between text-xs"><span>Failed Controls</span><span className="font-semibold text-critical">{totalFailed}</span></div>
                            {totalPartial > 0 && <div className="flex justify-between text-xs"><span>Partial / No Evidence</span><span className="font-semibold text-medium">{totalPartial}</span></div>}
                            <div className="flex justify-between text-xs"><span>Passed Controls</span><span className="font-semibold text-success">{totalPassed}</span></div>
                        </div>
                        <div className="mt-2 pt-2 border-t border-gray-200">
                            <div className="flex justify-between text-xs font-bold text-gray-900"><span>Risk Level</span><span>{riskLevel}</span></div>
                        </div>
                    </Tooltip>

                    {/* ── Top 4-Card Summary Grid ── */}
                    <div className="bp-summary-grid">
                        <ModuleScoreCard
                            id="cm-score-card"
                            title="Compliance Score"
                            subtitle="Overall compliance posture"
                            infoText="A weighted percentage representing your total adherence across all active regulatory frameworks. Higher scores indicate a stronger compliance posture."
                            isLoading={loading || scoringLoading}
                            score={riskScore}
                            tier={riskLevel}
                            hasScore={hasBackendScore}
                            historyRecords={historyRecords}
                            style={{ cursor: 'help' }}
                        />

                        <DashboardCard
                            id="cm-controls-card"
                            cardIcon={<BookOpen size={18} />}
                            cardIconClass="icon-globe text-primary bg-primary-secondary"
                            title="Total Controls"
                            subtitle="Selected compliance frameworks"
                            infoText="The total number of security controls and regulatory requirements currently being monitored and audited across your infrastructure."
                            style={{ cursor: 'help' }}
                        >
                            <div className="mt-1 space-y-1.5">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-3xl font-extrabold text-gray-800">{totalMapped}</span>
                                    <span className="text-xs text-gray-500">mapped controls</span>
                                </div>
                                <div className="border-t border-gray-100 pt-2 space-y-1">
                                    <div className="flex justify-between text-xs">
                                        <span className="text-gray-500">Frameworks selected</span>
                                        <span className="font-semibold text-gray-800">{fwList.length}</span>
                                    </div>
                                    <div className="flex justify-between text-xs">
                                        <span className="text-gray-500">Controls passed</span>
                                        <span className="font-semibold text-success">{totalPassed}</span>
                                    </div>
                                    <div className="flex justify-between text-xs">
                                        <span className="text-gray-500">Need additional evidence</span>
                                        <span className="font-semibold text-medium">{totalPartial || 0}</span>
                                    </div>
                                </div>
                            </div>
                        </DashboardCard>

                        <DashboardCard
                            id="cm-module-card"
                            cardIcon={<TargetIcon size={18} />}
                            cardIconClass="icon-shield text-primary bg-primary-secondary"
                            title="Module Compliance Overview"
                            subtitle="Passed / Failed controls per module"
                            infoText="The count of individual security requirements that have successfully met the audit criteria and are currently in a 'Compliant' state."
                            style={{ cursor: 'help' }}
                        >
                            <div className="mt-1 space-y-0.5">
                                {modulesData.map((m) => (
                                    <StatusRow
                                        key={m.name}
                                        label={m.name}
                                        ok={m.failed === 0}
                                        warn={m.failed > 0 && m.failed < m.total}
                                        onClick={() => scrollToTarget(`mod-card-${m.name.replace(/\s+/g, '-')}`)}
                                        statusTextOverride={m.failed === 0 ? 'Compliant' : m.failed < m.total ? 'Needs Attention' : 'Action Required'}
                                    />
                                ))}
                            </div>
                        </DashboardCard>

                        <DashboardCard
                            id="cm-violations-card"
                            cardIcon={<FileCheck size={18} />}
                            cardIconClass="icon-shield text-critical bg-critical-secondary"
                            title="Critical Violations"
                            subtitle="Failed · Partial · No Evidence"
                            label={riskLevel}
                            infoText="High-priority compliance failures that pose an immediate risk to regulatory standing and require urgent remediation."
                            style={{ cursor: 'help' }}
                        >
                            <div className="bp-threat-rows mt-1">
                                <CardRow
                                    count={totalFailed}
                                    label="Failed controls"
                                    typeLabel="failed compliance controls"
                                />
                                <CardRow
                                    count={totalPartial}
                                    label="Partially covered controls"
                                    summary={{ total: totalPartial, critical: 0, medium: totalPartial, low: 0 }}
                                    typeLabel="partially covered controls"
                                />
                            </div>
                        </DashboardCard>
                    </div>

                    {/* ── Detailed Masonry ── */}
                    <MasonryGrid>
                        {/* {PriorityActions({
                            fixNow: priorityItems.fixNow,
                            fixNext: priorityItems.fixNext,
                            monitor: priorityItems.monitor,
                            isLoading: loading,
                            onItemClick: (item) => setSelectedItem(item),
                        })} */}

                        {/* ── Posture Trend ── */}
                        <DashboardCard className="h-fit" title="Posture Trend" subtitle="Backend-provided score trajectory" label="Backend" infoText="Visualizes the historical progression of your compliance standing over time, highlighting improvements or regressions in your security posture.">
                            <div className="h-[200px] w-full mt-2">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={trendData} margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
                                        <CartesianGrid stroke="#F3F4F6" strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="month" stroke="#6060A6" fontSize={11} tickLine={false} axisLine={false} />
                                        <YAxis stroke="#6060A6" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
                                        <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E5E7EB' }} labelStyle={{ color: '#374151', fontWeight: 600 }} cursor={{ stroke: '#E5E7EB' }} />
                                        <Line type="monotone" dataKey="risk" stroke={TC.success.DEFAULT} strokeWidth={2} strokeOpacity={0.65} dot={{ r: 3, fill: TC.success.DEFAULT }} activeDot={{ r: 5 }} name="Risk Score" />
                                        <Line type="monotone" dataKey="peer" stroke={TC.info.DEFAULT} strokeWidth={1.5} strokeDasharray="4 4" strokeOpacity={0.65} dot={false} name="Peer median" />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </DashboardCard>

                        {/* ── Failure Breakdown ── */}
                        <DashboardCard className="h-fit" title="Failure Breakdown" subtitle="Where failures concentrate by severity" infoText="Categorizes failed controls by severity and type, allowing you to identify which specific areas are driving non-compliance.">
                            <div className="h-[200px] w-full mt-2">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={failureData} margin={{ top: 5, right: 10, bottom: 0, left: -20 }}>
                                        <CartesianGrid stroke="#F3F4F6" strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="module" stroke="#6060A6" fontSize={11} tickLine={false} axisLine={false} />
                                        <YAxis stroke="#6060A6" fontSize={11} tickLine={false} axisLine={false} />
                                        <ReTooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E5E7EB' }} labelStyle={{ color: '#374151', fontWeight: 600 }} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                                        <Bar dataKey="critical" stackId="a" fill={TC.critical.DEFAULT} fillOpacity={0.65} radius={[0, 0, 0, 0]} name="Critical" />
                                        <Bar dataKey="medium" stackId="a" fill={TC.medium.DEFAULT} fillOpacity={0.65} radius={[3, 3, 0, 0]} name="Medium" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="mt-2 flex items-center gap-4 text-[11px]" style={{ color: '#6060A6' }}>
                                <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-critical" /> Critical</span>
                                <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-medium" /> Medium</span>
                            </div>
                        </DashboardCard>

                        {/* ── Framework Performance ── */}
                        <DashboardCard className="h-fit" title="Framework Performance" subtitle="Compliance score per framework · sorted by attention needed" infoText="Provides a comparative analysis of how well the organization meets the requirements of different regulatory frameworks (e.g., GDPR, NIST, SOC2).">
                            <div className="mt-2 flex flex-wrap gap-1 rounded-lg bg-gray-100 p-0.5">
                                {[
                                    { id: 'all', label: 'All' },
                                    { id: 'regulatory', label: 'Regulatory' },
                                    { id: 'security', label: 'Security' },
                                ].map((t) => (
                                    <button
                                        key={t.id}
                                        onClick={() => setFwFilter(t.id)}
                                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${fwFilter === t.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>
                            <div className="grid grid-cols-[1fr_60px_60px] gap-3 border-b border-gray-100 pb-2 mt-3 text-[11px] font-medium uppercase tracking-wide text-gray-400">
                                <div>Framework</div>
                                <div className="text-right">Passed</div>
                                <div className="text-right">Failed</div>
                            </div>
                            <div className="divide-y divide-gray-100">
                                {filteredFw.length > 0 ? filteredFw.map((f) => (
                                    <div key={f.name} className="grid grid-cols-[1fr_60px_60px] items-center gap-3 py-2.5 transition hover:bg-gray-50/60">
                                        <div>
                                            <div className="text-[13px] font-medium text-gray-900">{f.name}</div>
                                            <div className="mt-0.5 text-[11px] text-gray-400">{f.meta}</div>
                                        </div>
                                        <div className="text-right text-[13px] font-medium tabular-nums text-gray-700">{f.passed}</div>
                                        <div className="text-right text-[13px] font-medium tabular-nums text-critical">{f.failed}</div>
                                    </div>
                                )) : (
                                    <div className="py-4 text-center text-xs text-gray-400 italic">No frameworks currently mapped</div>
                                )}
                            </div>
                        </DashboardCard>

                        {/* ── Coverage Heatmap ── */}
                        <DashboardCard className="h-fit" title="Coverage Heatmap" subtitle="Violation count per framework across security modules" infoText="A high-density visualization showing the breadth of security control monitoring across all integrated assets and environments.">
                            <div className="overflow-x-auto mt-2">
                                <table className="w-full border-separate border-spacing-1 text-[11px]">
                                    <thead>
                                        <tr>
                                            <th className="px-2 py-1 text-left text-[11px] font-medium text-gray-500">Framework</th>
                                            {['Brand', 'Domain', 'App Sec', 'Network'].map((m) => (
                                                <th key={m} className="px-2 py-1 text-center text-[11px] font-medium text-gray-500">{m}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {heatmapRows.length > 0 ? heatmapRows.map((row) => (
                                            <tr key={row.fw}>
                                                <td className="px-1 py-1.5 text-[12px] text-gray-800">{row.fw}</td>
                                                {row.cells.map((v, i) => (
                                                    <td key={i} className={`rounded px-2 py-2 text-center text-[11px] font-medium tabular-nums ${heatColor(v)}`}>
                                                        {v === null ? '—' : `${v}`}
                                                    </td>
                                                ))}
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td colSpan={5} className="py-4 text-center text-xs text-gray-400 italic">Coverage data not available</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            <p className="mt-3 text-[11px] text-gray-400">
                                {totalFailed > 0 ? `${totalFailed} failures are concentrated across modules. Click any cell to investigate.` : 'All modules are currently passing across mapped frameworks.'}
                            </p>
                        </DashboardCard>

                        {/* ── Remediation Priorities ── */}
                        <DashboardCard className="h-fit" title="Remediation Priorities" subtitle="Top failing controls ranked by cross-framework impact" infoText="Identifies the most critical non-compliant controls that, if fixed, would provide the highest increase in overall compliance score.">
                            <div className="divide-y divide-gray-100 mt-2">
                                {priorities.length > 0 ? priorities.map((p) => (
                                    <div key={p.rank} className="grid grid-cols-[28px_1fr_auto] items-start gap-3 py-2.5 transition hover:bg-gray-50/60" >
                                        <div className="pt-0.5 text-[12px] font-medium text-gray-400 tabular-nums">{p.rank}</div>
                                        <div>
                                            <p className="text-[13px] font-medium text-gray-900">{sanitizeId(p.title)}</p>
                                            <p className="mt-0.5 text-[11px] text-gray-500">{p.module} · {p.meta}</p>
                                        </div>
                                        <div className="flex flex-col items-end gap-1">
                                            <Badge className={p.severity} label={p.severity === 'critical' ? 'Critical' : 'High'} />
                                            <span className="text-[10px] text-gray-400">Effort: {p.effort}</span>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="py-4 text-center text-xs text-gray-400 italic">No critical remediation priorities identified</div>
                                )}
                            </div>
                        </DashboardCard>

                        {/* ── Module cards ── */}
                        {modulesData.map((mod) => (
                            <DashboardCard
                                key={mod.name}
                                id={`mod-card-${mod.name.replace(/\s+/g, '-')}`}
                                className={`h-fit mod-card-${mod.name.replace(/\s+/g, '-')}`}
                                title={`${mod.name} module`}
                                subtitle={`${mod.total} total mapped controls`}
                                infoText={mod.description}
                                label={mod.failed === 0 ? 'Safe' : mod.failed <= 2 ? 'Medium' : 'High'}
                            >

                                <div className="grid grid-cols-4 gap-2 py-3 border-b border-gray-100">
                                    <div className="text-center"><div className="text-base font-extrabold text-gray-800">{mod.total}</div><div className="text-[10px] text-gray-400">Mapped</div></div>
                                    <div className="text-center"><div className="text-base font-extrabold text-success">{mod.passed}</div><div className="text-[10px] text-gray-400">Passed</div></div>
                                    <div className="text-center"><div className="text-base font-extrabold text-critical">{mod.failed}</div><div className="text-[10px] text-gray-400">Failed</div></div>
                                    <div className="text-center"><div className="text-base font-extrabold text-medium">{mod.partial || 0}</div><div className="text-[10px] text-gray-400">Partial</div></div>
                                </div>

                                <p className="text-[12px] text-gray-500 mt-2 mb-2 leading-relaxed">{mod.description}</p>

                                <CollapsibleTechDetail label="Technical Details">
                                    <p className="text-[11px] font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Frameworks mapped to this module</p>
                                    <Table header={['Framework', 'Total', 'Passed', 'Failed', 'Partial']} maxHeight="140px">
                                        {mod.frameworks.map((fw, i) => (
                                            <tr key={i}>
                                                <td className="text-xs font-semibold text-primary">{fw.name}</td>
                                                <td className="text-xs">{fw.total}</td>
                                                <td className="text-xs text-success font-semibold">{fw.passed}</td>
                                                <td className="text-xs text-critical font-semibold">{fw.failed}</td>
                                                <td className="text-xs text-medium font-semibold">{fw.partial || 0}</td>
                                            </tr>
                                        ))}
                                    </Table>

                                    <FrameworkAccordion
                                        frameworks={mod.frameworks}
                                        controls={mod.controls}
                                        renderControl={(c, i) => (
                                            <div
                                                key={i}
                                                onClick={() => setSelectedItem(c)}
                                                className="flex items-start justify-between gap-2 p-2 bg-primary-secondary rounded-lg cursor-pointer border border-primary/10 hover:bg-primary/15 hover:border-primary/20 transition-all duration-200"
                                            >
                                                <div className="flex-1 min-w-0">
                                                    <span className="text-[11px] font-semibold text-primary">{sanitizeId(c.rawControl?.control || '')}</span>
                                                    <div className="text-[11px] text-gray-500 mt-0.5 line-clamp-2 leading-relaxed">{sanitizeId(c.description)}</div>
                                                </div>
                                                <div className="shrink-0">{statusBadge(c.status)}</div>
                                            </div>
                                        )}
                                        renderEmpty={() => (
                                            <div className="flex items-center gap-2 p-2 bg-success-secondary rounded-lg border border-success/10">
                                                <CheckCircle size={14} className="text-success" />
                                                <span className="text-xs text-success font-medium">All controls passing</span>
                                            </div>
                                        )}
                                    />
                                </CollapsibleTechDetail>
                            </DashboardCard>
                        ))}

                        {/* ── Audit Readiness ── */}
                        <DashboardCard className="h-fit" title="Audit Readiness" subtitle="Evidence collection status across upcoming audits">
                            <div className="divide-y divide-gray-100 mt-2">
                                {report?.audits?.length > 0 ? report.audits.map((a) => (
                                    <div key={a.name} className="grid grid-cols-[1fr_auto_140px] items-center gap-4 py-3">
                                        <div>
                                            <p className="text-[13px] font-medium text-gray-900">{a.name}</p>
                                            <p className="mt-0.5 text-[11px] text-gray-400">{a.date} · {a.evidence}</p>
                                        </div>
                                        <Badge className={a.tone} label={a.status} />
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                                            <div className={`h-full rounded-full ${toneMap[a.tone].bar}`} style={{ width: `${a.pct}%` }} />
                                        </div>
                                    </div>
                                )) : (
                                    <p className="text-center text-xs text-gray-400 italic py-4">No upcoming audits scheduled. Enable audit tracking in settings.</p>
                                )}
                            </div>
                        </DashboardCard>

                        {/* ── Module Comparison ── */}
                        <DashboardCard className="h-fit" title="Module Comparison" subtitle="Compares all modules side by side" infoText="Compliance risk is calculated from the number and weight of failed controls across selected frameworks.">
                            <Table header={['Module', 'Mapped', 'Passed', 'Failed', 'Partial', 'Top Framework']}>
                                {comparisonData.map((row, i) => (
                                    <tr key={i} className="tr-hover">
                                        <td className="text-xs font-semibold text-gray-800">{row.module}</td>
                                        <td className="text-xs">{row.mapped}</td>
                                        <td className="text-xs text-success font-semibold">{row.passed}</td>
                                        <td className="text-xs text-critical font-semibold">{row.failed}</td>
                                        <td className="text-xs text-medium font-semibold">{row.partial}</td>
                                        <td className="text-xs text-gray-600">{row.topFramework}</td>
                                    </tr>
                                ))}
                            </Table>
                        </DashboardCard>
                    </MasonryGrid>

                </div>
            </div>
        </MainContent>
    );
}

export default Compliance;

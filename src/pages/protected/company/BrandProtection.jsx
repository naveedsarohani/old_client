import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';

import useResolvedDomain from '../../../hooks/useResolvedDomain';
import { ClockIcon, GlobeIcon, ShieldIcon } from '../../../components/common/Icons';
import MainContent from '../../../components/app/MainContent';
import DashboardCard from '../../../components/common/DashboardCard';
import Badge from '../../../components/common/Badge';
import ScoreBar from '../../../components/brand/ScoreBar';
import { maskEmail, scrollToTarget } from '../../../utils/helpers';
import DomainInvestigationSidePanel from '../../../components/brand/DomainInvestigationSidePanel';
import ExposedCredentialsModal from '../../../components/brand/ExposedCredentialsModal';
import RecommendedActionsModal from '../../../components/brand/RecommendedActionsModal';
import Table from '../../../components/common/Table';
import { fetchDomainDetails, fetchDomainTypo, fetchWhoisLookup, fetchDomainGeneration, fetchDarkWeb, fetchDomainAbuse } from '../../../features/brandSlice';
import {
  fetchModuleScoring, SCORING_MODULES,
  selectModuleScoring, selectModuleScoringLoading, selectModuleHistory, selectModuleFindings,
  selectModuleRiskScore, selectModuleTier, selectModuleTrend,
} from '../../../features/scoringSlice';
import { DOMAIN_EXPIRY_BAR_STYLES, RISK_ICON_STYLES } from '../../../utils/contants';
import ExposedCredentialsSidePanel from '../../../components/brand/ExposedCredentialsSidePanel';
import IPReputationSidePanel from '../../../components/brand/IPReputationSidePanel';
import { domainSslScan } from '../../../features/domainSlice';
import CardRow from '../../../components/brand/CardRow';
import StatBadge from '../../../components/brand/StatBadge';
import TableSummary from '../../../components/brand/TableSumary';
import { Eye, Users, Database, AlertTriangle as AlertTriangleIcon } from 'lucide-react';

// New progressive-disclosure components
import InsightBanner from '../../../components/common/InsightBanner';
import PriorityActions from '../../../components/common/PriorityActions';
import StatusExplainer from '../../../components/common/StatusExplainer';
import MasonryGrid from '../../../components/common/MasonryGrid';
import { generateBrandInsight, getBrandOverallSeverity, generateBrandPriorityItems } from '../../../utils/insightGenerator';
import { getFindingBreakdown, getScoreTier } from '../../../utils/scoring';
import ModuleScoreCard from '../../../components/scoring/ModuleScoreCard';

// ─── Score Breakdown Tooltip ────────────────────────────────────────────────────
// Appears at mouse position when hovering the Brand Risk Score card.
// Colors each +pts value by contribution size so "+10 pts" never looks alarming
// when the overall score is still Low.
const ptsTextClass = (pts) =>
    pts >= 30 ? 'text-critical'
        : pts >= 15 ? 'text-medium'
            : 'text-success';

const ptsBgClass = (pts) =>
    pts >= 30 ? 'bg-critical'
        : pts >= 15 ? 'bg-medium'
            : 'bg-success';

const ScoreTooltip = ({ pos, breakdown, score }) => {
    if (!pos) return null;

    return (
        <div
            className="fixed z-[9999] bg-white border border-gray-200 rounded-xl shadow-xl p-4 min-w-[300px] max-w-[350px] pointer-events-none"
            style={{ top: pos.y + 16, left: pos.x + 16 }}
        >
            <div className="flex justify-between items-center mb-3 pb-2 border-b border-gray-100">
                <span className="text-[12px] font-semibold text-gray-700">Risk Score Breakdown</span>
                <span className="text-[13px] font-bold text-gray-900">{score} <span className="text-[10px] font-normal text-gray-400">/ 100</span></span>
            </div>

            {breakdown.length === 0 ? (
                <p className="text-[11px] text-success font-medium py-1">No threats detected — score is 0</p>
            ) : (
                <ul className="space-y-[10px]">
                    {breakdown.map((item, i) => (
                        <li key={i}>
                            <div className="flex justify-between items-start gap-2 text-[11px] mb-[3px]">
                                <span className="text-gray-600 flex-1 leading-relaxed">{item.label}</span>
                                <span className={`font-bold shrink-0 ${ptsTextClass(item.points)}`}>
                                    {item.points}/100
                                </span>
                            </div>
                            <div className="h-[3px] bg-gray-100 rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full ${ptsBgClass(item.points)}`}
                                    style={{ width: `${Math.min(item.points, 100)}%` }}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <div className="mt-4 pt-3 border-t border-gray-100">
                <p className="text-[9px] text-gray-400 mb-1 font-medium uppercase tracking-wide">Risk thresholds</p>
                <div className="relative h-[5px] rounded-full overflow-hidden flex">
                    <div className="bg-success" style={{ width: '1%' }} />
                    <div className="bg-low" style={{ width: '29%' }} />
                    <div className="bg-medium" style={{ width: '20%' }} />
                    <div className="bg-critical" style={{ width: '50%' }} />
                </div>
                <div className="relative h-[10px]">
                    <div
                        className="absolute top-0 w-[2px] h-[8px] rounded-full bg-gray-800"
                        style={{ left: `${Math.min(score, 99)}%`, transform: 'translateX(-50%)' }}
                    />
                </div>
                <div className="flex justify-between text-[9px] text-gray-400 mt-[-2px]">
                    <span>Safe</span>
                    <span>Low (&arr;30)</span>
                    <span>Med (30-50)</span>
                    <span>High (&arr;50)</span>
                </div>
            </div>
        </div>
    );
};

// ─── Section Explainer (inline plain-language note above tables) ─────────────
const SectionNote = ({ icon, text }) => (
    <div className="flex items-start gap-3 px-4 py-3.5 mb-3 bg-info-secondary rounded-lg border border-info/10">
        {icon}
        <p className="text-[13px] text-info leading-relaxed m-0">{text}</p>
    </div>
);

// ─── Dark Web Summary Chips ─────────────────────────────────────────────────
const SummaryChip = ({ icon, label, value, colorClass = 'text-gray-700' }) => (
    <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-info-secondary rounded-lg border border-info/10">
        {icon}
        <span className="text-xs text-info font-medium">{label}</span>
        <span className={`text-[13px] font-bold ${colorClass}`}>{value}</span>
    </div>
);

function BrandProtection() {
    const dispatch = useDispatch();
    // Centralized selected domain — single source of truth (Header switcher)
    const { domainId, selectedDomain } = useResolvedDomain();

    const {
        loadingDetails, loadingTypo, loadingGeneration, loadingDarkWeb, loadingAbuse,
        summary, impersonations, fakeDomains, ipList, darkWeb,
        expiryRiskLevel,
        impersonationsSummary, fakeDomainsSummary
    } = useSelector((state) => state.brand);
    const { loading } = useSelector((state) => state.company);
    const moduleRecord = useSelector((state) => selectModuleScoring(state, domainId, SCORING_MODULES.brand));
    const historyRecords = useSelector((state) => selectModuleHistory(state, domainId, SCORING_MODULES.brand));
    const moduleFindings = useSelector((state) => selectModuleFindings(state, domainId, SCORING_MODULES.brand));
    const scoringLoading = useSelector((state) => selectModuleScoringLoading(state, domainId, SCORING_MODULES.brand));
    
    // ── Backend-driven scoring (100% from backend, no calculations) ────────
    const riskScore = useSelector((state) => selectModuleRiskScore(state, domainId, SCORING_MODULES.brand));
    const moduleTier = useSelector((state) => selectModuleTier(state, domainId, SCORING_MODULES.brand));
    const moduleTrend = useSelector((state) => selectModuleTrend(state, domainId, SCORING_MODULES.brand));

    const [selectedRow, setSelectedRow] = useState(null);
    const [showRecommendations, setShowRecommendations] = useState(false);
    const [showCredentials, setShowCredentials] = useState(false);
    const [selectedCredential, setSelectedCredential] = useState(null);
    const [selectedIP, setSelectedIP] = useState(null);
    const [scoreTooltipPos, setScoreTooltipPos] = useState(null);

    // ── Page-level data loading (cache-aware via loadedDomainId / condition guards) ─
    useEffect(() => {
        if (!domainId) return;
        dispatch(fetchDomainDetails(domainId));
        dispatch(fetchDomainTypo(domainId));
        dispatch(fetchWhoisLookup(domainId));
        dispatch(fetchDomainGeneration(domainId));
        dispatch(fetchDarkWeb(domainId));
        dispatch(fetchDomainAbuse(domainId));
        dispatch(domainSslScan(domainId));
        dispatch(fetchModuleScoring({ domainId, moduleName: SCORING_MODULES.brand }));
    }, [dispatch, domainId]);

    const domainExpiryBar = DOMAIN_EXPIRY_BAR_STYLES.find(config => (summary?.daysLeft ?? Infinity) < config.max);
    const clockIconStyle = RISK_ICON_STYLES[expiryRiskLevel] || RISK_ICON_STYLES.Safe;
    const uniqueSources = [...new Set(darkWeb.map(item => item.source))].length;

    const togglePanel = (row = null) => {
        setSelectedRow(row);
        setShowRecommendations(false);
    };

    // ─── Progressive disclosure data ─────────────────────────────────────────
    const anyLoading = loadingDetails || loadingTypo || loadingGeneration || loadingDarkWeb || loadingAbuse;
    const effectiveScoring = moduleRecord;

    // ── Backend-only scoring (NO frontend calculations) ──────────────────────
    const hasBackendScore = riskScore > 0 || riskScore === 0;
    const overallRiskLevel = moduleTier || 'Unavailable';
    const scoreBreakdown = getFindingBreakdown(moduleFindings);
    const insightMessage = generateBrandInsight({ riskScore, darkWeb, impersonations, fakeDomains, summary });
    const overallSeverity = getBrandOverallSeverity({ riskScore, darkWeb });
    const brandPriorityItems = generateBrandPriorityItems({ riskScore, darkWeb, impersonations, fakeDomains, summary, ipList });

    // Domain expiry status
    const expiryIsSafe = (summary?.daysLeft ?? Infinity) > 365;


    return (
        <MainContent
            title="Brand Protection"
            description={<>Monitoring: <strong className="text-gray-700">{selectedDomain?.domain ?? summary?.domain ?? '…'}</strong></>}
            isLoading={loading}
        >
            {selectedRow && (
                <DomainInvestigationSidePanel row={selectedRow} onClose={() => togglePanel()} onRecommendations={() => setShowRecommendations(true)} />
            )}

            {showRecommendations && selectedRow && (
                <RecommendedActionsModal row={selectedRow} onClose={() => setShowRecommendations(false)} />
            )}

            {showCredentials && (
                <ExposedCredentialsModal onClose={() => setShowCredentials(false)} credentials={darkWeb} total={darkWeb.length} />
            )}

            {selectedCredential && (
                <ExposedCredentialsSidePanel row={selectedCredential} onClose={() => setSelectedCredential(null)} />
            )}

            {selectedIP && (
                <IPReputationSidePanel row={selectedIP} onClose={() => setSelectedIP(null)} />
            )}

            <ScoreTooltip pos={scoreTooltipPos} breakdown={scoreBreakdown} score={riskScore || 0} />

            <div className="bp-page">
                <div className="bp-content">

                    {/* ── At a Glance Insight Banner ── */}
                    <InsightBanner
                        message={insightMessage}
                        severity={overallSeverity}
                        isLoading={anyLoading}
                    />

                    <div className="bp-summary-grid">
                        <ModuleScoreCard
                            title="Risk Score"
                            subtitle="Your brand risk score"
                            infoText="An overall risk score composed of leaked credentials, dark web exposure, and potential lookalike domains impersonating your brand."
                            isLoading={loadingDetails || scoringLoading}
                            score={riskScore}
                            tier={overallRiskLevel}
                            hasScore={hasBackendScore && riskScore > 0}
                            historyRecords={historyRecords}
                            style={{ cursor: 'help' }}
                            onMouseMove={(e) => setScoreTooltipPos({ x: e.clientX, y: e.clientY })}
                            onMouseLeave={() => setScoreTooltipPos(null)}
                        />

                        <DashboardCard
                            cardIcon={<GlobeIcon />}
                            cardIconClass='icon-globe'
                            title='Domain Threats'
                            subtitle='Impersonations & Fake Domains'
                            infoText="Identifies lookalike domains and potential typosquats that could be used by attackers to impersonate your brand in phishing campaigns."
                            isLoading={loadingTypo || loadingGeneration}
                        >
                            <div className="bp-threat-rows">
                                <CardRow
                                    count={impersonations.length + fakeDomains.length}
                                    label="Total Suspicious Domains"
                                    summary={{
                                        total: (impersonationsSummary?.total ?? 0) + (fakeDomainsSummary?.total ?? 0),
                                        critical: (impersonationsSummary?.critical ?? 0) + (fakeDomainsSummary?.critical ?? 0),
                                        medium: (impersonationsSummary?.medium ?? 0) + (fakeDomainsSummary?.medium ?? 0),
                                        low: (impersonationsSummary?.low ?? 0) + (fakeDomainsSummary?.low ?? 0),
                                    }}
                                    typeLabel="suspicious domains"
                                />

                                <div className="flex gap-4 mt-1">
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-sm font-bold text-gray-800">{impersonations.length}</span>
                                        <span className="text-[13px] text-info">Impersonations</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-sm font-bold text-gray-800">{fakeDomains.length}</span>
                                        <span className="text-[13px] text-info">Fake Domains</span>
                                    </div>
                                </div>
                            </div>
                            {/* {renderInfoLine(threatAction, "No actionable impersonations found.")} */}
                        </DashboardCard>

                        <DashboardCard
                            cardIcon={<span style={clockIconStyle} className="bp-icon"><ClockIcon /></span>}
                            title='Domain Expiry'
                            subtitle={summary?.domain}
                            label={summary?.daysLeft != null ? expiryRiskLevel : false}
                            infoText="Tracks the registration status of your primary domain to prevent accidental expiration and potential takeover by malicious actors."
                            isLoading={loadingDetails}
                        >
                            {/* Compressed view when safe */}
                            {expiryIsSafe ? (
                                <div className="mt-2">
                                    <CardRow
                                        count={summary?.daysLeft ?? 0}
                                        label="Days to expiry"
                                        className='mb-2'
                                        badge={false}
                                    />
                                </div>
                            ) : (
                                <>
                                    <CardRow
                                        count={summary?.daysLeft ?? 0}
                                        label="Days to expiry"
                                        className='mb-4 mt-2'
                                        badge={false}
                                    />

                                    <div className="bp-bar-row">
                                        <span className="bp-bar-label" style={{ background: domainExpiryBar?.color }}>{domainExpiryBar?.label}</span>
                                        <div className="bp-bar-track">
                                            <div className="bp-bar-fill" style={{ width: `${domainExpiryBar?.width}%`, background: domainExpiryBar?.color }} />
                                        </div>
                                    </div>
                                </>
                            )}
                            {/* {renderInfoLine(expiryAction, "Domain is secured.")} */}
                        </DashboardCard>

                        <DashboardCard
                            cardIcon={<ShieldIcon />}
                            cardIconClass='icon-shield'
                            title='Dark Web Exposure'
                            subtitle='Company data found in breach datasets'
                            label={darkWeb.length > 5 ? 'Critical' : darkWeb.length > 0 ? 'Moderate' : 'Safe'}
                            infoText="Monitors underground markets and breached databases for leaked employee credentials or sensitive data tied to your domain."
                            onClick={() => scrollToTarget('target-credentials-card')}
                            cursorPointer
                            isLoading={loadingDarkWeb}
                        >
                            <div className="bp-threat-rows">
                                <CardRow
                                    count={darkWeb.length}
                                    label="Leaked Credentials"
                                    badge={false}
                                />

                                <CardRow
                                    count={uniqueSources}
                                    label="Unique Sources (Breaches)"
                                    badge={false}
                                />
                            </div>

                            {/* CTA for non-technical users */}
                            {/* {darkWeb.length > 0 && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); setShowCredentials(true); }}
                                    className="w-full mt-2 px-4 py-3 bg-primary text-white rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer border-none"
                                >
                                    <Eye size={16} className="inline mr-2 mb-0.5" />
                                    Review Affected Accounts
                                </button>
                            )} */}
                            {/* {renderInfoLine(darkWebAction, "No actionable credential leaks found.")} */}
                        </DashboardCard>
                    </div>

                    <MasonryGrid>
                        {/* ── Priority Actions: Fix Now / Fix Next / Monitor ── */}
                        {PriorityActions({
                            fixNow: brandPriorityItems.fixNow,
                            fixNext: brandPriorityItems.fixNext,
                            monitor: brandPriorityItems.monitor,
                            onItemClick: (item) => item.scrollTarget && scrollToTarget(item.scrollTarget),
                            isLoading: anyLoading
                        })}

                        <DashboardCard
                            cardIcon={<GlobeIcon />}
                            cardIconClass='icon-globe'
                            title='Domain Threats'
                            infoText="Fake and brand-impersonating domains misuse your brand name or resemble your real domain to appear trustworthy and deceive users."
                            className="target-domain-threats-card"
                            textLabel={<TableSummary summary={{
                                total: (impersonationsSummary?.total ?? 0) + (fakeDomainsSummary?.total ?? 0),
                                critical: (impersonationsSummary?.critical ?? 0) + (fakeDomainsSummary?.critical ?? 0),
                                medium: (impersonationsSummary?.medium ?? 0) + (fakeDomainsSummary?.medium ?? 0),
                                low: (impersonationsSummary?.low ?? 0) + (fakeDomainsSummary?.low ?? 0),
                            }} />}
                            isLoading={loadingTypo || loadingGeneration}
                        >
                            {/* {(impersonations.length + fakeDomains.length) > 0 ? (
                                <StatusExplainer
                                    status={`${impersonations.length + fakeDomains.length} suspicious domain${impersonations.length + fakeDomains.length !== 1 ? 's' : ''} detected`}
                                    impact="These domains mimic your brand and could trick customers or employees into visiting fake websites, entering passwords, or handing over payment details."
                                    nextStep="Registered domains with high or critical risk should be investigated for takedown via your legal team or a brand protection service."
                                    urgent={(impersonations.filter(r => ['critical', 'high'].includes(r.risk?.toLowerCase()) && r.status === 'registered').length + fakeDomains.filter(r => ['critical', 'high'].includes(r.risk?.toLowerCase()) && r.status === 'registered').length) > 0}
                                />
                            ) : (
                                <SectionNote
                                    icon={<AlertTriangleIcon size={16} className="text-medium shrink-0 mt-0.5" />}
                                    text="Domains that look similar to yours or imitate your brand. These could trick customers or employees into visiting malicious websites."
                                />
                            )} */}

                            <Table header={["Domain", "Type", "Domain State", "Registered", "Risk Level"]} maxHeight={'280px'}>
                                {[
                                    ...impersonations
                                        .filter(x => x?.domain?.toLowerCase() !== summary?.domain?.toLowerCase())
                                        .map(r => ({ ...r, _type: 'impersonation', _date: r.firstSeen })),
                                    ...fakeDomains
                                        .filter(x => x?.domain?.toLowerCase() !== summary?.domain?.toLowerCase())
                                        .map(r => ({ ...r, _type: 'fake', _date: r.registrationDate })),
                                ]
                                    .sort((a, b) => {
                                        const order = { critical: 0, high: 1, medium: 2, low: 3, safe: 4 };
                                        return (order[a.risk?.toLowerCase()] ?? 5) - (order[b.risk?.toLowerCase()] ?? 5);
                                    })
                                    .map((row, i) => {
                                        const isDisabled = row.status !== 'registered';
                                        return (
                                            <tr key={i} className={isDisabled ? 'tr-disabled' : 'tr-hover'} onClick={() => !isDisabled && togglePanel({ type: row._type, ...row })}>
                                                <td><span className="bp-domain-pill">{row.domain}</span></td>
                                                <td>
                                                    <Badge
                                                        className={row._type === 'impersonation' ? 'primary' : 'medium'}
                                                        label={row._type === 'impersonation' ? 'Lookalike' : 'Fake TLD'}
                                                    />
                                                </td>
                                                <td>
                                                    <StatBadge
                                                        domainState={row.domainState}
                                                        domainRisk={row.domainRisk}
                                                        domainStateNote={row.domainStateNote}
                                                    />
                                                </td>
                                                <td className="text-[11px] text-gray-500">{row._date || '—'}</td>
                                                <td><Badge label={row.risk} tooltip={row.domainStateNote} /></td>
                                            </tr>
                                        );
                                    })}
                            </Table>
                        </DashboardCard>

                        <DashboardCard
                            title='IP Reputation Panel'
                            infoText="Checks the servers hosting the suspicious domains against criminal blocklists. High abuse scores mean the IP is actively involved in malware or phishing."
                            isLoading={loadingAbuse}
                            className="target-ip-card"
                        >
                            {/* Plain language explanation */}
                            {/* <SectionNote
                                icon={<Database size={16} className="text-info shrink-0 mt-0.5" />}
                                text="Suspicious domains hosted on risky infrastructure may indicate phishing or abuse potential. Higher abuse scores suggest more reported malicious activity."
                            /> */}

                            <Table header={["IP Address", "Abuse Confidence (0% = Clean, 100% = Malicious)", "Primary Threats"]} maxHeight={null}>
                                {ipList?.map((row, i) => (
                                    <tr
                                        key={row.id || i}
                                        className="tr-hover cursor-pointer"
                                        onClick={() => setSelectedIP(row)}
                                        title={`Last Reported: ${row.lastReportedAt || 'N/A'}`} // Simple native tooltip
                                    >
                                        <td><span className="bp-domain-pill">{row.ip || row.ipAddress}</span></td>
                                        <td>
                                            {(() => {
                                                const score = row.abuseConfidenceScore ?? row.abuse_confidence_score ?? 0;
                                                const isHigh = score > 50;
                                                const isMed  = score > 20;
                                                return (
                                                    <div className="flex flex-col gap-1 min-w-[120px]">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className={`text-xs font-bold ${isHigh ? 'text-critical' : isMed ? 'text-medium' : 'text-success'}`}>
                                                                {score}%
                                                            </span>
                                                            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                                                isHigh ? 'bg-critical-secondary text-critical'
                                                                : isMed ? 'bg-medium-secondary text-medium'
                                                                : 'bg-success-secondary text-success'
                                                            }`}>
                                                                {isHigh ? 'High Risk' : isMed ? 'Suspicious' : 'Clean'}
                                                            </span>
                                                        </div>
                                                        <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full transition-all duration-500 ${isHigh ? 'bg-critical' : isMed ? 'bg-medium' : 'bg-success'}`}
                                                                style={{ width: `${score}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </td>
                                        <td className="text-[11px] text-gray-600 italic">
                                            {/* Mapping the REASON field from your specific API response */}
                                            {(row.REASON || row.reasons)?.length > 0
                                                ? `${(row.REASON || row.reasons).slice(0, 2).join(', ')}...`
                                                : "No specific threats reported"}
                                        </td>
                                    </tr>
                                ))}
                            </Table>
                        </DashboardCard>

                        <DashboardCard
                            cardIcon={<ShieldIcon />}
                            cardIconClass='icon-shield'
                            title='Dark Web Credentials'
                            infoText="A secure breakdown of exact employee email addresses discovered in recent third-party database breaches. Passwords for these accounts may be compromised."
                            className="target-credentials-card"
                            textLabel={`${darkWeb.length} Leaked Credentials`}
                            isLoading={loadingDarkWeb}
                        >
                            {/* Summary chips above table */}
                            {/* {darkWeb.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-3">
                                    <SummaryChip
                                        icon={<Users size={15} className="text-primary" />}
                                        label="Affected"
                                        value={`${darkWeb.length} users`}
                                        colorClass="text-critical"
                                    />
                                    <SummaryChip
                                        icon={<Database size={15} className="text-primary" />}
                                        label="Sources"
                                        value={uniqueSources}
                                        colorClass="text-high"
                                    />
                                    <SummaryChip
                                        icon={<AlertTriangleIcon size={15} className="text-critical" />}
                                        label="Risk"
                                        value={darkWeb.length > 10 ? 'Critical' : darkWeb.length > 5 ? 'High' : 'Medium'}
                                        colorClass={darkWeb.length > 10 ? 'text-critical' : darkWeb.length > 5 ? 'text-high' : 'text-medium'}
                                    />
                                </div>
                            )} */}
                            <Table header={["Email", "Breach Source", "Risk"]} maxHeight={280}>
                                {darkWeb?.map((row, i) => (
                                    <tr
                                        key={i}
                                        className="tr-hover cursor-pointer"
                                        onClick={() => setSelectedCredential(row)}
                                    >
                                        <td>{maskEmail(row.email)}</td>
                                        <td>{row.source}</td>
                                        <td>
                                            <Badge label={row.risk} tooltip={`Severity reported by breach source: ${row.source}`} />
                                        </td>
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

export default BrandProtection;

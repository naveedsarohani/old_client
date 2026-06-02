import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';

import useResolvedDomain from '../../../hooks/useResolvedDomain';
import MainContent from '../../../components/app/MainContent';
import DashboardCard from '../../../components/common/DashboardCard';
import DashboardCardSection from '../../../components/common/DashboardCardSection';
import Badge from '../../../components/common/Badge';
import Table from '../../../components/common/Table';
import ScoreBar from '../../../components/brand/ScoreBar';
import CardRow from '../../../components/brand/CardRow';
import PriorityActions from '../../../components/common/PriorityActions';
import InsightBanner from '../../../components/common/InsightBanner';
import CollapsibleTechDetail from '../../../components/common/CollapsibleTechDetail';
import StatusRow from '../../../components/common/StatusRow';
import { scrollToTarget } from '../../../utils/helpers';
import {
    selectNetworkByDomain, selectNetworkData, selectNetworkLoading,
    selectNetworkScanStatus, selectNetworkRawData,
    startNetworkScan, pollNetworkJob,
} from '../../../features/networkSlice';
import { fetchModuleScoring, SCORING_MODULES, selectModuleScoring, selectModuleScoringLoading, selectModuleHistory, selectModuleFindings, selectModuleRiskScore, selectModuleTier, selectModuleTrend } from '../../../features/scoringSlice';
import { generateNetworkInsight, generateNetworkPriorityItems, getNetworkOverallSeverity } from '../../../utils/insightGenerator';
import { sanitizeRawData } from '../../../utils/networkUtils';

import NetworkFindingSidePanel from '../../../components/network/NetworkFindingSidePanel';
import NetworkScoreTooltip from '../../../components/network/NetworkScoreTooltip';
import NetworkExposureTooltip from '../../../components/network/NetworkExposureTooltip';
import NetworkServicesVulnsTooltip from '../../../components/network/NetworkServicesVulnsTooltip';
import NetworkIssuesTooltip from '../../../components/network/NetworkIssuesTooltip';
import PortDistributionChart from '../../../components/network/PortDistributionChart';
import { getFindingBreakdown, getScoreTier } from '../../../utils/scoring';
import ModuleScoreCard from '../../../components/scoring/ModuleScoreCard';

import { Server, ShieldAlert, FileText, Lock, Clock } from 'lucide-react';

// ─── Side-panel item normalizers ──────────────────────────────────────────────

const toHostItem = (row) => ({
    title:    row.host,
    subtitle: `${row.org || 'Unknown Org'} · ${(row.hostnames || []).join(', ') || 'No hostnames'}`,
    severity: (row.highRiskServices ?? 0) > 2 ? 'critical' : (row.highRiskServices ?? 0) > 0 ? 'high' : 'info',
    details: [
        { label: 'Status',             value: row.status },
        { label: 'Open Ports',         value: row.openPorts },
        { label: 'High-Risk Services', value: row.highRiskServices },
        { label: 'Organisation',       value: row.org },
    ],
    description:    row.topFinding || 'No additional findings reported for this host.',
    recommendation: (row.highRiskServices ?? 0) > 0
        ? 'Restrict access to exposed services using firewall rules. Only allow necessary ports from trusted IP ranges.'
        : 'Continue monitoring this host for changes in its exposure surface.',
});

const toCveItem = (row) => ({
    title:    row.id,
    subtitle: `Affects: ${row.service}`,
    severity: row.severity,
    details: [
        { label: 'Affected',          value: row.affected },
        { label: 'Exploit Relevance', value: row.exploitRelevance },
    ],
    description:    `This known vulnerability (${row.id}) was matched to the ${row.service} service running on your network. Severity: ${row.severity}.`,
    recommendation: 'Apply the vendor-supplied patch or upgrade the affected service immediately. Restrict network access until remediated.',
});

const toServiceItem = (row) => ({
    title:    row.name,
    subtitle: `Port ${row.port} · ${row.protocol}`,
    severity: row.riskLevel || (row.outdated ? 'medium' : 'info'),
    details: [
        { label: 'Port',       value: row.port },
        { label: 'Version',    value: row.version },
        { label: 'Protocol',   value: row.protocol },
        { label: 'Host Count', value: row.count },
        { label: 'Outdated',   value: row.outdated ? 'Yes' : 'No' },
    ],
    description: row.outdated
        ? `${row.name} version ${row.version} is running an outdated release that may contain publicly known vulnerabilities.`
        : `${row.name} (port ${row.port}) was detected on ${row.count} host(s).`,
    recommendation: row.outdated
        ? `Update ${row.name} to the latest stable release. Check vendor advisories for patch details.`
        : null,
});

const toLegacyItem = (row) => ({
    title:    row.example,
    subtitle: 'Legacy / Risky Protocol',
    severity: row.severity,
    details:  [{ label: 'Affected Systems', value: row.affected }],
    description:    `${row.example} is an unencrypted or obsolete protocol vulnerable to credential interception, man-in-the-middle attacks, and replay attacks.`,
    recommendation: `Disable ${row.example} across all systems. Replace with a modern encrypted alternative — SSH for Telnet, SFTP/SCP for FTP, SMBv3 for SMBv1.`,
});

const toMisconfigItem = (item) => ({
    title:    item.title,
    subtitle: 'Network Misconfiguration',
    severity: 'medium',
    details:  [],
    description:    item.desc,
    recommendation: 'Review and remediate this configuration gap as part of your network hardening baseline.',
});

const toExposureItem = (item) => ({
    title:    item.name,
    subtitle: 'Unexpected Internet-Facing Exposure',
    severity: 'high',
    details:  [{ label: 'Examples', value: item.examples }],
    description:    `${item.name} services (${item.examples}) appear to be directly reachable from the internet, which is typically unintended and increases breach risk.`,
    recommendation: `Place ${item.name} services behind a firewall or VPN. They should never be accessible from public IP addresses.`,
});

const sevClass = (sev) => {
    const s = sev?.toLowerCase();
    if (s === 'critical') return 'critical';
    if (s === 'high')     return 'high';
    if (s === 'medium')   return 'medium';
    return 'info';
};

// ─────────────────────────────────────────────────────────────────────────────

function NetworkSecurity() {
    const dispatch = useDispatch();
    // Centralized selected domain — single source of truth (Header switcher)
    const { domainId, selectedDomain } = useResolvedDomain();

    const { loading: companyLoading } = useSelector((state) => state.company);
    const networkDomain = useSelector((state) => selectNetworkByDomain(state, domainId));
    const data      = useSelector((state) => selectNetworkData(state, domainId));
    const loading   = useSelector((state) => selectNetworkLoading(state, domainId));
    const scanStatus = useSelector((state) => selectNetworkScanStatus(state, domainId));
    const rawData   = useSelector((state) => selectNetworkRawData(state, domainId));
    const moduleRecord = useSelector((state) => selectModuleScoring(state, domainId, SCORING_MODULES.network));
    const historyRecords = useSelector((state) => selectModuleHistory(state, domainId, SCORING_MODULES.network));
    const moduleFindings = useSelector((state) => selectModuleFindings(state, domainId, SCORING_MODULES.network));
    const scoringLoading = useSelector((state) => selectModuleScoringLoading(state, domainId, SCORING_MODULES.network));
    
    // ── Backend-driven scoring (100% from backend, no calculations) ────────
    const riskScore = useSelector((state) => selectModuleRiskScore(state, domainId, SCORING_MODULES.network));
    const moduleTier = useSelector((state) => selectModuleTier(state, domainId, SCORING_MODULES.network));
    const moduleTrend = useSelector((state) => selectModuleTrend(state, domainId, SCORING_MODULES.network));

    const [selectedItem, setSelectedItem] = useState(null);

    // ── Page-level data loading (cache-aware via startNetworkScan condition guard) ─
    useEffect(() => {
        if (!domainId) return;
        dispatch(startNetworkScan(domainId));
        dispatch(fetchModuleScoring({ domainId, moduleName: SCORING_MODULES.network }));
    }, [dispatch, domainId]);

    // ── Poll until scan reaches a terminal state ───────────────────────────
    const networkJobId = networkDomain?.jobId ?? null;
    const networkStatus = networkDomain?.scanStatus ?? null;
    const TERMINAL_STATUSES = new Set(['completed', 'failed', 'error']);
    useEffect(() => {
        if (!domainId || !networkJobId) return;
        if (TERMINAL_STATUSES.has(networkStatus?.toLowerCase())) return;
        const timer = setInterval(() => {
            dispatch(pollNetworkJob({ jobId: networkJobId, domainId }));
        }, 5000);
        return () => clearInterval(timer);
    }, [dispatch, domainId, networkJobId, networkStatus]);

    // isLoading only true during the initial POST — polling updates cards in place
    const anyLoading = loading || companyLoading;
    const domainName = selectedDomain?.domain || selectedDomain?.name || 'company.com';
    const effectiveScoring = moduleRecord;

    // ── Backend-only scoring (NO frontend calculations) ──────────────────────
    const hasBackendScore = riskScore > 0 || riskScore === 0;
    const riskLevel = moduleTier || 'Unavailable';
    const scoreBreakdown = getFindingBreakdown(moduleFindings);
    
    const insightMessage = generateNetworkInsight({
        riskScore,
        exposedHosts: data?.exposedHosts || [],
        cves:         data?.cves         || [],
        openPorts:    data?.openPorts    || [],
    });

    const overallSeverity = getNetworkOverallSeverity({
        riskScore,
        cves:         data?.cves         || [],
        exposedHosts: data?.exposedHosts || [],
    });

    const priorityItems = generateNetworkPriorityItems({
        exposedHosts:      data?.exposedHosts      || [],
        cves:              data?.cves              || [],
        services:          data?.services          || [],
        legacyProtocols:   data?.legacyProtocols   || [],
        misconfigurations: data?.misconfigurations || [],
        openPorts:         data?.openPorts         || [],
    });

    const remoteAdmin      = data?.exposureOverview?.remoteAdminInterfaces  ?? 0;
    const cvesMatched      = data?.servicesSummary?.cvesMatched             ?? 0;
    const criticalHighCves = data?.servicesSummary?.criticalHighCves        ?? 0;
    const legacyCount      = (data?.legacyProtocols   || []).length;
    const outdatedCount    = (data?.services          || []).filter(s => s.outdated).length;
    const misconfigCount   = (data?.misconfigurations || []).length;

    const postureChecks = [
        { label: 'Remote Admin Interfaces', ok: remoteAdmin === 0,      warn: remoteAdmin > 0 && remoteAdmin < 4 },
        { label: 'CVEs Matched',            ok: cvesMatched === 0,      warn: cvesMatched > 0 && criticalHighCves === 0 },
        { label: 'Critical / High CVEs',    ok: criticalHighCves === 0, warn: false },
        { label: 'Legacy Protocols',        ok: legacyCount === 0,      warn: false },
        { label: 'Outdated Services',       ok: outdatedCount === 0,    warn: outdatedCount > 0 },
        { label: 'Misconfigurations',       ok: misconfigCount === 0,   warn: misconfigCount > 0 },
    ];

    const priorityResult = PriorityActions({
        fixNow:      priorityItems.fixNow,
        fixNext:     priorityItems.fixNext,
        monitor:     priorityItems.monitor,
        onItemClick: (item) => item.scrollTarget && scrollToTarget(item.scrollTarget),
        isLoading:   anyLoading,
    });

    const pCards = (priorityResult?.props?.children) ? priorityResult.props.children : [null, null, null];

    const meta            = data?.scanMeta;
    const nmapConfirmed   = data?.nmapConfirmedPorts    || [];
    const shodanPorts     = data?.shodanReportedPorts   || [];
    const staleInShodan   = data?.staleInShodan         || [];
    const complianceCrit  = data?.complianceCriticalPorts || [];
    const sanitizedRaw    = sanitizeRawData(rawData);

    return (
        <MainContent
            title="Network Security"
            description={<>Assessing: <strong className="text-gray-700">{domainName} / public IP ranges</strong></>}
            isLoading={companyLoading}
        >
            {selectedItem && (
                <NetworkFindingSidePanel item={selectedItem} onClose={() => setSelectedItem(null)} />
            )}

            <NetworkScoreTooltip         targetId="ns-score-trigger"    scoreBreakdown={scoreBreakdown} riskScore={riskScore ?? 0} />
            <NetworkExposureTooltip      targetId="ns-exposure-trigger" exposureData={data?.exposureOverview ?? {}} />
            <NetworkServicesVulnsTooltip targetId="ns-services-trigger" servicesSummary={data?.servicesSummary ?? {}} />
            <NetworkIssuesTooltip        targetId="ns-issues-trigger"   issuesSummary={data?.issuesSummary ?? {}} />

            <div className="bp-page">
                <div className="bp-content">

                    <InsightBanner message={insightMessage} severity={overallSeverity} isLoading={anyLoading} />

                    {/* ── Top 4-card summary grid ── */}
                    <div className="bp-summary-grid">

                        {/* Risk Score */}
                        <ModuleScoreCard
                            id="ns-score-trigger"
                            title="Risk Score"
                            subtitle="Overall network exposure posture"
                            infoText="An overall score evaluating the risk level of your public-facing network infrastructure, driven by CVEs, exposed services, legacy protocols, and outdated software."
                            isLoading={anyLoading || scoringLoading}
                            score={riskScore}
                            tier={riskLevel}
                            hasScore={hasBackendScore}
                            historyRecords={historyRecords}
                            style={{ cursor: 'help' }}
                        />

                        {/* Exposure Overview */}
                        <DashboardCard
                            id="ns-exposure-trigger"
                            cardIcon={<Server />}
                            cardIconClass="icon-globe"
                            title="Exposure Overview"
                            subtitle="Public-facing attack surface"
                            infoText="Summarises the total attack surface exposed to the internet, including live hosts, open ports, active services, and remote administration interfaces."
                            isLoading={anyLoading}
                            style={{ cursor: 'help' }}
                        >
                            <div className="mt-1 space-y-0.5">
                                <StatusRow label="Live Hosts"              ok={(data?.exposureOverview?.liveHosts ?? 0) < 20} warn={(data?.exposureOverview?.liveHosts ?? 0) >= 20} />
                                <StatusRow label="Open Ports"              ok={(data?.exposureOverview?.openPorts ?? 0) < 50} warn={(data?.exposureOverview?.openPorts ?? 0) >= 50} onClick={() => scrollToTarget('target-ports-card')} />
                                <StatusRow label="Remote Admin Interfaces" ok={remoteAdmin === 0} warn={remoteAdmin > 0} onClick={() => scrollToTarget('target-hosts-card')} />
                            </div>
                        </DashboardCard>

                        {/* Services & Vulnerabilities */}
                        <DashboardCard
                            id="ns-services-trigger"
                            cardIcon={<ShieldAlert />}
                            cardIconClass="icon-shield"
                            title="Services & Vulnerabilities"
                            subtitle="Fingerprints · CVEs · Outdated"
                            infoText="Highlights detected services, outdated software versions, and CVEs mapped to your exposed infrastructure."
                            isLoading={anyLoading}
                            style={{ cursor: 'help' }}
                        >
                            <div className="mt-1 space-y-0.5">
                                <StatusRow label="Critical / High CVEs" ok={criticalHighCves === 0} warn={false}             onClick={() => scrollToTarget('target-cves-card')} />
                                <StatusRow label="Outdated Services"    ok={outdatedCount === 0}    warn={outdatedCount > 0} onClick={() => scrollToTarget('target-services-card')} />
                                <StatusRow label="Legacy Protocols"     ok={legacyCount === 0}      warn={false}             onClick={() => scrollToTarget('target-legacy-card')} />
                            </div>
                        </DashboardCard>

                        {/* Issues Requiring Attention */}
                        <DashboardCard
                            id="ns-issues-trigger"
                            cardIcon={<FileText />}
                            cardIconClass="icon-shield"
                            title="Issues Requiring Attention"
                            subtitle="All checks combined"
                            label={criticalHighCves > 0 ? 'Critical' : (data?.issuesSummary?.high ?? 0) > 0 ? 'High' : (data?.issuesSummary?.medium ?? 0) > 0 ? 'Medium' : 'Safe'}
                            infoText="A quick breakdown of all identified network issues categorised by severity."
                            onClick={() => scrollToTarget('target-cves-card')}
                            cursorPointer
                            isLoading={anyLoading}
                        >
                            <div className="bp-threat-rows">
                                <CardRow
                                    count={(data?.issuesSummary?.critical ?? 0) + (data?.issuesSummary?.high ?? 0)}
                                    label="Critical / High Issues"
                                    summary={{
                                        total:    (data?.issuesSummary?.critical ?? 0) + (data?.issuesSummary?.high ?? 0),
                                        critical: data?.issuesSummary?.critical ?? 0,
                                        medium:   data?.issuesSummary?.high ?? 0,
                                        low:      0,
                                    }}
                                    typeLabel="critical/high findings"
                                />
                                <CardRow
                                    count={(data?.issuesSummary?.medium ?? 0) + (data?.issuesSummary?.low ?? 0)}
                                    label="Medium / Low Issues"
                                    summary={{
                                        total:    (data?.issuesSummary?.medium ?? 0) + (data?.issuesSummary?.low ?? 0),
                                        critical: 0,
                                        medium:   data?.issuesSummary?.medium ?? 0,
                                        low:      data?.issuesSummary?.low    ?? 0,
                                    }}
                                    typeLabel="medium/low findings"
                                />
                            </div>
                        </DashboardCard>
                    </div>

                    {/* ── 3-Column masonry layout ── */}
                    <div className="grid grid-cols-1 xl:grid-cols-[0.9fr_1.2fr_0.9fr] gap-4 items-start w-full">

                        {/* ─────────── Column 1: Left ─────────── */}
                        <div className="flex flex-col gap-4 order-2 xl:order-1 break-inside-avoid">
                            {pCards[0]}

                            {/* Exposed Hosts */}
                            <DashboardCard
                                title="Exposed Hosts"
                                infoText="All internet-facing hosts discovered in your public IP ranges. Hosts with high-risk services indicate systems that need immediate firewall review."
                                isLoading={anyLoading}
                                className="target-hosts-card"
                            >
                                <Table header={["Host", "Status", "Open Ports", "High-Risk", "Top Finding"]} maxHeight="280px">
                                    {(data?.exposedHosts || []).map((row, i) => (
                                        <tr key={i} className="tr-hover" onClick={() => setSelectedItem(toHostItem(row))}>
                                            <td><span className="bp-domain-pill text-xs font-semibold">{row.host}</span></td>
                                            <td>
                                                <div className="flex items-center gap-1.5">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-success" />
                                                    <span className="text-xs text-gray-600">{row.status}</span>
                                                </div>
                                            </td>
                                            <td className="text-xs">{row.openPorts}</td>
                                            <td>
                                                <div className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${(row.highRiskServices ?? 0) > 0 ? 'bg-critical-secondary text-critical' : 'bg-success-secondary text-success'}`}>
                                                    {row.highRiskServices}
                                                </div>
                                            </td>
                                            <td className="text-xs text-gray-500 max-w-[100px] truncate">{row.topFinding}</td>
                                        </tr>
                                    ))}
                                </Table>
                            </DashboardCard>

                            {/* Port Analysis */}
                            <DashboardCard
                                title="Port Analysis"
                                infoText="Distribution of open ports across your public infrastructure. Ports confirmed by nmap are reliable; compliance-critical ports warrant immediate review."
                                isLoading={anyLoading}
                                className="target-ports-card"
                            >
                                <PortDistributionChart
                                    openPorts={data?.openPorts || []}
                                    nmapConfirmed={nmapConfirmed}
                                    shodanPorts={shodanPorts}
                                    staleInShodan={staleInShodan}
                                    complianceCritical={complianceCrit}
                                />
                            </DashboardCard>

                            {/* Network Misconfigurations */}
                            <DashboardCard
                                title="Network Misconfigurations"
                                infoText="Banner information disclosure, weak default settings, and unnecessary services increase your attack surface without providing business value."
                                isLoading={anyLoading}
                                className="target-misconfig-card"
                            >
                                <div className="flex flex-col gap-3 mt-2">
                                    {(data?.misconfigurations || []).map((item, i) => (
                                        <div
                                            key={i}
                                            onClick={() => setSelectedItem(toMisconfigItem(item))}
                                            className="flex items-start gap-2 p-2 rounded cursor-pointer hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-colors"
                                        >
                                            <div className="mt-0.5 text-medium"><Lock size={14} /></div>
                                            <div>
                                                <div className="text-xs font-bold text-gray-800">{item.title}</div>
                                                <div className="text-[11px] text-gray-500 mt-0.5">{item.desc}</div>
                                            </div>
                                        </div>
                                    ))}
                                    {(data?.misconfigurations || []).length === 0 && !anyLoading && (
                                        <div className="text-xs text-gray-400 text-center py-3">
                                            No misconfigurations detected
                                        </div>
                                    )}
                                </div>
                            </DashboardCard>

                            {/* Technical Details / Evidence */}
                            <DashboardCard
                                title="Technical Details"
                                infoText="Raw scan evidence including IP, ports, service banners, and Shodan metadata. Useful for verifying findings and generating audit evidence."
                                isLoading={anyLoading}
                            >
                                {meta && (
                                    <div className="mt-2 space-y-2">
                                        <div className="grid grid-cols-2 gap-2">
                                            {[
                                                { label: 'Target IP',  value: meta.targetIp  },
                                                { label: 'Domain',     value: meta.domain     },
                                                { label: 'Strategy',   value: meta.strategy   },
                                                { label: 'Shodan Org', value: meta.shodanOrg  },
                                            ].map(r => r.value && (
                                                <div key={r.label} className="bg-info-secondary rounded p-2">
                                                    <div className="text-[9px] text-gray-500 font-semibold uppercase">{r.label}</div>
                                                    <div className="text-[11px] font-bold text-gray-700 font-mono truncate">{r.value}</div>
                                                </div>
                                            ))}
                                        </div>

                                        {(meta.shodanHostnames?.length > 0) && (
                                            <div className="bg-info-secondary rounded p-2">
                                                <div className="text-[9px] text-gray-500 font-semibold uppercase mb-1">Hostnames</div>
                                                <div className="flex flex-wrap gap-1">
                                                    {meta.shodanHostnames.map((h, i) => (
                                                        <span key={i} className="text-[10px] font-mono bg-white border border-gray-200 px-1.5 py-0.5 rounded">{h}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {meta.startedAt && (
                                            <div className="flex items-center gap-2 text-[10px] text-gray-400 pt-1">
                                                <Clock size={11} />
                                                <span>Scan started {new Date(meta.startedAt).toLocaleString()}</span>
                                                {meta.completedAt && <span className="text-success">· Completed</span>}
                                            </div>
                                        )}
                                    </div>
                                )}

                                <CollapsibleTechDetail label="Raw Scan Evidence">
                                    <div className="bg-[#1e1e2e] text-[#a6e3a1] text-xs mt-2 p-2.5 rounded-lg break-all leading-relaxed whitespace-pre-wrap max-h-64 overflow-auto">
                                        {JSON.stringify(sanitizedRaw || {}, null, 2)}
                                    </div>
                                </CollapsibleTechDetail>
                            </DashboardCard>
                        </div>

                        {/* ─────────── Column 2: Center (slightly wider) ─────────── */}
                        <div className="flex flex-col gap-4 order-1 xl:order-2 break-inside-avoid">
                            {pCards[1]}

                            {/* CVEs */}
                            <DashboardCard
                                title="CVEs / Known Vulnerabilities"
                                infoText="Vulnerabilities mapped to services running on your network via Shodan threat intelligence. CVEs with high exploit relevance are the most urgent patching priority."
                                isLoading={anyLoading}
                                className="target-cves-card"
                            >
                                <Table header={["CVE ID", "Severity", "Affected Service", "Hosts", "Exploit Relevance"]} maxHeight="280px">
                                    {(data?.cves || []).map((row, i) => (
                                        <tr key={i} className="tr-hover" onClick={() => setSelectedItem(toCveItem(row))}>
                                            <td className="text-xs font-semibold text-primary">{row.id}</td>
                                            <td><Badge className={sevClass(row.severity)} label={row.severity} /></td>
                                            <td className="text-xs">{row.service}</td>
                                            <td className="text-xs text-gray-500">{row.affected}</td>
                                            <td className="text-xs">{row.exploitRelevance}</td>
                                        </tr>
                                    ))}
                                </Table>
                                {(data?.cves || []).length === 0 && !anyLoading && (
                                    <div className="py-6 text-center text-xs text-gray-400">
                                        No CVEs matched by Shodan for this target
                                    </div>
                                )}
                            </DashboardCard>

                            {/* Services Detected */}
                            <DashboardCard
                                title="Services Detected"
                                infoText="Fingerprinted services identified on exposed ports. Service risk level is derived from the port category. Outdated versions are a direct exploitation path."
                                isLoading={anyLoading}
                                className="target-services-card"
                            >
                                <Table header={["Service", "Port", "Version", "Protocol", "Risk"]} maxHeight="280px">
                                    {(data?.services || []).map((row, i) => (
                                        <tr key={i} className="tr-hover" onClick={() => setSelectedItem(toServiceItem(row))}>
                                            <td className="text-xs font-semibold">{row.name}</td>
                                            <td className="text-xs font-mono">{row.port}</td>
                                            <td className="text-xs text-gray-500">{row.version}</td>
                                            <td className="text-xs">{row.protocol}</td>
                                            <td>
                                                <Badge
                                                    className={row.outdated ? 'medium' : sevClass(row.riskLevel)}
                                                    label={row.outdated ? 'Outdated' : (row.riskLevel || 'info')}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </Table>
                                {(data?.services || []).length === 0 && !anyLoading && (
                                    <div className="py-6 text-center text-xs text-gray-400">
                                        No services fingerprinted yet
                                    </div>
                                )}
                            </DashboardCard>

                            {/* TLS / Certificate Security */}
                            <DashboardCard
                                title="TLS / Certificate Security"
                                infoText="Assessment of TLS protocol versions and cipher strength across exposed services. Weak or expired configurations allow attackers to intercept encrypted traffic."
                                isLoading={anyLoading}
                                className="target-tls-card"
                            >
                                {(data?.tls?.protocols || []).length > 0 || (data?.tls?.ciphers || []).length > 0 ? (
                                    <div className="grid grid-cols-2 gap-6 mt-3">
                                        <div>
                                            <DashboardCardSection title="Protocols">
                                                <div className="flex flex-col gap-2">
                                                    {(data?.tls?.protocols || []).map((p, i) => (
                                                        <div key={i} className="flex items-center gap-2">
                                                            <div className={`flex-1 h-1.5 rounded-full ${p.strength === 'Weak' ? 'bg-critical' : 'bg-success'}`} />
                                                            <div className="text-[10px] w-10 text-right font-semibold">{p.strength}</div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </DashboardCardSection>
                                            {data?.tls?.certificates?.expired && (
                                                <div className="mt-2 text-[10px] text-critical font-medium">
                                                    ⚠ Expired or weak certificates detected
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <DashboardCardSection title="Ciphers">
                                                <div className="flex flex-col gap-2">
                                                    {(data?.tls?.ciphers || []).map((c, i) => (
                                                        <div key={i} className="flex items-center gap-2">
                                                            <div className={`flex-1 h-1.5 rounded-full ${c.strength === 'Strong' ? 'bg-success' : c.strength === 'Risk' ? 'bg-critical' : 'bg-medium'}`} />
                                                            <div className="text-[10px] w-10 text-right font-semibold">{c.strength}</div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </DashboardCardSection>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="py-6 text-center text-xs text-gray-400">
                                        TLS data not yet available for this target
                                    </div>
                                )}

                                <CollapsibleTechDetail label="Raw TLS Data">
                                    <div className="bg-[#1e1e2e] text-[#a6e3a1] text-xs mt-2 p-2.5 rounded-lg break-all leading-relaxed whitespace-pre-wrap">
                                        {JSON.stringify(data?.tls || {}, null, 2)}
                                    </div>
                                </CollapsibleTechDetail>
                            </DashboardCard>
                        </div>

                        {/* ─────────── Column 3: Right ─────────── */}
                        <div className="flex flex-col gap-4 order-3 xl:order-3 break-inside-avoid">
                            {pCards[2]}

                            {/* Security Posture */}
                            <DashboardCard
                                title="Security Posture & Actions"
                                infoText="A high-level snapshot of your network's key security controls. Each check represents a critical area — red means immediate action required."
                                isLoading={anyLoading}
                            >
                                <div className="mt-1">
                                    <DashboardCardSection title="Network Posture Checks">
                                        {postureChecks.map(p => (
                                            <div key={p.label} className="flex justify-between items-center py-1.5 border-b border-gray-100 last:border-0">
                                                <span className="text-xs">{p.label}</span>
                                                <Badge
                                                    label={p.ok ? 'Protected' : p.warn ? 'Review' : 'Urgent'}
                                                    className={p.ok ? 'safe' : p.warn ? 'medium' : 'critical'}
                                                />
                                            </div>
                                        ))}
                                    </DashboardCardSection>
                                </div>
                            </DashboardCard>

                            {/* Legacy Protocols */}
                            <DashboardCard
                                title="Legacy or Risky Protocols"
                                infoText="Outdated or unencrypted protocols exposed to the internet. These are favoured attack vectors because they lack modern security controls."
                                isLoading={anyLoading}
                                className="target-legacy-card"
                            >
                                <Table header={["Protocol", "Affected", "Severity"]} maxHeight="200px">
                                    {(data?.legacyProtocols || []).map((row, i) => (
                                        <tr key={i} className="tr-hover" onClick={() => setSelectedItem(toLegacyItem(row))}>
                                            <td className="text-xs font-semibold">{row.example}</td>
                                            <td className="text-xs">{row.affected}</td>
                                            <td><Badge className={sevClass(row.severity)} label={row.severity} /></td>
                                        </tr>
                                    ))}
                                </Table>
                                {(data?.legacyProtocols || []).length === 0 && !anyLoading && (
                                    <div className="py-4 text-center text-xs text-gray-400">
                                        No legacy protocols detected
                                    </div>
                                )}
                            </DashboardCard>

                            {/* Unexpected Exposure */}
                            <DashboardCard
                                title="Unexpected Exposure"
                                infoText="Databases, internal tools, and management interfaces found directly reachable from the internet. These should never be public-facing."
                                isLoading={anyLoading}
                                className="target-exposure-card"
                            >
                                <div className="flex flex-col gap-3 mt-2">
                                    {(data?.unexpectedExposure || []).map((item, i) => (
                                        <div
                                            key={i}
                                            onClick={() => setSelectedItem(toExposureItem(item))}
                                            className="flex gap-4 p-2 rounded cursor-pointer hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-colors"
                                        >
                                            <div className="w-1/3 text-xs font-bold text-gray-700">{item.name}</div>
                                            <div className="flex-1 text-xs text-gray-600">{item.examples}</div>
                                        </div>
                                    ))}
                                    {(data?.unexpectedExposure || []).length === 0 && !anyLoading && (
                                        <div className="text-xs text-gray-400 text-center py-3">
                                            No unexpected exposure detected
                                        </div>
                                    )}
                                    <div className="mt-1 p-2 bg-info-secondary rounded text-xs text-info flex items-center gap-2">
                                        <Server size={14} />
                                        Internal services should not be directly internet-accessible
                                    </div>
                                </div>
                            </DashboardCard>
                        </div>
                    </div>

                </div>
            </div>
        </MainContent>
    );
}

export default NetworkSecurity;

import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';

import useResolvedDomain from '../../../hooks/useResolvedDomain';
import MainContent from '../../../components/app/MainContent';
import DashboardCard from '../../../components/common/DashboardCard';
import Badge from '../../../components/common/Badge';
import Table from '../../../components/common/Table';
import { ShieldIcon } from '../../../components/common/Icons';
import ScoreBar from '../../../components/brand/ScoreBar';
import CardRow from '../../../components/brand/CardRow';
import { scrollToTarget } from '../../../utils/helpers';
import FindingSidePanel from '../../../components/domain/FindingSidePanel';
import { domainMailProvider, domainSpfCheck, domainDkimCheck, domainDmarcCheck, domainMTS, domainSslScan, domainMxRecords } from '../../../features/domainSlice';
import { fetchModuleScoring, SCORING_MODULES, selectModuleScoring, selectModuleScoringLoading, selectModuleHistory, selectModuleFindings, selectModuleRiskScore, selectModuleTier, selectModuleTrend } from '../../../features/scoringSlice';
import DashboardCardSection from '../../../components/common/DashboardCardSection';
import { AlertTriangle, Lightbulb, Mail, MailCheck, MailIcon, MailQuestion, ShieldCheck, Unlock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import ModuleScoreCard from '../../../components/scoring/ModuleScoreCard';
import ProviderChip from '../../../components/domain/ProviderChip';
import String from '../../../utils/string';
import DashboardCardSectionCounterBox from '../../../components/common/DashboardCardSectionCounterBox';
import DashboardCardNote from '../../../components/common/DashboardCardNote';
import CipherBar from '../../../components/domain/Cipherbar';
import ProtocolBadge from '../../../components/domain/ProtocolBadge';
import DomainScoreTooltip from '../../../components/domain/DomainScoreTooltip';
import EmailAuthTooltip from '../../../components/domain/EmailAuthTooltip';
import TransportSecurityTooltip from '../../../components/domain/TransportSecurityTooltip';
import FindingsTooltip from '../../../components/domain/FindingsTooltip';
import '../../../assets/dnsemailsecurity.css';

// New progressive-disclosure components
import InsightBanner from '../../../components/common/InsightBanner';
import PriorityActions from '../../../components/common/PriorityActions';
import CollapsibleTechDetail from '../../../components/common/CollapsibleTechDetail';
import StatusExplainer from '../../../components/common/StatusExplainer';
import MasonryGrid from '../../../components/common/MasonryGrid';
import { generateDomainInsight, generateDomainPriorityItems, getStatusExplanation, getDomainOverallSeverity } from '../../../utils/insightGenerator';
import { getFindingBreakdown, getScoreTier } from '../../../utils/scoring';

import StatusRow from '../../../components/common/StatusRow';


function DomainSecurity() {
    const dispatch = useDispatch();
    // Centralized selected domain — single source of truth (Header switcher)
    const { domainId, selectedDomain } = useResolvedDomain();

    const { loading: companyLoading } = useSelector((state) => state.company);
    const { mailProvider, spf, dkim, dmarc, mts, ssl, mxRecords, loading } = useSelector((state) => state.domain);
    const moduleRecord = useSelector((state) => selectModuleScoring(state, domainId, SCORING_MODULES.domain));
    const historyRecords = useSelector((state) => selectModuleHistory(state, domainId, SCORING_MODULES.domain));
    const moduleFindings = useSelector((state) => selectModuleFindings(state, domainId, SCORING_MODULES.domain));
    const scoringLoading = useSelector((state) => selectModuleScoringLoading(state, domainId, SCORING_MODULES.domain));
    
    // ── Backend-driven scoring (100% from backend, no calculations) ────────
    const riskScore = useSelector((state) => selectModuleRiskScore(state, domainId, SCORING_MODULES.domain));
    const moduleTier = useSelector((state) => selectModuleTier(state, domainId, SCORING_MODULES.domain));
    const moduleTrend = useSelector((state) => selectModuleTrend(state, domainId, SCORING_MODULES.domain));

    const [selectedFinding, setSelectedFinding] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');

    // ── Page-level data loading (cache-aware via loadedDomainId / condition guards) ─
    useEffect(() => {
        if (!domainId) return;
        dispatch(domainMailProvider(domainId));
        dispatch(domainSpfCheck(domainId));
        dispatch(domainDkimCheck(domainId));
        dispatch(domainDmarcCheck(domainId));
        dispatch(domainMTS(domainId));
        dispatch(domainSslScan(domainId));
        dispatch(domainMxRecords(domainId));
        dispatch(fetchModuleScoring({ domainId, moduleName: SCORING_MODULES.domain }));
    }, [dispatch, domainId]);

    // Display name resolution: global selected domain first, then any
    // domain that may have arrived in a payload (defensive — should
    // always agree with selectedDomain), then a soft placeholder.
    const domain = selectedDomain?.domain ?? mailProvider?.domain ?? '…';

    const suiteProviders = mailProvider?.result?.posture?.suite_providers ?? [];
    const senderServices = mailProvider?.result?.posture?.sender_services ?? [];

    const spfRecord = spf?.result?.raw_records?.[0] ?? '—';
    const spfStatus = spf?.result?.status ?? '—';
    const spfMechanism = spf?.result?.posture?.all_mechanism ?? '—';
    const spfLookups = spf?.result?.posture?.estimated_dns_lookups ?? '—';
    const spfKnownProviders = spf?.result?.posture?.known_sender_providers ?? [];
    const spfSeverity = spf?.result?.severity ?? 'info';

    const dkimStatus = dkim?.result?.status ?? '—';
    const dkimSelectorsChecked = dkim?.result?.posture?.selectors_checked ?? 0;
    const dkimSeverity = dkim?.result?.severity ?? 'info';
    const dkimInference = dkim?.result?.dkim_inference ?? {};
    const dkimDetectedProviders = dkimInference?.providers_detected ?? [];

    const dmarcStatus = dmarc?.result?.status ?? '—';
    const dmarcPolicy = dmarc?.result?.policy ?? '—';
    const dmarcRecord = dmarc?.result?.raw_records?.[0] ?? '—';
    const dmarcRua = dmarc?.result?.parsed_record?.rua ?? [];
    const dmarcEnforced = dmarc?.result?.enforced ?? false;
    const dmarcFindings = dmarc?.result?.findings ?? [];
    const dmarcSeverity = dmarc?.result?.severity ?? 'info';

    const mtaStatus = mts?.result?.posture?.mta_sts_status ?? '—';
    const tlsRptStatus = mts?.result?.posture?.tls_rpt_status ?? '—';
    const mtsSeverity = mts?.result?.severity ?? 'info';

    const sslStatus = ssl?.result?.status ?? '—';
    const sslSeverity = ssl?.result?.severity ?? 'info';
    const sslProtocols = ssl?.result?.protocols ?? [];
    const sslCiphers = ssl?.result?.cipher_suites ?? [];
    const sslCert = ssl?.result?.certificate ?? {};
    const sslWeakCount = ssl?.result?.posture?.weak_cipher_count ?? 0;
    const sslStrongCount = ssl?.result?.posture?.high_cipher_count ?? 0;
    const sslMediumCount = ssl?.result?.posture?.medium_cipher_count ?? 0;
    const sslTotalCiphers = ssl?.result?.posture?.cipher_count ?? 0;
    const sslFindings = ssl?.result?.findings ?? [];
    const sslHttp2 = ssl?.result?.service_features?.http2_supported ?? false;

    const mxStatus = mxRecords?.result?.status ?? '—';
    const mxList = mxRecords?.result?.mx_records ?? [];
    const mxProviderHints = mxRecords?.result?.posture?.provider_hints ?? [];
    const mxSeverity = mxRecords?.result?.severity ?? 'info';

    const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
    const allFindings = [
        ...(spf?.result?.findings ?? []).map(f => ({ ...f, module: 'SPF' })),
        ...(dkim?.result?.findings ?? []).map(f => ({ ...f, module: 'DKIM' })),
        ...(dmarc?.result?.findings ?? []).map(f => ({ ...f, module: 'DMARC' })),
        ...(mts?.result?.findings ?? []).map(f => ({ ...f, module: 'MTA-STS' })),
        ...(ssl?.result?.findings ?? []).map(f => ({ ...f, module: 'SSL/TLS' })),
        ...(mxRecords?.result?.findings ?? []).map(f => ({ ...f, module: 'MX' })),
    ].sort((a, b) => (SEV_ORDER[a.severity?.toLowerCase()] ?? 5) - (SEV_ORDER[b.severity?.toLowerCase()] ?? 5));

    const actionItems = allFindings
        .filter(f => f.recommendation && ['high', 'critical', 'medium'].includes(f.severity?.toLowerCase()))
        .slice(0, 6);

    const postureChecks = [
        { label: 'SPF Enforcement', value: spfMechanism === '-all' ? 'Hard Fail (-all)' : spfMechanism === '~all' ? 'Soft Fail (~all)' : spfMechanism, ok: spfMechanism === '-all', warn: spfMechanism === '~all' },
        { label: 'DKIM Signing', value: ['likely_configured', 'confirmed'].includes(dkimStatus) ? 'Likely Configured' : 'Unconfirmed', ok: ['likely_configured', 'confirmed'].includes(dkimStatus), warn: false },
        { label: 'DMARC Policy', value: dmarcPolicy === 'none' ? 'Monitor-only (p=none)' : dmarcPolicy === 'quarantine' ? 'Quarantine' : dmarcPolicy === 'reject' ? 'Reject' : dmarcPolicy, ok: ['quarantine', 'reject'].includes(dmarcPolicy), warn: dmarcPolicy === 'none' },
        { label: 'DMARC Reporting', value: dmarcRua.length > 0 ? `${dmarcRua.length} RUA destination(s)` : 'Not configured', ok: dmarcRua.length > 0, warn: false },
        { label: 'MTA-STS', value: mtaStatus === 'missing' ? 'Not Configured' : mtaStatus?.replace(/_/g, ' '), ok: mtaStatus !== 'missing', warn: false },
        { label: 'TLS-RPT', value: tlsRptStatus === 'missing' ? 'Not Configured' : 'Configured', ok: tlsRptStatus !== 'missing', warn: false },
        { label: 'SSL / TLS Status', value: sslStatus === 'healthy' ? 'Healthy' : sslStatus?.replace(/_/g, ' '), ok: sslStatus === 'healthy', warn: sslStatus === 'legacy_protocols_enabled' },
        { label: 'MX Routing', value: mxStatus === 'healthy' ? `Healthy (${mxList.length} record)` : mxStatus?.replace(/_/g, ' '), ok: mxStatus === 'healthy', warn: false },
    ];

    const dmarcPolicyDesc = dmarcPolicy === 'none' ? 'Monitor Only — No enforcement' : dmarcPolicy === 'quarantine' ? 'Messages moved to spam' : 'Reject unauthorized mail';
    const anyLoading = Object.values(loading).some(Boolean);

    const criticalCount = allFindings.filter(f => f.severity?.toLowerCase() === 'critical').length;
    const highCount = allFindings.filter(f => f.severity?.toLowerCase() === 'high').length;
    const mediumCount = allFindings.filter(f => f.severity?.toLowerCase() === 'medium').length;
    const lowCount = allFindings.filter(f => f.severity?.toLowerCase() === 'low').length;

    const effectiveScoring = moduleRecord;

    // ── Backend-only scoring (NO frontend calculations) ──────────────────────
    const hasBackendScore = riskScore > 0 || riskScore === 0;
    const riskLevel = moduleTier || 'Unavailable';
    const riskBreakdown = getFindingBreakdown(moduleFindings);
    
    const emailAuthPassed = [spfStatus, dkimStatus, dmarcStatus].filter(s =>
        ['healthy', 'detected', 'likely_configured', 'confirmed', 'enforced', 'hardfail'].includes(s?.toLowerCase())
    ).length;
    const emailAuthLabel = emailAuthPassed < 2 ? 'High' : emailAuthPassed < 3 ? 'Medium' : 'Safe';

    const secureProtocolCount = sslProtocols.filter(p => p.status === 'enabled' && !['TLSv1.0', 'TLSv1.1'].includes(p.protocol)).length;
    const transportLabel = sslWeakCount > 2 ? 'High' : (sslWeakCount > 0 || mtaStatus === 'missing') ? 'Medium' : 'Safe';

    const findingsLabel = criticalCount > 0 ? 'Critical' : highCount > 0 ? 'High' : mediumCount > 0 ? 'Medium' : 'Safe';

    // ─── Progressive disclosure data ─────────────────────────────────────────
    const insightMessage = generateDomainInsight({ spf, dkim, dmarc, ssl, mts, mxRecords });
    const overallSeverity = getDomainOverallSeverity({ spf, dkim, dmarc, ssl, mts, mxRecords });
    const priorityItems = generateDomainPriorityItems({ spf, dkim, dmarc, ssl, mts, mxRecords, allFindings });

    const spfExplanation = getStatusExplanation('spf', spfStatus === '—' ? 'missing' : spfMechanism === '~all' ? 'weak' : spfStatus);
    const dkimExplanation = getStatusExplanation('dkim', dkimStatus);
    const dmarcExplanation = getStatusExplanation('dmarc', dmarcPolicy === '—' ? 'missing' : dmarcPolicy);
    const sslExplanation = getStatusExplanation('ssl', sslStatus === '—' ? 'issues' : sslStatus);
    const mxExplanation = getStatusExplanation('mx', mxList.length > 0 ? 'healthy' : 'missing');

    // SPF status helpers
    const spfIsOk = ['healthy', 'detected', 'hardfail'].includes(spfStatus?.toLowerCase());
    const spfIsWarn = spfMechanism === '~all';
    const dkimIsOk = ['likely_configured', 'confirmed'].includes(dkimStatus?.toLowerCase());
    const dmarcIsOk = ['quarantine', 'reject'].includes(dmarcPolicy?.toLowerCase());
    const dmarcIsWarn = dmarcPolicy === 'none';

    return (
        <MainContent
            title="Domain Security"
            description={<>Analysing: <strong className="text-gray-700">{domain}</strong></>}
            isLoading={companyLoading}
        >
            {selectedFinding && (
                <FindingSidePanel finding={selectedFinding} onClose={() => setSelectedFinding(null)} />
            )}

            <DomainScoreTooltip targetId="ds-score-trigger" riskBreakdown={riskBreakdown} riskScore={riskScore} />
            <EmailAuthTooltip
                targetId="ds-email-auth-trigger"
                spfStatus={spfStatus} spfSeverity={spfSeverity} spfMechanism={spfMechanism}
                dkimStatus={dkimStatus} dkimSeverity={dkimSeverity}
                dmarcStatus={dmarcStatus} dmarcSeverity={dmarcSeverity} dmarcPolicy={dmarcPolicy}
            />
            <TransportSecurityTooltip
                targetId="ds-transport-trigger"
                mtaStatus={mtaStatus} tlsRptStatus={tlsRptStatus}
                sslStatus={sslStatus} sslSeverity={sslSeverity}
                sslWeakCount={sslWeakCount} secureProtocolCount={secureProtocolCount}
            />
            <FindingsTooltip targetId="ds-findings-trigger" allFindings={allFindings} />

            <div className="bp-page">
                <div className="bp-content">

                    <InsightBanner
                        message={insightMessage}
                        severity={overallSeverity}
                        isLoading={anyLoading}
                    />

                    <div className="bp-summary-grid">
                        <ModuleScoreCard
                            id="ds-score-trigger"
                            title="Risk Score"
                            subtitle="Overall domain risk posture"
                            infoText="An overall safety score based on your domain's exposure to threats and configuration health."
                            isLoading={anyLoading || scoringLoading}
                            score={riskScore}
                            tier={riskLevel}
                            hasScore={hasBackendScore}
                            historyRecords={historyRecords}
                            style={{ cursor: 'help' }}
                        />

                        <DashboardCard
                            id="ds-email-auth-trigger"
                            cardIcon={<MailCheck />}
                            cardIconClass='icon-globe'
                            title='Email Identity Protection'
                            subtitle='SPF · DKIM · DMARC'
                            label={emailAuthLabel}
                            infoText="Checks if SPF, DKIM, and DMARC are properly configured to prevent attackers from spoofing your email address and sending fake emails on your behalf."
                            isLoading={loading.spf || loading.dkim || loading.dmarc}
                            style={{ cursor: 'help' }}
                        >
                            <div className="mt-1 space-y-0.5">
                                <StatusRow label="SPF" ok={spfIsOk} warn={spfIsWarn} onClick={() => scrollToTarget('target-spf-card')} />
                                <StatusRow label="DKIM" ok={dkimIsOk} warn={false} onClick={() => scrollToTarget('target-dkim-card')} />
                                <StatusRow label="DMARC" ok={dmarcIsOk} warn={dmarcIsWarn} onClick={() => scrollToTarget('target-dmarc-card')} />
                            </div>
                        </DashboardCard>

                        <DashboardCard
                            id="ds-transport-trigger"
                            title='Secure Mail Delivery'
                            subtitle='MTA-STS · SSL/TLS'
                            label={transportLabel}
                            infoText="Ensures emails sent to and from your domain are encrypted in transit using MTA-STS and strong SSL/TLS protocols."
                            isLoading={loading.ssl || loading.mts}
                            style={{ cursor: 'help' }}
                        >
                            <div className="mt-1 space-y-0.5">
                                <StatusRow label="MTA-STS" ok={mtaStatus !== 'missing' && mtaStatus !== '—'} warn={false} onClick={() => scrollToTarget('target-mts-card')} />
                                <StatusRow label="TLS-RPT" ok={tlsRptStatus !== 'missing' && tlsRptStatus !== '—'} warn={false} onClick={() => scrollToTarget('target-mts-card')} />
                                <StatusRow label="SSL/TLS" ok={sslStatus === 'healthy'} warn={sslStatus === 'legacy_protocols_enabled'} onClick={() => scrollToTarget('target-ssl-card')} />
                            </div>
                        </DashboardCard>

                        <DashboardCard
                            id="ds-findings-trigger"
                            cardIcon={<ShieldIcon />}
                            cardIconClass='icon-shield'
                            title='Issues Requiring Attention'
                            subtitle='All checks combined'
                            label={findingsLabel}
                            infoText="A summary of all detected misconfigurations or vulnerabilities graded by severity, highlighting what needs to be fixed to secure your domain."
                            onClick={() => scrollToTarget('target-findings-card')}
                            cursorPointer
                            isLoading={anyLoading}
                            style={{ cursor: 'help' }}
                        >
                            <div className="bp-threat-rows">
                                <CardRow
                                    count={criticalCount + highCount}
                                    label="Critical / High Issues"
                                    summary={{ total: criticalCount + highCount, critical: criticalCount, medium: highCount, low: 0 }}
                                    typeLabel="critical/high findings"
                                />
                                <CardRow
                                    count={mediumCount + lowCount}
                                    label="Medium / Low Issues"
                                    summary={{ total: mediumCount + lowCount, critical: 0, medium: mediumCount, low: lowCount }}
                                    typeLabel="medium/low findings"
                                />
                            </div>
                        </DashboardCard>
                    </div>

                    {(() => {
                        const priorityResult = PriorityActions({
                            fixNow: priorityItems.fixNow,
                            fixNext: priorityItems.fixNext,
                            monitor: priorityItems.monitor,
                            onItemClick: (item) => item.scrollTarget ? scrollToTarget(item.scrollTarget) : setSelectedFinding(item),
                            isLoading: anyLoading
                        });
                        const pCards = (priorityResult && priorityResult.props && priorityResult.props.children)
                            ? priorityResult.props.children
                            : [null, null, null];

                        return (
                            <div className="grid grid-cols-1 xl:grid-cols-[0.9fr_1.2fr_0.9fr] gap-4 items-start w-full">
                                {/* ── Column 1: Left ── */}
                                <div className="flex flex-col gap-4 order-2 xl:order-1 break-inside-avoid">
                                    {pCards[0]}
                                    <DashboardCard
                                        cardIcon={<MailQuestion />}
                                        cardIconClass="icon-shield"
                                        title="Mail Providers"
                                        subtitle="Detected from DNS signals"
                                        infoText="Lists the third-party email services (like Google Workspace or Microsoft 365) detected on your domain. Knowing your providers is the first step to securing them."
                                        isLoading={loading.mailProvider}
                                    >
                                        <div className="mt-3">
                                            <DashboardCardSection title='Suite Providers'>
                                                <ProviderChip providers={suiteProviders} />
                                            </DashboardCardSection>

                                            <DashboardCardSection title='Sender Providers'>
                                                <ProviderChip providers={senderServices} />
                                            </DashboardCardSection>

                                            {(suiteProviders[0]?.evidence_sources || senderServices[0]?.evidence_sources) && (
                                                <CollapsibleTechDetail label="Evidence Sources">
                                                    <DashboardCardSection title='Evidence Sources' className='my-3'>
                                                        <div className='flex gap-1'>
                                                            {[...new Set([
                                                                ...suiteProviders.flatMap(p => p.evidence_sources ?? []),
                                                                ...senderServices.flatMap(p => p.evidence_sources ?? []),
                                                            ])].map(s => <Badge key={s} className='primary' label={s?.toUpperCase()} />)}
                                                        </div>
                                                    </DashboardCardSection>

                                                    <div className="p-2.5 bg-gray-50 rounded-lg text-xs text-gray-500">
                                                        <ol className="list-decimal list-inside space-y-1">
                                                            {mailProvider?.result?.summary?.split(/[;,]/)?.map((stmt, index) =>
                                                                <li key={index} className="pl-1">
                                                                    {String.cap(stmt)}
                                                                </li>
                                                            )}
                                                        </ol>
                                                    </div>
                                                </CollapsibleTechDetail>
                                            )}
                                        </div>
                                    </DashboardCard>

                                    <DashboardCard
                                        title="SPF Configuration"
                                        subtitle="Sender Policy Framework"
                                        label={spfSeverity}
                                        infoText="This confirms which mail servers are authorized to send emails on your behalf, preventing hackers from spoofing your domain."
                                        isLoading={loading.spf}
                                        className="target-spf-card"
                                    >
                                        <div className="mt-3">
                                            {/* Plain language explanation first */}
                                            <StatusExplainer {...spfExplanation} />

                                            <DashboardCardSection title='Status'>
                                                <Badge label={spfStatus} />
                                            </DashboardCardSection>

                                            <DashboardCardSection title='Enforcement Mechanism'>
                                                <div className={`px-3 py - 2 rounded - lg border flex items - center gap - 2 ${spfMechanism === '-all' ? 'bg-success-secondary border-success/20' : 'bg-medium-secondary border-medium/20'} `}>
                                                    <span className={`text - xs font - bold ${spfMechanism === '-all' ? 'text-success' : 'text-medium'} `}>
                                                        {spfMechanism}
                                                    </span>
                                                    <span className="text-xs text-info">
                                                        {spfMechanism === '-all' ? 'Hard Fail' : spfMechanism === '~all' ? 'Soft Fail' : ''}
                                                    </span>
                                                </div>
                                            </DashboardCardSection>

                                            {/* Technical details hidden by default */}
                                            <CollapsibleTechDetail>
                                                <DashboardCardSectionCounterBox boxes={{
                                                    'DNS Lookups': spfLookups,
                                                    'Known Providers': spfKnownProviders.length,
                                                }} />

                                                <DashboardCardSection title='Known Sender Providers'>
                                                    {spfKnownProviders.map(p => (
                                                        <div key={p.include} className="flex justify-between py-1 border-b border-gray-100 last:border-0">
                                                            <span className="text-xs text-gray-700">{p.include}</span>
                                                            <span className="text-xs text-primary font-semibold">{p.provider}</span>
                                                        </div>
                                                    ))}
                                                </DashboardCardSection>

                                                <DashboardCardSection title='SPF Record'>
                                                    <div className="bg-[#1e1e2e] text-[#a6e3a1] text-xs mt-2 p-2.5 rounded-lg break-all leading-relaxed">
                                                        {spfRecord}
                                                    </div>
                                                </DashboardCardSection>
                                            </CollapsibleTechDetail>
                                        </div>
                                    </DashboardCard>

                                    <DashboardCard
                                        title="DKIM Configuration"
                                        subtitle="DomainKeys Identified Mail"
                                        label={dkimSeverity}
                                        infoText="Adds a digital signature to your outgoing emails, ensuring they haven't been tampered with while in transit and proving they genuinely came from your organization."
                                        isLoading={loading.dkim}
                                        className="target-dkim-card"
                                    >
                                        <div className="mt-3">
                                            {/* Plain language explanation first */}
                                            <StatusExplainer {...dkimExplanation} />

                                            <DashboardCardSection title='Status'>
                                                <Badge label={dkimStatus} />
                                            </DashboardCardSection>

                                            <DashboardCardSection title='summary'>
                                                <div className="p-2.5 bg-gray-50 rounded-lg text-xs text-gray-500">
                                                    {dkim?.result?.summary ?? '—'}
                                                </div>
                                            </DashboardCardSection>

                                            {/* Technical details hidden by default */}
                                            <CollapsibleTechDetail>
                                                <DashboardCardSection title='Inference Method'>
                                                    <div className="px-2.5 py-1.5 bg-gray-50 rounded-lg text-xs text-primary font-semibold">
                                                        {dkimInference?.method?.replace(/_/g, ' ') ?? '—'}
                                                        <span className="font-normal text-gray-400 ml-1">
                                                            · {dkim?.result?.confidence} confidence
                                                        </span>
                                                    </div>
                                                </DashboardCardSection>

                                                <DashboardCardSection title='Detected Providers'>
                                                    <div className='flex gap-1'>
                                                        {dkimDetectedProviders.map(p => <Badge className='primary' label={p} />)}
                                                    </div>
                                                </DashboardCardSection>

                                                <DashboardCardSectionCounterBox boxes={{
                                                    Checked: dkimSelectorsChecked,
                                                    Found: dkim?.result?.posture?.selectors_found_count ?? 0,
                                                    'Weak Keys': dkim?.result?.posture?.weak_selector_count ?? 0
                                                }} />
                                            </CollapsibleTechDetail>

                                            {dkim?.result?.recommendations?.[0] && (
                                                <DashboardCardNote
                                                    icon={<Lightbulb className='text-medium' />}
                                                    sublabel={dkim.result?.recommendations[0]}
                                                    className='bg-medium-secondary border border-medium/20 mt-3'
                                                />
                                            )}
                                        </div>
                                    </DashboardCard>
                                </div>

                                {/* ── Column 3: Right ── */}
                                <div className="flex flex-col gap-4 order-3 xl:order-3 break-inside-avoid">
                                    {pCards[2]}


                                    <DashboardCard title="Security Posture & Actions" infoText="This section provides a high-level summary of your domain's security health and lists specific, prioritized steps you should take to strengthen your protection against email-based threats and spoofing." isLoading={anyLoading}>
                                        <div className="mt-1">
                                            <DashboardCardSection title='Email & Transport Posture'>
                                                {postureChecks.map(p => (
                                                    <div key={p.label} className="flex justify-between items-center py-1.5 border-b border-gray-100 last:border-0">
                                                        <span className="text-xs">{p.label}</span>
                                                        <Badge label={p.value} className={`${p.ok ? 'safe' : p.warn ? 'medium' : 'critical'}`} />
                                                    </div>
                                                ))}
                                            </DashboardCardSection>

                                            <DashboardCardSection title='Priority Action Items' className='mt-5'>
                                                {actionItems.map((f, i) => (
                                                    <div
                                                        key={i}
                                                        onClick={() => setSelectedFinding(f)}
                                                        className={`px-2.5 py-2 mb-1.5 rounded-lg border cursor-pointer hover:opacity-80 transition-opacity ${['high', 'critical'].includes(f.severity?.toLowerCase()) ? 'bg-critical-secondary border-critical/20' : 'bg-medium-secondary border-medium/20'}`}
                                                    >
                                                        <div className="flex justify-between mb-1">
                                                            <span className={`text-sm font-bold uppercase ${['high', 'critical'].includes(f.severity?.toLowerCase()) ? 'text-critical' : 'text-medium'}`}>{f.module}</span>
                                                            <Badge label={f.severity} />
                                                        </div>
                                                        <div className="text-xs">
                                                            {f.recommendation?.split('.')[0] ?? f.title}
                                                        </div>
                                                    </div>
                                                ))}
                                            </DashboardCardSection>
                                        </div>
                                    </DashboardCard>

                                    <DashboardCard
                                        title="Mail Transport Security"
                                        subtitle="MTA-STS & TLS-RPT"
                                        label={mtsSeverity}
                                        infoText="Ensures your email communications are always encrypted and delivered via secure channels using MTA-STS policies."
                                        isLoading={loading.mts}
                                        className="target-mts-card"
                                    >
                                        <div className="mt-3">
                                            {/* Plain language explanation for transport security */}
                                            {(mtaStatus === 'missing' || tlsRptStatus === 'missing') && (
                                                <StatusExplainer
                                                    status="Mail transport protections are not fully set up"
                                                    impact="Without these settings, emails to your domain could potentially be intercepted in transit, and you won't receive alerts when encryption failures occur."
                                                    nextStep={
                                                        mtaStatus === 'missing' && tlsRptStatus === 'missing'
                                                            ? 'Ask your IT team or DNS provider to publish both an MTA-STS policy and a TLS-RPT reporting record.'
                                                            : mtaStatus === 'missing'
                                                                ? 'Publish an MTA-STS DNS record and a policy file at your web server to enforce encrypted mail delivery.'
                                                                : 'Publish a TLS-RPT TXT DNS record so you receive alerts about email encryption failures.'
                                                    }
                                                    urgent={mtaStatus === 'missing' && tlsRptStatus === 'missing'}
                                                />
                                            )}

                                            <div className={`px-2.5 py-2 mb-1.5 rounded-lg border ${mtaStatus === 'missing' ? 'bg-critical-secondary border-high/20' : 'bg-success-secondary border-success/20'}`} >
                                                <div className="flex justify-between mb-1">
                                                    <span className={`text-sm font-bold uppercase ${mtaStatus === 'missing' ? 'text-critical' : 'text-success'}`}>MTA-STS</span>
                                                    <Badge label={mtaStatus} />
                                                </div>
                                                <div className="text-xs">
                                                    {mts?.result?.findings?.find(f => f.check === 'mta_sts')?.description ?? '—'}
                                                </div>
                                            </div>

                                            <div className={`px-2.5 py-2 mb-1.5 rounded-lg border ${tlsRptStatus === 'missing' ? 'bg-critical-secondary border-high/20' : 'bg-success-secondary border-success/20'}`} >
                                                <div className="flex justify-between mb-1">
                                                    <span className={`text-sm font-bold uppercase ${tlsRptStatus === 'missing' ? 'text-critical' : 'text-success'}`}>TLS-RPT</span>
                                                    <Badge label={tlsRptStatus} />
                                                </div>
                                                <div className="text-xs">
                                                    {mts?.result?.findings?.find(f => f.check === 'tls_rpt')?.description ?? '—'}
                                                </div>
                                            </div>

                                            <CollapsibleTechDetail>
                                                <DashboardCardSection title='Recommendations' className='mt-3'>
                                                    {(mts?.result?.recommendations ?? []).map((r, i) => (
                                                        <div key={i} className="px-2.5 py-1.5 mb-1 rounded-lg bg-medium-secondary border border-medium/10 text-xs">
                                                            {i + 1}. {r}
                                                        </div>
                                                    ))}
                                                </DashboardCardSection>

                                                <DashboardCardSection title='DNS checked'>
                                                    <div className="px-2.5 py-1.5 bg-gray-50 rounded-lg text-xs text-primary font-semibold">
                                                        <div className="font-normal text-gray-400 ml-1">_mta-sts.{domain}</div>
                                                        <div className="font-normal text-gray-400 ml-1">_smtp._tls.{domain}</div>
                                                    </div>
                                                </DashboardCardSection>
                                            </CollapsibleTechDetail>
                                        </div>
                                    </DashboardCard>

                                    <DashboardCard
                                        title="MX Records"
                                        subtitle="Mail Exchange Configuration"
                                        label={mxSeverity}
                                        infoText="Mail Exchange (MX) records act as the postal service routing for your domain. They dictate exactly which servers should receive your incoming emails."
                                        isLoading={loading.mxRecords}
                                        className="target-mx-card"
                                    >
                                        <div className="mt-3">
                                            {/* Contextual explanation for MX */}
                                            <StatusExplainer {...mxExplanation} />

                                            <DashboardCardSectionCounterBox boxes={{
                                                'MX Records': mxList.length,
                                                'Resolved': mxRecords?.result?.posture?.resolved_target_count ?? 0,
                                                'Unresolved': mxRecords?.result?.posture?.unresolved_target_count ?? 0
                                            }} />

                                            <CollapsibleTechDetail label="MX Record Details">
                                                <DashboardCardSection title='MX Entries'>
                                                    {mxList.map((mx, i) => (
                                                        <div key={i} className={`p-2.5 mb-1.5 rounded-lg border ${mx.resolves ? 'bg-success-secondary border-success/20' : 'bg-critical-secondary border-critical/20'}`}>
                                                            <div className="flex justify-between mb-1">
                                                                <span className="text-xs text-primary font-bold">Priority {mx.priority}</span>
                                                                <span className={`text-xs font-semibold ${mx.resolves ? 'text-success' : 'text-critical'}`}>
                                                                    {mx.resolves ? '✓ Resolves' : '✕ Unresolved'}
                                                                </span>
                                                            </div>
                                                            <div className="mt-2 text-sm break-all">{mx.host}</div>
                                                            {mx.provider_hint && (
                                                                <div className="text-xs text-primary font-bold mt-1"><Mail size={12} className='inline' /> {mx.provider_hint}</div>
                                                            )}
                                                            {mx.a_records?.length > 0 && (
                                                                <div className="mt-1">
                                                                    <span className="text-xs font-bold text-primary/90">A: </span>
                                                                    <span className="text-xs font-bold text-primary">
                                                                        {mx.a_records.slice(0, 2).join(', ')}{mx.a_records.length > 2 ? ` +${mx.a_records.length - 2}` : ''}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </DashboardCardSection>

                                                {mxProviderHints.length > 0 && (
                                                    <DashboardCardSection title='Provider Hints'>
                                                        <div className="flex flex-wrap gap-1">
                                                            {mxProviderHints.map(h => <Badge key={h} className='primary' label={h} />)}
                                                        </div>
                                                    </DashboardCardSection>
                                                )}
                                            </CollapsibleTechDetail>
                                        </div>
                                    </DashboardCard>
                                </div>

                                {/* ── Column 2: Center (Slightly Wider) ── */}
                                <div className="flex flex-col gap-4 order-1 xl:order-2 break-inside-avoid">
                                    {pCards[1]}
                                    <DashboardCard
                                        title="SSL / TLS Security"
                                        subtitle={`${domain}:443`}
                                        label={sslSeverity}
                                        infoText="Evaluates the encryption protocols protecting your website. Strong SSL/TLS configurations prevent attackers from eavesdropping on your sensitive data."
                                        isLoading={loading.ssl}
                                        className="target-ssl-card"
                                    >
                                        {/* Plain language explanation at top */}
                                        <StatusExplainer {...sslExplanation} />

                                        <div className="flex gap-1.5 mt-2 mb-4 border-b border-gray-200 pb-2">
                                            {[['overview', 'Overview'], ['tls', 'Protocols & Ciphers'], ['cert', 'Certificate']].map(([key, label]) => (
                                                <button
                                                    key={key}
                                                    onClick={() => setActiveTab(key)}
                                                    className={`px-4 py-1.5 rounded-md text-xs font-semibold border-none cursor-pointer transition-all ${activeTab === key ? 'bg-primary text-white' : 'bg-transparent text-gray-500 hover:bg-gray-100'}`}
                                                >
                                                    {label}
                                                </button>
                                            ))}
                                        </div>

                                        {/* Overview */}
                                        {activeTab === 'overview' && (
                                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                                <div>
                                                    <DashboardCardSection title='Overall Status'>
                                                        <div className="mb-2"><Badge className='info' label={sslStatus} /></div>
                                                        <p className="text-xs leading-relaxed">{ssl?.result?.summary ?? '—'}</p>
                                                    </DashboardCardSection>

                                                    <DashboardCardSection title='Service Features'>
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {sslHttp2 && <Badge className='primary' label='HTTP/2' />}
                                                            <Badge className={`${ssl?.result?.service_features?.compression_risk ? 'critical' : 'info'}`} label={`Compression: ${ssl?.result?.service_features?.compression ?? 'None'}`} />
                                                        </div>
                                                    </DashboardCardSection>

                                                    <DashboardCardSection title='Findings'>
                                                        <div className="space-y-1">
                                                            {sslFindings.slice(0, 3).map((f, i) => (
                                                                <div
                                                                    key={i}
                                                                    onClick={() => setSelectedFinding({ ...f, module: 'SSL/TLS' })}
                                                                    className="flex justify-between items-center px-2.5 py-1.5 bg-gray-50 rounded-lg cursor-pointer border border-transparent hover:border-primary/30 transition-colors"
                                                                >
                                                                    <span className="text-xs">{f.title}</span>
                                                                    <Badge label={f.severity} />
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </DashboardCardSection>
                                                </div>

                                                <div>
                                                    <DashboardCardSection title='Cipher Strength Distribution'>
                                                        <div className="p-3 bg-info-secondary/70 rounded-lg">
                                                            <CipherBar label="Strong" count={sslStrongCount} total={sslTotalCiphers} colorClass="text-primary" />
                                                            <CipherBar label="Medium / Legacy" count={sslMediumCount} total={sslTotalCiphers} colorClass="text-primary" />
                                                            <CipherBar label="Weak" count={sslWeakCount} total={sslTotalCiphers} colorClass="text-primary" />
                                                        </div>
                                                    </DashboardCardSection>

                                                    <DashboardCardSection title='Recommendations' className='mt-3'>
                                                        {(ssl?.result?.recommendations ?? []).map((r, i) => (
                                                            <div key={i} className="px-2.5 py-1.5 mb-1 rounded-lg bg-medium-secondary border border-medium/10 text-xs">
                                                                {i + 1}. {r}
                                                            </div>
                                                        ))}
                                                    </DashboardCardSection>
                                                </div>

                                                <DashboardCardSection title='Protocol Status'>
                                                    {sslProtocols.map(p => <ProtocolBadge key={p.protocol} {...p} />)}
                                                </DashboardCardSection>
                                            </div>
                                        )}

                                        {activeTab === 'tls' && (
                                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                                                <div className="lg:col-span-4">
                                                    <DashboardCardSection title='Protocol Support'>
                                                        {sslProtocols.map(p => <ProtocolBadge key={p.protocol} {...p} withDescription={true} />)}
                                                    </DashboardCardSection>
                                                </div>

                                                <div className="lg:col-span-8">
                                                    <DashboardCardSection title={`All Cipher Suites (${sslTotalCiphers})`}>
                                                        <div className="overflow-y-auto scroll-hidden">
                                                            <Table header={['Protocol', 'Cipher', 'Bits', 'Strength']} maxHeight={'280px'}>
                                                                {sslCiphers.map((c, i) => (
                                                                    <tr key={i}>
                                                                        <td className="text-xs">{c.protocol}</td>
                                                                        <td className="text-xs max-w-[160px] truncate">{c.cipher}</td>
                                                                        <td className="text-xs">{c.bits}</td>
                                                                        <td><Badge className={c.strength == 'legacy' ? 'critical' : c.strength == 'weak' ? 'medium' : 'safe'} label={c.strength ?? '—'} /></td>
                                                                    </tr>
                                                                ))}
                                                            </Table>
                                                        </div>
                                                    </DashboardCardSection>
                                                </div>
                                            </div>
                                        )}

                                        {activeTab === 'cert' && (
                                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                                <DashboardCardSection title='Certificate Details'>
                                                    <div className="p-3 bg-info-secondary/70 rounded-lg">
                                                        {[
                                                            ['Subject CN', sslCert.subject_cn],
                                                            ['Issuer CN', sslCert.issuer_cn],
                                                            ['Serial', sslCert.serial_number],
                                                            ['Valid From', sslCert.not_before],
                                                            ['Valid Until', sslCert.not_after],
                                                            ['Status', sslCert.status],
                                                        ].map(([label, value]) => (
                                                            <div key={label} className="flex justify-between py-1.5 border-b border-gray-200 last:border-0 gap-2 flex-wrap">
                                                                <span className="text-xs font-bold text-primary shrink-0">{label}</span>
                                                                <span className="text-xs font-semibold text-gray-900 text-right break-all ">{value ?? '—'}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </DashboardCardSection>

                                                <div>
                                                    <DashboardCardSection title='Subject Alternative Names'>
                                                        <div className="p-3 bg-info-secondary/70 rounded-lg space-y-1 max-h-[220px] overflow-y-auto scroll-hidden">
                                                            {(sslCert.subject_alt_names ?? []).map((san, i) => (
                                                                <div key={i} className="flex items-center gap-2 py-1 border-b border-gray-100 last:border-0">
                                                                    <Badge className='primary' label={san.type} />
                                                                    <span className="text-xs">{san.value}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </DashboardCardSection>

                                                    <DashboardCardSection title='DNS Resolution'>
                                                        <div className="p-3 bg-gray-50 rounded-xl">
                                                            <div className="flex justify-between mb-1.5">
                                                                <span className="text-xs">Resolved IP</span>
                                                                <span className="text-xs font-semibold text-gray-900">{ssl?.result?.dns_resolution?.ip ?? '—'}</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-xs">DNS Status</span>
                                                                <span className="text-xs font-bold text-success">{ssl?.result?.dns_resolution?.status ?? '—'}</span>
                                                            </div>
                                                        </div>
                                                    </DashboardCardSection>
                                                </div>
                                            </div>
                                        )}
                                    </DashboardCard>

                                    <DashboardCard
                                        title="DMARC Policy"
                                        subtitle="Domain-based Message Authentication"
                                        label={dmarcSeverity}
                                        infoText="Acts as the boss of SPF and DKIM. It tells the receiving server exactly what to do (e.g., send to spam or reject entirely) if an email fails authentication checks."
                                        isLoading={loading.dmarc}
                                        className="target-dmarc-card"
                                    >
                                        <div className="mt-3">
                                            {/* "What this means" for non-technical users */}
                                            {dmarcExplanation && (
                                                <div className="mt-3">
                                                    <StatusExplainer {...dmarcExplanation} />
                                                </div>
                                            )}

                                            <DashboardCardNote
                                                icon={dmarcPolicy === 'reject' ? <ShieldCheck className='text-success' /> : dmarcPolicy === 'quarantine' ? <AlertTriangle className='text-medium' /> : <Unlock className='text-critical' />}
                                                label={`p=${dmarcPolicy}`}
                                                sublabel={dmarcPolicyDesc}
                                                className={dmarcPolicy === 'reject' ? 'bg-success-secondary border-success/20' : dmarcPolicy === 'quarantine' ? 'bg-medium-secondary border-medium/20' : 'bg-critical-secondary border-critical/20'}
                                            />

                                            <div className="mt-4">
                                                <DashboardCardSectionCounterBox boxes={{
                                                    'Aggregate (RUA)': dmarcRua.length > 0 ? '✓' : '✕',
                                                    'Forensic (RUF)': dmarc?.result?.forensic_reporting_enabled ? '✓' : '✕',
                                                    'Enforced': dmarcEnforced ? '✓' : '✕'
                                                }} />
                                            </div>

                                            <CollapsibleTechDetail>
                                                {dmarcRua.length > 0 && (
                                                    <DashboardCardSection title='Report Destinations (RUA)'>
                                                        <div className="px-2.5 py-1.5 bg-gray-50 rounded-lg text-xs text-primary font-semibold">
                                                            {dmarcRua.map(r => (
                                                                <div key={r} className="font-normal text-gray-400 ml-1">{r}</div>
                                                            ))}
                                                        </div>
                                                    </DashboardCardSection>
                                                )}

                                                <DashboardCardSection title='DMARC Record'>
                                                    <div className="bg-[#1e1e2e] text-[#a6e3a1] text-xs mt-2 p-2.5 rounded-lg break-all leading-relaxed">
                                                        {dmarcRecord}
                                                    </div>
                                                </DashboardCardSection>
                                            </CollapsibleTechDetail>

                                            <div className="space-y-1 mt-2">
                                                {dmarcFindings.slice(0, 3).map((f, i) => (
                                                    <div
                                                        key={i}
                                                        onClick={() => setSelectedFinding({ ...f, module: 'DMARC' })}
                                                        className="flex justify-between items-center px-2.5 py-1.5 bg-gray-50 rounded-lg cursor-pointer border border-transparent hover:border-primary/30 transition-colors"
                                                    >
                                                        <span className="text-xs">{f.title}</span>
                                                        <Badge label={f.severity} />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </DashboardCard>

                                    <DashboardCard
                                        cardIcon={<ShieldIcon />}
                                        cardIconClass="icon-shield"
                                        title="All Findings"
                                        infoText="A detailed audit log of every security check performed on your domain. It breaks down technical configurations into clear results, helping you identify exactly where your defenses are strong and where they need adjustment."
                                        textLabel={`${allFindings.length} total`}
                                        isLoading={anyLoading}
                                        className="target-findings-card"
                                    >
                                        <Table header={['Module', 'Check', 'Status', 'Severity']} maxHeight={'320px'}>
                                            {allFindings.map((f, i) => (
                                                <tr key={i} className="tr-hover" onClick={() => setSelectedFinding(f)}>
                                                    <td><span className="bp-domain-pill">{f.module}</span></td>
                                                    <td className="text-xs whitespace-nowrap ucase">{f.check}</td>
                                                    {/* <td><Badge label={f.status?.replace(/_/g, '-')} /></td> */}
                                                    <td>{f.status}</td>
                                                    <td><Badge label={f.severity} /></td>
                                                </tr>
                                            ))}
                                        </Table>
                                    </DashboardCard>
                                </div>
                            </div>
                        );
                    })()}

                </div>
            </div >
        </MainContent >
    );
}

export default DomainSecurity;
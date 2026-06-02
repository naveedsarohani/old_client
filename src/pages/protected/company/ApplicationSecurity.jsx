/**
 * ApplicationSecurity.jsx
 *
 * Thin page orchestrator — no business logic lives here.
 * All data transforms are imported from src/utils/webScanUtils.js.
 * All UI fragments are composed from src/components/appsec/.
 */

import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';

import useResolvedDomain from '../../../hooks/useResolvedDomain';
import {
    fetchSubdomainEnum,
    fetchSubdomainLiveness,
    fetchContentActive,
    fetchContentPassive,
    fetchSecurityHeaders,
    fetchSriCheck,
    fetchTechDiscovery,
    fetchCveDetection,
} from '../../../features/webScanSlice';
import { fetchModuleScoring, generateScoring, SCORING_MODULES, selectModuleScoring, selectModuleScoringLoading, selectModuleHistory, selectModuleFindings, selectModuleRiskScore, selectModuleTier, selectModuleTrend } from '../../../features/scoringSlice';

// ── Common components ──────────────────────────────────────────────────────────
import MainContent from '../../../components/app/MainContent';
import InsightBanner from '../../../components/common/InsightBanner';
import PriorityActions from '../../../components/common/PriorityActions';

// ── Side panels ────────────────────────────────────────────────────────────────
import VulnSidePanel from '../../../components/appsec/VulnSidePanel';

// ── AppSec-specific components ─────────────────────────────────────────────────
import AppSecSummaryCards from '../../../components/appsec/AppSecSummaryCards';
import SubdomainCard from '../../../components/appsec/SubdomainCard';
import SecurityHeadersCard from '../../../components/appsec/SecurityHeadersCard';
import TechAndCveCard from '../../../components/appsec/TechAndCveCard';
import ContentDiscoveryCard from '../../../components/appsec/ContentDiscoveryCard';
import AllFindingsCard from '../../../components/appsec/AllFindingsCard';
import SecurityPostureCard from '../../../components/appsec/SecurityPostureCard';
import CriticalFunctionalityCard from '../../../components/appsec/CriticalFunctionalityCard';

// ── Utilities ──────────────────────────────────────────────────────────────────
import {
    mergeSubdomains,
    transformHeaders,
    mergeTechWithCves,
    flattenCves,
    detectSensitivePaths,
    detectApiInterfaces,
    computeContentStats,
    buildAllFindings,
    generateWebInsightMessage,
    generateWebPriorityItems,
    buildPostureChecks,
} from '../../../utils/webScanUtils';
import { detectCriticalFunctionality } from '../../../utils/criticalFunctionalityKeywords';
import { scrollToTarget } from '../../../utils/helpers';
import { getFindingBreakdown, getScoreTier } from '../../../utils/scoring';

// ─────────────────────────────────────────────────────────────────────────────

function ApplicationSecurity() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    // Centralized selected domain — single source of truth (Header switcher)
    const { domainId, selectedDomain } = useResolvedDomain();

    const {
        subdomainEnum,
        subdomainLiveness,
        contentActive,
        contentPassive,
        securityHeaders,
        sriCheck,
        techDiscovery,
        cveDetection,
        loading,
        errors,
    } = useSelector((state) => state.webScan);
    const moduleRecord = useSelector((state) => selectModuleScoring(state, domainId, SCORING_MODULES.app));
    const historyRecords = useSelector((state) => selectModuleHistory(state, domainId, SCORING_MODULES.app));
    const moduleFindings = useSelector((state) => selectModuleFindings(state, domainId, SCORING_MODULES.app));
    const scoringLoading = useSelector((state) => selectModuleScoringLoading(state, domainId, SCORING_MODULES.app));
    
    // ── Backend-driven scoring (100% from backend, no calculations) ────────
    const riskScore = useSelector((state) => selectModuleRiskScore(state, domainId, SCORING_MODULES.app));
    const moduleTier = useSelector((state) => selectModuleTier(state, domainId, SCORING_MODULES.app));
    const moduleTrend = useSelector((state) => selectModuleTrend(state, domainId, SCORING_MODULES.app));

    // ── Local UI state ────────────────────────────────────────────────────────
    const [selectedVuln, setSelectedVuln] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');

    // ── Page-level data loading (cache-aware via loadedDomainId / condition guards) ─
    useEffect(() => {
        if (!domainId) return;
        dispatch(fetchSubdomainEnum(domainId));
        dispatch(fetchSubdomainLiveness(domainId));
        dispatch(fetchContentActive(domainId));
        dispatch(fetchContentPassive(domainId));
        dispatch(fetchSecurityHeaders(domainId));
        dispatch(fetchSriCheck(domainId));
        dispatch(fetchTechDiscovery(domainId));
        dispatch(fetchCveDetection(domainId));
        dispatch(fetchModuleScoring({ domainId, moduleName: SCORING_MODULES.app }));
    }, [dispatch, domainId]);


    // ── Resolved domain name ──────────────────────────────────────────────────
    // Always prefer the globally-selected domain (Header switcher). The
    // payload-derived fallbacks remain as defence-in-depth in case the
    // global state hydrates a tick later than the per-module fetches.
    const domain = useMemo(() =>
        selectedDomain?.domain ||
        subdomainEnum?.domain ||
        securityHeaders?.domain ||
        techDiscovery?.domain ||
        cveDetection?.domain ||
        'your domain',
        [selectedDomain, subdomainEnum, securityHeaders, techDiscovery, cveDetection]);

    // ── Data transformations ──────────────────────────────────────────────────
    const subdomains = useMemo(
        () => mergeSubdomains(subdomainEnum, subdomainLiveness),
        [subdomainEnum, subdomainLiveness]
    );

    const headers = useMemo(
        () => transformHeaders(securityHeaders),
        [securityHeaders]
    );

    const technologies = useMemo(
        () => mergeTechWithCves(techDiscovery, cveDetection),
        [techDiscovery, cveDetection]
    );

    const cves = useMemo(
        () => flattenCves(cveDetection),
        [cveDetection]
    );

    const exposedPaths = useMemo(
        () => detectSensitivePaths(contentPassive),
        [contentPassive]
    );

    const apiInterfaces = useMemo(
        () => detectApiInterfaces(contentPassive),
        [contentPassive]
    );

    const contentStats = useMemo(
        () => computeContentStats(contentActive, contentPassive),
        [contentActive, contentPassive]
    );

    const allFindings = useMemo(
        () => buildAllFindings({ cves, headers, exposedPaths, sriCheck }),
        [cves, headers, exposedPaths, sriCheck]
    );

    const priorityItems = useMemo(
        () => generateWebPriorityItems({ cveDetection, headers, exposedPaths, sriCheck, subdomainEnum, domain }),
        [cveDetection, headers, exposedPaths, sriCheck, subdomainEnum, domain]
    );

    const postureChecks = useMemo(
        () => buildPostureChecks(headers, sriCheck),
        [headers, sriCheck]
    );

    const criticalFunctionality = useMemo(
        () => detectCriticalFunctionality(contentActive, contentPassive, domain),
        [contentActive, contentPassive, domain]
    );

    const insightMessage = useMemo(
        () => generateWebInsightMessage({ cveDetection, headers, sriCheck, allFindings }),
        [cveDetection, headers, sriCheck, allFindings]
    );

    // ── Derived counters ──────────────────────────────────────────────────────
    const criticalCount = allFindings.filter((f) => f.severity === 'critical').length;
    const highCount = allFindings.filter((f) => f.severity === 'high').length;
    const mediumCount = allFindings.filter((f) => f.severity === 'medium').length;
    const totalCves = cveDetection?.total_cves || 0;
    const outdatedTechs = technologies.filter((t) => t.risk === 'High' || t.risk === 'Critical');
    const headersOk = headers.filter((h) => h.ok).length;
    const headersMissing = headers.filter((h) => !h.ok).length;
    const liveSubdomainCount = subdomainLiveness?.live_count ?? 0;
    const effectiveScoring = moduleRecord;

    // ── Backend-only scoring (NO frontend calculations) ──────────────────────
    const hasBackendScore = riskScore > 0 || riskScore === 0;
    const riskLevel = moduleTier || 'Unavailable';
    const riskBreakdown = getFindingBreakdown(moduleFindings);
    const insightSeverity = riskLevel?.toLowerCase?.() === 'moderate' ? 'medium' : riskLevel?.toLowerCase?.();
    const anyLoading = Object.values(loading).some(Boolean) || scoringLoading;

    // ── Subdomain navigation ──────────────────────────────────────────────────
    const handleSubdomainClick = (subdomainDomain) => {
        navigate(`/company/subdomain/${encodeURIComponent(subdomainDomain)}`);
    };

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <MainContent
            title="Application Security"
            description={<>Analysing: <strong className="text-gray-700">{domain}</strong></>}
        >
            {/* ── Side Panels ─────────────────────────────────────────────── */}
            {selectedVuln && (
                <VulnSidePanel vuln={selectedVuln} onClose={() => setSelectedVuln(null)} />
            )}

            <div className="bp-page">
                <div className="bp-content">

                    {/* ── Insight Banner ─────────────────────────────────── */}
                    {insightMessage && (
                        <InsightBanner severity={insightSeverity} message={insightMessage} />
                    )}

                    {/* ── 4-Card Summary Grid ─────────────────────────────── */}
                    <AppSecSummaryCards
                        riskScore={riskScore}
                        riskLevel={riskLevel}
                        hasBackendScore={hasBackendScore}
                        historyRecords={historyRecords}
                        riskBreakdown={riskBreakdown}
                        liveSubdomainCount={liveSubdomainCount}
                        contentStats={contentStats}
                        apiInterfaces={apiInterfaces}
                        subdomains={subdomains}
                        exposedPaths={exposedPaths}
                        technologies={technologies}
                        outdatedTechs={outdatedTechs}
                        totalCves={totalCves}
                        allFindings={allFindings}
                        criticalCount={criticalCount}
                        highCount={highCount}
                        mediumCount={mediumCount}
                        anyLoading={anyLoading}
                        criticalFunctionalityCount={criticalFunctionality.length}
                    />

                    {/* ── 3-Column Masonry ────────────────────────────────── */}
                    {(() => {
                        const priorityResult = PriorityActions({
                            fixNow:      priorityItems.fixNow,
                            fixNext:     priorityItems.fixNext,
                            monitor:     priorityItems.monitor,
                            onItemClick: (item) => item.scrollTarget ? scrollToTarget(item.scrollTarget) : null,
                            isLoading:   anyLoading,
                        });
                        const pCards = (priorityResult?.props?.children)
                            ? priorityResult.props.children
                            : [null, null, null];

                        return (
                            <div className="grid grid-cols-1 xl:grid-cols-[0.9fr_1.2fr_0.9fr] gap-4 items-stretch w-full">

                                {/* ── Column 1: Left ── */}
                                <div className="flex flex-col gap-4 order-2 xl:order-1 min-w-0">
                                    {pCards[0]}
                                    <SubdomainCard
                                        subdomains={subdomains}
                                        liveSubdomainCount={liveSubdomainCount}
                                        isLoading={loading.subdomainEnum}
                                        errorMsg={errors.subdomainEnum ? 'Failed to load subdomain data.' : null}
                                        onSelectSubdomain={handleSubdomainClick}
                                    />
                                    <SecurityHeadersCard
                                        headers={headers}
                                        headersMissing={headersMissing}
                                        headersOk={headersOk}
                                        securityHeaders={securityHeaders}
                                        isLoading={loading.securityHeaders}
                                        errorMsg={errors.securityHeaders ? 'Failed to load security headers.' : null}
                                        className="flex-1"
                                    />
                                </div>

                                {/* ── Column 2: Centre ── */}
                                <div className="flex flex-col gap-4 order-1 xl:order-2 min-w-0">
                                    {pCards[1]}
                                    <TechAndCveCard
                                        technologies={technologies}
                                        cves={cves}
                                        cveDetection={cveDetection}
                                        totalCves={totalCves}
                                        isLoading={loading.techDiscovery && loading.cveDetection}
                                        activeTab={activeTab}
                                        onTabChange={setActiveTab}
                                        onSelectVuln={setSelectedVuln}
                                    />
                                    <ContentDiscoveryCard
                                        contentStats={contentStats}
                                        exposedPaths={exposedPaths}
                                        contentPassive={contentPassive}
                                        isLoading={loading.contentPassive && loading.contentActive}
                                        onSelectVuln={setSelectedVuln}
                                        className="flex-1"
                                    />
                                </div>

                                {/* ── Column 3: Right ── */}
                                <div className="flex flex-col gap-4 order-3 xl:order-3 min-w-0">
                                    {pCards[2]}
                                    <SecurityPostureCard
                                        postureChecks={postureChecks}
                                        priorityItems={priorityItems}
                                        sriCheck={sriCheck}
                                    />
                                    <CriticalFunctionalityCard
                                        criticalFunctionality={criticalFunctionality}
                                        contentActive={contentActive}
                                        contentPassive={contentPassive}
                                        isLoading={loading.contentActive && loading.contentPassive}
                                        className="flex-1"
                                    />
                                </div>

                                {/* ── All Findings — spans all 3 columns ── */}
                                <div className="col-span-1 xl:col-span-3 order-4 min-w-0">
                                    <AllFindingsCard
                                        allFindings={allFindings}
                                        isLoading={anyLoading}
                                        onSelectVuln={setSelectedVuln}
                                    />
                                </div>

                            </div>
                        );
                    })()}

                </div>
            </div>
        </MainContent>
    );
}

export default ApplicationSecurity;

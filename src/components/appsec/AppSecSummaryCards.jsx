import { Globe, Cpu, CheckCircle } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';
import CardRow from '../brand/CardRow';
import { ShieldIcon } from '../common/Icons';
import AppSecScoreTooltip from './AppSecScoreTooltip';
import AppSecSurfaceTooltip from './AppSecSurfaceTooltip';
import AppSecTechTooltip from './AppSecTechTooltip';
import AppSecFindingsTooltip from './AppSecFindingsTooltip';
import { scrollToTarget } from '../../utils/helpers';
import ModuleScoreCard from '../scoring/ModuleScoreCard';

const AppSecSummaryCards = ({
    riskScore,
    riskLevel,
    hasBackendScore,
    historyRecords,
    riskBreakdown,
    liveSubdomainCount,
    contentStats,
    apiInterfaces,
    subdomains,
    exposedPaths,
    technologies,
    outdatedTechs,
    totalCves,
    allFindings,
    criticalCount,
    highCount,
    mediumCount,
    anyLoading,
    criticalFunctionalityCount,
}) => {
    const highRiskSubdomains = subdomains.filter((s) =>
        ['critical', 'high'].includes(s.risk.toLowerCase())
    );

    return (
        <>
            <AppSecScoreTooltip
                targetId="as-score-trigger"
                riskBreakdown={riskBreakdown}
                riskScore={riskScore}
            />
            <AppSecSurfaceTooltip
                targetId="as-surface-trigger"
                liveAssets={liveSubdomainCount}
                apiCount={apiInterfaces.length}
                exposedPaths={exposedPaths.filter((p) => ['Critical', 'High'].includes(p.risk)).length}
            />
            <AppSecTechTooltip
                targetId="as-tech-trigger"
                techCount={technologies.length}
                outdatedCount={outdatedTechs.length}
                cveCount={totalCves}
            />
            <AppSecFindingsTooltip
                targetId="as-findings-trigger"
                allFindings={allFindings}
            />

            <div className="bp-summary-grid">

                {/* ── Card 1: Risk Score ── */}
                <ModuleScoreCard
                    id="as-score-trigger"
                    title="Risk Score"
                    subtitle="Overall application security posture"
                    infoText="A composite risk score based on detected CVEs, missing security headers, SRI violations, and exposed attack surface — all sourced from live web scan APIs."
                    isLoading={anyLoading}
                    score={riskScore}
                    tier={riskLevel}
                    hasScore={hasBackendScore}
                    historyRecords={historyRecords}
                    style={{ cursor: 'help' }}
                />

                {/* ── Card 2: Attack Surface ── */}
                <DashboardCard
                    id="as-surface-trigger"
                    cardIcon={<Globe />}
                    cardIconClass="icon-globe"
                    title="Attack Surface"
                    subtitle={`${liveSubdomainCount} Live Subdomains · ${contentStats.total} URLs · ${apiInterfaces.length} APIs`}
                    label={highRiskSubdomains.length > 0 ? 'High' : 'Medium'}
                    infoText="Maps every publicly reachable entry point — live subdomains, web assets, and API interfaces — that an attacker could target."
                    style={{ cursor: 'help' }}
                    onClick={() => scrollToTarget('target-subdomains-card')}
                    cursorPointer
                    isLoading={anyLoading}
                >
                    <div className="bp-threat-rows mt-1">
                        <CardRow count={liveSubdomainCount} label="Live subdomains discovered" badge={false} />
                        <CardRow count={criticalFunctionalityCount} label="Critical functionalities detected" badge={false} />
                    </div>
                </DashboardCard>

                {/* ── Card 3: Outdated Technologies ── */}
                <DashboardCard
                    id="as-tech-trigger"
                    cardIcon={<Cpu />}
                    cardIconClass="icon-globe"
                    title="Outdated Technologies"
                    subtitle="CVEs · Detected Components"
                    label={
                        totalCves > 5      ? 'Critical'
                        : totalCves > 0    ? 'High'
                        : technologies.length > 0 ? 'Low Risk'
                        : 'Pending'
                    }
                    infoText="Fingerprints your tech stack and cross-references it with known vulnerability databases to surface active CVEs."
                    style={{ cursor: 'help' }}
                    onClick={() => scrollToTarget('target-tech-card')}
                    cursorPointer
                    isLoading={anyLoading}
                >
                    <div className="mt-1 space-y-0.5">
                        <div className="flex items-center justify-between py-1.5 px-3 rounded-lg">
                            <div className="flex items-center gap-2">
                                <CheckCircle size={14} className="text-gray-400" />
                                <span className="text-xs font-semibold text-guardian-navy">{technologies.length} technologies detected</span>
                            </div>
                        </div>
                        {/* <div className="flex items-center justify-between py-1.5 px-3 rounded-lg">
                            <div className="flex items-center gap-2">
                                <CheckCircle size={14} className={outdatedTechs.length === 0 ? 'text-success' : 'text-critical'} />
                                <span className="text-xs font-semibold text-guardian-navy">{outdatedTechs.length} components with known CVEs</span>
                            </div>
                        </div> */}
                        <div className="flex items-center justify-between py-1.5 px-3 rounded-lg">
                            <div className="flex items-center gap-2">
                                <CheckCircle size={14} className={totalCves === 0 ? 'text-success' : 'text-critical'} />
                                <span className="text-xs font-semibold text-guardian-navy">{totalCves} total CVEs across all components</span>
                            </div>
                        </div>
                    </div>
                </DashboardCard>

                {/* ── Card 4: Web Security Issues ── */}
                <DashboardCard
                    id="as-findings-trigger"
                    cardIcon={<ShieldIcon />}
                    cardIconClass="icon-shield"
                    title="Web Security Issues"
                    subtitle={`Headers · SRI · Content`}
                    label={
                        criticalCount > 0                          ? 'Critical'
                        : highCount > 0                            ? 'High'
                        : mediumCount > 0                          ? 'Medium'
                        : allFindings.length === 0 && !anyLoading  ? 'Safe'
                        : 'Pending'
                    }
                    infoText="Checks HTTP security headers, SRI integrity, and exposed sensitive content discovered via passive scans."
                    style={{ cursor: 'help' }}
                    onClick={() => scrollToTarget('target-findings-card')}
                    cursorPointer
                    isLoading={anyLoading}
                >
                    <div className="flex flex-col items-center justify-center py-4 gap-1">
                        <span className="text-4xl font-extrabold text-gray-800">{allFindings.length}</span>
                        <span className="text-xs text-gray-500">Total security issues detected</span>
                    </div>
                </DashboardCard>

            </div>
        </>
    );
};

export default AppSecSummaryCards;

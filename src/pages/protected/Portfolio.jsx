import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    fetchPortfolioDomains,
    fetchPortfolioSummary,
    runPortfolioSequentialScan,
} from '../../features/portfolioSlice';
import MainContent from '../../components/app/MainContent.jsx';
import InsightBanner from '../../components/common/InsightBanner';
import PortfolioProgress from '../../components/portfolio/PortfolioProgress';
import PortfolioStatCards from '../../components/portfolio/PortfolioStatCards';
import DomainInventoryTable from '../../components/portfolio/DomainInventoryTable';

/* ── Legend dot ───────────────────────────────────────────────────────────── */
function LegendDot({ color, label }) {
    return (
        <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: color }} />
            <span className="text-xs text-gray-500">{label}</span>
        </span>
    );
}

/* ── Portfolio Page ─────────────────────────────────────────────────────── */
export default function Portfolio() {
    const dispatch = useDispatch();
    const { domains, loading, error, summary, domainScans, orchestration } = useSelector((state) => state.portfolio);
    const company = useSelector((state) => state.company.company);
    const companyId = company?.id;

    const [query, setQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState('All');
    const [expandedRows, setExpandedRows] = useState({});

    // Fetch domains + summary on mount
    useEffect(() => {
        if (companyId) {
            dispatch(fetchPortfolioDomains(companyId));
            dispatch(fetchPortfolioSummary(companyId));
        }
    }, [dispatch, companyId]);

    const handleRunScan = () => {
        if (domains.length > 0 && !orchestration.running) {
            dispatch(runPortfolioSequentialScan({ domains }));
        }
    };

    const toggleRow = (domainId) => {
        setExpandedRows((p) => ({ ...p, [domainId]: !p[domainId] }));
    };

    // ── Aggregate stats ──────────────────────────────────────────────────
    const stats = useMemo(() => {
        const tierCounts = { critical: 0, high: 0, moderate: 0, healthy: 0 };
        let openFindings = 0;
        let criticalFindings = 0;
        let highFindings = 0;
        let lowerFindings = 0;

        domains.forEach((d) => {
            const scan = domainScans[d.domain_id];
            const scanData = scan?.data;
            const scoreData = scanData?.score || {};
            const tier = scanData?.tier ?? scoreData?.overall_tier ?? d?.latest_score?.tier;

            if (tier === 'CRITICAL') tierCounts.critical += 1;
            else if (tier === 'HIGH') tierCounts.high += 1;
            else if (tier === 'MODERATE') tierCounts.moderate += 1;
            else if (tier === 'HEALTHY') tierCounts.healthy += 1;

            const moduleScores = scoreData?.module_scores || {};
            Object.values(moduleScores).forEach((m) => {
                if (!m || typeof m !== 'object') return;
                if (m?.severity_breakdown) {
                    criticalFindings += m.severity_breakdown.critical || 0;
                    highFindings += m.severity_breakdown.high || 0;
                    lowerFindings += (m.severity_breakdown.medium || 0) + (m.severity_breakdown.low || 0);
                }
                if (m?.active_findings != null) openFindings += m.active_findings;
            });
        });

        // severity_distribution from /portfolio/company/{id}/score response:
        // { healthy, moderate, high, critical } — domain tier counts
        const summaryDist = summary?.severity_distribution || {};

        // Compliance risk score from module_scores.compliance (0-100 risk value)
        const complianceRisk = summary?.module_scores?.compliance;

        return {
            // Overall portfolio score from /score endpoint
            portfolioScore: summary?.overall_risk_score ?? null,
            portfolioTier: summary?.overall_tier ?? null,
            // trend_direction is the actual field (null when no history)
            portfolioDelta: summary?.trend_direction ?? null,
            // Tier counts: prefer per-scan data, fall back to summary dist
            tierCounts: {
                critical: tierCounts.critical || summaryDist.critical || 0,
                high: tierCounts.high || summaryDist.high || 0,
                moderate: tierCounts.moderate || summaryDist.moderate || 0,
                healthy: tierCounts.healthy || summaryDist.healthy || 0,
            },
            openFindings,
            criticalFindings,
            highFindings,
            lowerFindings,
            // sla_breaches / compliance_pct not provided by current API — show 0 / risk score
            slaBreaches: 0,
            compliancePct: complianceRisk != null ? Math.round(Number(complianceRisk)) : null,
        };
    }, [domains, domainScans, summary]);

    const isScanning = orchestration.running;
    const currentDomain = domains.find((d) => d.domain_id === orchestration.currentDomainId);

    // Insight banner message
    const insightMessage = isScanning
        ? `Sequential scan in progress — processing ${orchestration.currentIndex + 1} of ${orchestration.total} domains${currentDomain ? ` (${currentDomain.domain})` : ''}.`
        : domains.length > 0
            ? `${domains.length} domain${domains.length !== 1 ? 's' : ''} under continuous monitoring.`
            : 'Loading portfolio data...';

    const insightSeverity = stats.tierCounts.critical > 0 ? 'critical'
        : stats.tierCounts.high > 0 ? 'high'
            : stats.tierCounts.moderate > 0 ? 'medium'
                : 'safe';

    return (
        <MainContent title="Portfolio" description="Security posture across all managed domains.">
            <div className="bp-page">
                <div className="bp-content">
                    {/* ── Insight Banner ── */}
                    <InsightBanner
                        message={insightMessage}
                        severity={insightSeverity}
                        isLoading={loading && domains.length === 0}
                    />

                    {/* ── Orchestration progress (shown during scan) ── */}
                    <PortfolioProgress orchestration={orchestration} currentDomain={currentDomain} />

                    {/* ── Stat cards ── */}
                    <PortfolioStatCards
                        stats={stats}
                        isLoading={loading && domains.length === 0}
                    />

                    {/* ── Error banner ── */}
                    {error && (
                        <div className="rounded-lg bg-critical-secondary border border-critical/10 p-3 text-critical text-sm">
                            Error: {error}
                        </div>
                    )}

                    {/* ── Domain inventory table ── */}
                    <div className="portfolio-domains-section">
                        <DomainInventoryTable
                        domains={domains}
                        domainScans={domainScans}
                        loading={loading}
                        orchestration={orchestration}
                        expandedRows={expandedRows}
                        onToggleRow={toggleRow}
                        query={query}
                        onQueryChange={setQuery}
                        activeFilter={activeFilter}
                        onFilterChange={setActiveFilter}
                        onRunScan={handleRunScan}
                        isScanning={isScanning}
                    />
                    </div>

                    {/* ── Legend ── */}
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                        <LegendDot color="#22c55e" label="Healthy module" />
                        <LegendDot color="#f59e0b" label="Warnings present" />
                        <LegendDot color="#ef4444" label="Critical issues" />
                        <LegendDot color="#D1D5DB" label="Module inactive / not connected" />
                    </div>
                </div>
            </div>
        </MainContent>
    );
}

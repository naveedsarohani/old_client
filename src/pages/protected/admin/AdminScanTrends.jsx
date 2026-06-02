import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';

import DashboardCard from '../../../components/common/DashboardCard';
import AdminStatCard from '../../../components/admin/AdminStatCard';
import ScanTrendChart from '../../../components/admin/ScanTrendChart';
import SeverityHeatmap from '../../../components/admin/SeverityHeatmap';
import { TrendingUp, Shield, AlertTriangle } from 'lucide-react';

import { fetchAllCompanies, fetchScanTrends, fetchGlobalIssues } from '../../../features/adminSlice';
import {
    buildScanTrendSeries,
    buildHeatmapData,
    findMostVulnerableCompany,
    computeGlobalRiskSummary,
    computeScanCoverage,
} from '../../../utils/adminUtils';

/**
 * AdminScanTrends
 *
 * Global Security Health — scan activity chart, company severity heatmap,
 * and summary stat cards for platform-wide risk posture.
 */
function AdminScanTrends() {
    const dispatch = useDispatch();
    const { companies, scanTrends, issues, loading } = useSelector((state) => state.admin);

    useEffect(() => {
        dispatch(fetchAllCompanies());
        dispatch(fetchScanTrends());
        dispatch(fetchGlobalIssues());
    }, [dispatch]);

    const trendSeries       = buildScanTrendSeries(scanTrends);
    const heatmapRows       = buildHeatmapData(companies);
    const mostVulnerable    = findMostVulnerableCompany(companies);
    const riskSummary       = computeGlobalRiskSummary(issues);
    const scanCoverage      = computeScanCoverage(companies);
    const anyLoading        = Object.values(loading).some(Boolean);
    const scannedCount      = companies.filter((c) =>
        (c.domains || []).some(d => d.scanned_at != null)
    ).length;

    const platformRisk = riskSummary.critical > 0 ? 'Critical'
        : riskSummary.high > 0 ? 'High'
        : riskSummary.medium > 0 ? 'Medium'
        : 'Low';

    return (
        <div className="p-6 lg:p-8 space-y-6">
            <div>
                <h1 className="text-xl font-bold text-guardian-navy">Scan Trends & Security Health</h1>
                <p className="text-sm text-info mt-0.5">Platform-wide scan activity and risk posture analysis.</p>
            </div>

            {/* ── Summary Stats ───────────────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <AdminStatCard
                    title="Platform Risk Posture"
                    value={platformRisk}
                    subtitle={`${riskSummary.total} total issues`}
                    icon={<Shield size={18} />}
                    iconClass={`text-${platformRisk === 'Critical' ? 'critical' : platformRisk === 'High' ? 'high' : 'success'} bg-${platformRisk === 'Critical' ? 'critical' : platformRisk === 'High' ? 'high' : 'success'}-secondary`}
                    isLoading={anyLoading}
                />
                <AdminStatCard
                    title="Most Vulnerable"
                    value={mostVulnerable?.name ?? mostVulnerable?.company_name ?? '—'}
                    subtitle={mostVulnerable ? `${mostVulnerable.critical_issues_count ?? 0} critical · ${mostVulnerable.high_issues_count ?? 0} high` : 'No data'}
                    icon={<AlertTriangle size={18} />}
                    iconClass="text-critical bg-critical-secondary"
                    isLoading={loading.companies}
                />
                <AdminStatCard
                    title="Scan Coverage"
                    value={`${scanCoverage}%`}
                    subtitle={`${scannedCount} of ${companies.length} companies`}
                    icon={<TrendingUp size={18} />}
                    iconClass="icon-globe"
                    isLoading={loading.companies}
                />
            </div>

            {/* ── Charts ──────────────────────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <DashboardCard
                    title="Scan Volume Over Time"
                    subtitle="Historical scan activity"
                    infoText="Total scan executions across all companies over recent periods. Consistent scanning coverage reduces blind spots."
                    isLoading={loading.scanTrends}
                >
                    <div className="mt-3">
                        <ScanTrendChart series={trendSeries} height={140} />
                    </div>
                </DashboardCard>

                <DashboardCard
                    title="Company Severity Heatmap"
                    subtitle="Issue density by company and severity"
                    infoText="Each cell shows the number of open issues for a company at that severity level. Darker cells indicate higher concentrations."
                    isLoading={loading.companies}
                >
                    <div className="mt-3">
                        <SeverityHeatmap rows={heatmapRows} />
                    </div>
                </DashboardCard>
            </div>
        </div>
    );
}

export default AdminScanTrends;

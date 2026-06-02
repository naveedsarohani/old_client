import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Building2, Users, ShieldAlert, Percent, Bell, Ticket, Timer, AlertTriangle } from 'lucide-react';

import AdminStatCard from '../../../components/admin/AdminStatCard';
import SeverityBar from '../../../components/admin/SeverityBar';
import ScanTrendChart from '../../../components/admin/ScanTrendChart';
import DashboardCard from '../../../components/common/DashboardCard';
import Badge from '../../../components/common/Badge';
import Table from '../../../components/common/Table';

import {
    fetchAllCompanies,
    fetchGlobalIssues,
    fetchIssueStatistics,
    fetchScanTrends,
    fetchAdminEscalationOverview,
} from '../../../features/adminSlice';

import {
    computeGlobalRiskSummary,
    computeScanCoverage,
    buildSeverityDistribution,
    buildScanTrendSeries,
    sortIssuesBySeverity,
    formatDate,
    getIssueStatusColor,
} from '../../../utils/adminUtils';

/**
 * AdminOverview
 *
 * The "Power Dashboard" — top-level admin landing page.
 * Stat cards → severity bar → trend chart → recent issues table.
 */
function AdminOverview() {
    const dispatch = useDispatch();
    const { companies, issues, issueStats, scanTrends, loading, escalationOverview } = useSelector((state) => state.admin);

    useEffect(() => {
        dispatch(fetchAllCompanies());
        dispatch(fetchGlobalIssues());
        dispatch(fetchIssueStatistics());
        dispatch(fetchScanTrends());
        // Cross-tenant alerts + tickets pipeline — same source AdminAlerts
        // and AdminTickets pages read from. Backed by /admin/escalations.
        dispatch(fetchAdminEscalationOverview());
    }, [dispatch]);

    const escalationCounts = escalationOverview?.counts ?? {};
    const recentEscalationAlerts = escalationOverview?.recent_alerts ?? [];
    const recentEscalationTickets = escalationOverview?.recent_tickets ?? [];

    const riskSummary        = computeGlobalRiskSummary(issues);
    const scanCoverage       = computeScanCoverage(companies);
    const severitySegments   = buildSeverityDistribution(issues);
    const trendSeries        = buildScanTrendSeries(scanTrends);
    const recentIssues       = sortIssuesBySeverity(issues).slice(0, 8);
    const anyLoading         = Object.values(loading).some(Boolean);
    const scannedCount       = companies.filter((c) =>
        (c.domains || []).some(d => d.scanned_at != null)
    ).length;

    return (
        <div className="p-6 lg:p-8 space-y-6">
            {/* Page header */}
            <div>
                <h1 className="text-xl font-bold text-guardian-navy">Admin Overview</h1>
                <p className="text-sm text-info mt-0.5">Platform-wide security health at a glance.</p>
            </div>

            {/* ── Stat Cards Row ──────────────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <AdminStatCard
                    title="Total Companies"
                    value={companies.length}
                    subtitle="Managed on platform"
                    icon={<Building2 size={18} />}
                    iconClass="icon-globe"
                    isLoading={loading.companies}
                />
                <AdminStatCard
                    title="Total Users"
                    value={issueStats?.total_users ?? '—'}
                    subtitle="Active accounts"
                    icon={<Users size={18} />}
                    iconClass="icon-shield"
                    isLoading={loading.issueStats}
                />
                <AdminStatCard
                    title="Open Critical Issues"
                    value={riskSummary.critical}
                    subtitle={`${riskSummary.high} high · ${riskSummary.medium} medium`}
                    icon={<ShieldAlert size={18} />}
                    iconClass="text-critical bg-critical-secondary"
                    isLoading={loading.issues}
                />
                <AdminStatCard
                    title="Scan Coverage"
                    value={`${scanCoverage}%`}
                    subtitle={`${scannedCount} of ${companies.length} scanned`}
                    icon={<Percent size={18} />}
                    iconClass="text-success bg-success-secondary"
                    isLoading={loading.companies}
                />
            </div>

            {/* ── Escalation Health Row (cross-tenant alerts + tickets) ──── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <AdminStatCard
                    title="Open Alerts"
                    value={escalationCounts.open_alerts ?? '—'}
                    subtitle="Active across all companies"
                    icon={<Bell size={18} />}
                    iconClass="text-primary bg-primary-secondary"
                    isLoading={loading.escalationOverview}
                />
                <AdminStatCard
                    title="Critical Alerts"
                    value={escalationCounts.critical_alerts ?? '—'}
                    subtitle="Highest severity, unresolved"
                    icon={<AlertTriangle size={18} />}
                    iconClass="text-critical bg-critical-secondary"
                    isLoading={loading.escalationOverview}
                />
                <AdminStatCard
                    title="SLA Breached"
                    value={escalationCounts.sla_breached ?? '—'}
                    subtitle="Past SLA deadline"
                    icon={<Timer size={18} />}
                    iconClass="text-high bg-high-secondary"
                    isLoading={loading.escalationOverview}
                />
                <AdminStatCard
                    title="Open Tickets"
                    value={escalationCounts.open_tickets ?? '—'}
                    subtitle="External integrations (Jira, Slack, etc.)"
                    icon={<Ticket size={18} />}
                    iconClass="text-medium bg-medium-secondary"
                    isLoading={loading.escalationOverview}
                />
            </div>

            {/* ── Charts Row ─────────────────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <DashboardCard
                    title="Issue Severity Distribution"
                    subtitle="All companies combined"
                    infoText="Breakdown of all open security issues across the platform by severity level."
                    isLoading={loading.issues}
                >
                    <div className="mt-3">
                        <SeverityBar segments={severitySegments} />
                    </div>
                </DashboardCard>

                <DashboardCard
                    title="Scan Activity"
                    subtitle="Historical scan volume"
                    infoText="Number of scans executed across all companies over recent time periods."
                    isLoading={loading.scanTrends}
                >
                    <div className="mt-3">
                        <ScanTrendChart series={trendSeries} height={120} />
                    </div>
                </DashboardCard>
            </div>

            {/* ── Recent Escalations (alerts + tickets) ──────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <DashboardCard
                    title="Recent Alerts"
                    subtitle="Most recent unresolved alerts across all companies"
                    infoText="Live feed of the alerts table. New scoring findings, takedowns, and SLA breaches surface here first."
                    isLoading={loading.escalationOverview}
                >
                    <div className="mt-3">
                        {recentEscalationAlerts.length === 0 ? (
                            <p className="text-xs text-success italic text-center py-4">No open alerts.</p>
                        ) : (
                            <Table header={['Alert', 'Domain', 'Severity', 'SLA', 'Module']} maxHeight="280px">
                                {recentEscalationAlerts.map((a) => (
                                    <tr key={a.id} className="tr-hover">
                                        <td className="text-xs max-w-[200px] truncate">{a.title ?? a.finding_key ?? '—'}</td>
                                        <td className="text-xs text-info truncate max-w-[140px]">{a.domain_name ?? a.domain_id ?? '—'}</td>
                                        <td><Badge label={a.severity} /></td>
                                        <td><Badge label={a.sla_state ?? 'on_track'} className={a.sla_state === 'breached' ? 'critical' : a.sla_state === 'at_risk' ? 'medium' : 'success'} /></td>
                                        <td className="text-[11px] text-info">{(a.module ?? '').replace(/_/g, ' ')}</td>
                                    </tr>
                                ))}
                            </Table>
                        )}
                        <div className="mt-3 text-right">
                            <Link to="/admin/alerts" className="text-[11px] font-semibold text-primary hover:underline">View all alerts →</Link>
                        </div>
                    </div>
                </DashboardCard>

                <DashboardCard
                    title="Recent Tickets"
                    subtitle="External escalations across all integrations"
                    infoText="Tickets opened on Jira, Slack, ServiceNow, etc. via the alert escalation flow."
                    isLoading={loading.escalationOverview}
                >
                    <div className="mt-3">
                        {recentEscalationTickets.length === 0 ? (
                            <p className="text-xs text-info italic text-center py-4">No external tickets opened yet.</p>
                        ) : (
                            <Table header={['Ticket', 'Integration', 'Alert', 'Severity', 'Status']} maxHeight="280px">
                                {recentEscalationTickets.map((t) => (
                                    <tr key={t.id} className="tr-hover">
                                        <td className="text-xs font-mono">{t.external_id ?? t.id?.slice(0, 8) ?? '—'}</td>
                                        <td className="text-xs text-info">{t.integration ?? t.connection_label ?? '—'}</td>
                                        <td className="text-xs max-w-[160px] truncate">{t.alert?.title ?? '—'}</td>
                                        <td><Badge label={t.alert?.severity ?? 'info'} /></td>
                                        <td>
                                            <Badge
                                                label={t.is_likely_open ? 'Open' : 'Closed'}
                                                className={t.is_likely_open ? 'medium' : 'success'}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </Table>
                        )}
                        <div className="mt-3 text-right">
                            <Link to="/admin/tickets" className="text-[11px] font-semibold text-primary hover:underline">View all tickets →</Link>
                        </div>
                    </div>
                </DashboardCard>
            </div>

            {/* ── Recent Issues Table ────────────────────────────────────── */}
            <DashboardCard
                title="Recent Issues"
                subtitle={`${issues.length} total across platform`}
                infoText="The most recent and highest severity security issues detected globally."
                isLoading={anyLoading}
            >
                <div className="mt-3">
                    {recentIssues.length === 0 ? (
                        <p className="text-xs text-success italic text-center py-4">No issues detected — platform is clean.</p>
                    ) : (
                        <Table header={['Issue', 'Company', 'Severity', 'Status', 'Date']} maxHeight="320px">
                            {recentIssues.map((issue, i) => (
                                <tr key={issue.id ?? i} className="tr-hover">
                                    <td className="text-xs max-w-[180px] truncate">{issue.title ?? issue.check ?? '—'}</td>
                                    <td className="text-xs text-info">{issue.company_name ?? '—'}</td>
                                    <td><Badge label={issue.severity} /></td>
                                    <td><Badge label={issue.status ?? 'open'} className={getIssueStatusColor(issue.status)} /></td>
                                    <td className="text-xs text-info">{formatDate(issue.created_at)}</td>
                                </tr>
                            ))}
                        </Table>
                    )}
                </div>
            </DashboardCard>
        </div>
    );
}

export default AdminOverview;

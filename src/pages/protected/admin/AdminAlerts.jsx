import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, AlertTriangle, Timer, Activity } from 'lucide-react';

import AdminStatCard from '../../../components/admin/AdminStatCard';
import DashboardCard from '../../../components/common/DashboardCard';
import Badge from '../../../components/common/Badge';
import Table from '../../../components/common/Table';

import {
    fetchAdminAlerts,
    fetchAdminAlertStats,
} from '../../../features/adminSlice';

const selectClass =
    'border border-gray-200 rounded-lg px-3 py-1.5 text-[12px] text-gray-700 bg-white ' +
    'focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors';

/**
 * AdminAlerts
 *
 * Cross-tenant alerts queue for operators / SOC managers. Reads from the
 * /admin/alerts and /admin/alerts/stats endpoints exposed by
 * AdminEscalationController — same source of truth as the per-company
 * Alerts page so admins never see a divergent view.
 */
function AdminAlerts() {
    const dispatch = useDispatch();
    const {
        adminAlerts: alerts,
        adminAlertsMeta: meta,
        adminAlertStats: stats,
        loading,
        errors,
    } = useSelector((s) => s.admin);

    const [statusFilter, setStatusFilter] = useState('open');
    const [severityFilter, setSeverityFilter] = useState('');
    const [slaFilter, setSlaFilter] = useState('');
    const [search, setSearch] = useState('');

    const filters = useMemo(() => ({
        status:    statusFilter || undefined,
        severity:  severityFilter || undefined,
        sla_state: slaFilter || undefined,
        search:    search.trim() || undefined,
        per_page:  100,
    }), [statusFilter, severityFilter, slaFilter, search]);

    useEffect(() => {
        dispatch(fetchAdminAlerts(filters));
        dispatch(fetchAdminAlertStats());
    }, [dispatch, filters]);

    return (
        <div className="p-6 lg:p-8 space-y-6">
            <div>
                <h1 className="text-xl font-bold text-guardian-navy">All Alerts</h1>
                <p className="text-sm text-info mt-0.5">Cross-tenant alert queue. Critical findings, takedown lifecycle, SLA breaches.</p>
            </div>

            {/* KPI cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <AdminStatCard
                    title="Open Alerts"
                    value={stats?.open ?? '—'}
                    subtitle={`${stats?.total ?? 0} total in system`}
                    icon={<Bell size={18} />}
                    iconClass="text-primary bg-primary-secondary"
                    isLoading={loading.adminAlertStats}
                />
                <AdminStatCard
                    title="Critical"
                    value={stats?.critical ?? '—'}
                    subtitle="Open, severity = critical"
                    icon={<AlertTriangle size={18} />}
                    iconClass="text-critical bg-critical-secondary"
                    isLoading={loading.adminAlertStats}
                />
                <AdminStatCard
                    title="SLA Breached"
                    value={stats?.breached ?? '—'}
                    subtitle={`${stats?.at_risk ?? 0} at risk`}
                    icon={<Timer size={18} />}
                    iconClass="text-high bg-high-secondary"
                    isLoading={loading.adminAlertStats}
                />
                <AdminStatCard
                    title="High Severity"
                    value={stats?.high ?? '—'}
                    subtitle={`${stats?.medium ?? 0} medium · ${stats?.low ?? 0} low`}
                    icon={<Activity size={18} />}
                    iconClass="text-medium bg-medium-secondary"
                    isLoading={loading.adminAlertStats}
                />
            </div>

            {/* Alerts table */}
            <DashboardCard
                title="Alert Queue"
                subtitle={meta ? `${meta.total} total · page ${meta.current_page} of ${meta.last_page}` : 'Filterable view across all companies'}
                infoText="Same data source the per-company Alerts page reads from — filtered cross-tenant."
                isLoading={loading.adminAlerts}
            >
                <div className="flex flex-wrap gap-2 mt-3 mb-3">
                    <select className={selectClass} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                        <option value="">All statuses</option>
                        <option value="open">Open (non-terminal)</option>
                        <option value="acknowledged">Acknowledged</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="suppressed">Suppressed</option>
                        <option value="false_positive">False Positive</option>
                        <option value="accepted_risk">Accepted Risk</option>
                    </select>
                    <select className={selectClass} value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
                        <option value="">All severities</option>
                        <option value="critical">Critical</option>
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                    </select>
                    <select className={selectClass} value={slaFilter} onChange={(e) => setSlaFilter(e.target.value)}>
                        <option value="">All SLA states</option>
                        <option value="on_track">On track</option>
                        <option value="at_risk">At risk</option>
                        <option value="breached">Breached</option>
                    </select>
                    <input
                        type="search"
                        placeholder="Search title, finding key, asset, or domain…"
                        className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-[12px] text-gray-700 bg-white flex-1 min-w-[240px] focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {errors.adminAlerts && (
                    <div className="mb-3 p-2 bg-critical-secondary text-critical text-[12px] rounded-lg border border-critical/15">
                        {errors.adminAlerts}
                    </div>
                )}

                <Table
                    header={['Alert', 'Domain', 'Severity', 'Status', 'SLA', 'Module', 'Last Seen']}
                    maxHeight={520}
                    emptyMessage={loading.adminAlerts ? 'Loading…' : 'No alerts match the current filters.'}
                >
                    {alerts.map((a) => (
                        <tr key={a.id} className="tr-hover">
                            <td className="text-xs max-w-[260px] truncate">{a.title ?? a.finding_key ?? '—'}</td>
                            <td className="text-xs text-info truncate max-w-[160px]">{a.domain_name ?? a.domain_id ?? '—'}</td>
                            <td><Badge label={a.severity} /></td>
                            <td><Badge label={(a.status ?? '').replace(/_/g, ' ')} className={a.status === 'open' ? 'critical' : a.status === 'resolved' ? 'success' : 'info'} /></td>
                            <td>
                                <Badge
                                    label={(a.sla_state ?? 'on_track').replace(/_/g, ' ')}
                                    className={a.sla_state === 'breached' ? 'critical' : a.sla_state === 'at_risk' ? 'medium' : 'success'}
                                />
                            </td>
                            <td className="text-[11px] text-info">{(a.module ?? '').replace(/_/g, ' ')}</td>
                            <td className="text-[11px] text-info whitespace-nowrap">
                                {a.last_seen_at ? new Date(a.last_seen_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '—'}
                            </td>
                        </tr>
                    ))}
                </Table>
            </DashboardCard>
        </div>
    );
}

export default AdminAlerts;

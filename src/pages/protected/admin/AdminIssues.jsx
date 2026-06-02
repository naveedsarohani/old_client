import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';

import DashboardCard from '../../../components/common/DashboardCard';
import Badge from '../../../components/common/Badge';
import Table from '../../../components/common/Table';

import { fetchGlobalIssues, updateIssueStatus } from '../../../features/adminSlice';
import {
    sortIssuesBySeverity,
    formatDate,
    getIssueStatusColor,
    ISSUE_STATUS_OPTIONS,
} from '../../../utils/adminUtils';

/**
 * AdminIssues
 *
 * Global issues master list with severity/status filtering and inline status override.
 */
function AdminIssues() {
    const dispatch = useDispatch();
    const { issues, loading } = useSelector((state) => state.admin);

    const [sevFilter, setSevFilter]       = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');

    useEffect(() => {
        dispatch(fetchGlobalIssues());
    }, [dispatch]);

    const filtered = sortIssuesBySeverity(issues).filter((issue) => {
        if (sevFilter !== 'all' && issue.severity?.toLowerCase() !== sevFilter) return false;
        if (statusFilter !== 'all' && (issue.status?.toLowerCase() ?? 'open') !== statusFilter) return false;
        return true;
    });

    const handleStatusChange = (issueId, newStatus) => {
        dispatch(updateIssueStatus({ id: issueId, status: newStatus }));
    };

    const sevOptions    = ['all', 'critical', 'high', 'medium', 'low'];
    const statusOptions = ['all', ...ISSUE_STATUS_OPTIONS.map((o) => o.value)];

    return (
        <div className="p-6 lg:p-8 space-y-6">
            <div>
                <h1 className="text-xl font-bold text-guardian-navy">Issues</h1>
                <p className="text-sm text-info mt-0.5">{issues.length} total across all companies</p>
            </div>

            {/* ── Filter Bar ─────────────────────────────────────────────── */}
            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-info">Severity:</span>
                    <div className="flex gap-1">
                        {sevOptions.map((opt) => (
                            <button
                                key={opt}
                                onClick={() => setSevFilter(opt)}
                                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all border
                                    ${sevFilter === opt
                                        ? 'bg-guardian-navy text-white border-guardian-navy'
                                        : 'bg-gray-50 text-info border-gray-200 hover:border-gray-300'
                                    }`}
                            >
                                {opt === 'all' ? 'All' : opt.charAt(0).toUpperCase() + opt.slice(1)}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-info">Status:</span>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 bg-white text-guardian-navy focus:outline-none focus:border-primary"
                    >
                        {statusOptions.map((opt) => (
                            <option key={opt} value={opt}>
                                {opt === 'all' ? 'All Statuses' : ISSUE_STATUS_OPTIONS.find((o) => o.value === opt)?.label ?? opt}
                            </option>
                        ))}
                    </select>
                </div>

                <span className="text-xs text-info ml-auto">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</span>
            </div>

            {/* ── Issues Table ────────────────────────────────────────────── */}
            <DashboardCard
                title="All Issues"
                subtitle="Click status to override"
                isLoading={loading.issues}
            >
                <div className="mt-3">
                    {filtered.length === 0 ? (
                        <p className="text-xs text-success italic text-center py-6">
                            {issues.length === 0 ? 'No issues detected across the platform.' : 'No issues match the current filters.'}
                        </p>
                    ) : (
                        <Table header={['Issue', 'Module', 'Company', 'Severity', 'Status', 'Date']} maxHeight="540px">
                            {filtered.map((issue, i) => (
                                <tr key={issue.id ?? i} className="tr-hover">
                                    <td className="text-xs max-w-[200px] truncate font-medium">{issue.title ?? issue.check ?? '—'}</td>
                                    <td className="text-xs text-info">{issue.module ?? '—'}</td>
                                    <td className="text-xs text-info">{issue.company_name ?? '—'}</td>
                                    <td><Badge label={issue.severity} /></td>
                                    <td>
                                        <select
                                            value={issue.status?.toLowerCase() ?? 'open'}
                                            onChange={(e) => handleStatusChange(issue.id, e.target.value)}
                                            className={`px-2 py-1 rounded-md text-[11px] font-bold border-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary/30
                                                bg-${getIssueStatusColor(issue.status)}-secondary text-${getIssueStatusColor(issue.status)}`}
                                        >
                                            {ISSUE_STATUS_OPTIONS.map((opt) => (
                                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                                            ))}
                                        </select>
                                    </td>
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

export default AdminIssues;

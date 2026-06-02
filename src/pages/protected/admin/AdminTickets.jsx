import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Ticket as TicketIcon, ExternalLink } from 'lucide-react';

import DashboardCard from '../../../components/common/DashboardCard';
import Badge from '../../../components/common/Badge';
import Table from '../../../components/common/Table';

import { fetchAdminTickets } from '../../../features/adminSlice';

const selectClass =
    'border border-gray-200 rounded-lg px-3 py-1.5 text-[12px] text-gray-700 bg-white ' +
    'focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors';

/**
 * AdminTickets
 *
 * Cross-tenant ticket queue — every external escalation (Jira, Slack,
 * ServiceNow, etc.) the platform has opened via the Alerts page. Backed
 * by /admin/tickets on AdminEscalationController.
 *
 * The ticket → alert relationship is eager-loaded so each row shows the
 * source alert at a glance; clicking the external_id opens the remote
 * ticket in a new tab when the integration supplied an `external_url`.
 */
function AdminTickets() {
    const dispatch = useDispatch();
    const {
        adminTickets: tickets,
        adminTicketsMeta: meta,
        loading,
        errors,
    } = useSelector((s) => s.admin);

    const [stateFilter, setStateFilter] = useState('open');
    const [integrationFilter, setIntegrationFilter] = useState('');
    const [search, setSearch] = useState('');

    const filters = useMemo(() => ({
        state:       stateFilter || undefined,
        integration: integrationFilter || undefined,
        search:      search.trim() || undefined,
        per_page:    100,
    }), [stateFilter, integrationFilter, search]);

    useEffect(() => {
        dispatch(fetchAdminTickets(filters));
    }, [dispatch, filters]);

    const integrationOptions = useMemo(() => {
        const set = new Set();
        tickets.forEach((t) => { if (t.integration) set.add(t.integration); });
        return Array.from(set).sort();
    }, [tickets]);

    return (
        <div className="p-6 lg:p-8 space-y-6">
            <div>
                <h1 className="text-xl font-bold text-guardian-navy">All Tickets</h1>
                <p className="text-sm text-info mt-0.5">Cross-tenant ticket queue — every alert that has been escalated to an external system.</p>
            </div>

            <DashboardCard
                title={
                    <span className="inline-flex items-center gap-2">
                        <TicketIcon size={16} className="text-primary" />
                        Ticket Queue
                    </span>
                }
                subtitle={meta ? `${meta.total} tickets · page ${meta.current_page} of ${meta.last_page}` : 'Linked alerts shown inline'}
                infoText="One row per external ticket. `is_likely_open` is a best-effort guess based on the integration's external_status string."
                isLoading={loading.adminTickets}
            >
                <div className="flex flex-wrap gap-2 mt-3 mb-3">
                    <select className={selectClass} value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
                        <option value="">All states</option>
                        <option value="open">Likely open</option>
                        <option value="closed">Likely closed</option>
                    </select>
                    <select className={selectClass} value={integrationFilter} onChange={(e) => setIntegrationFilter(e.target.value)}>
                        <option value="">All integrations</option>
                        {integrationOptions.map((o) => (
                            <option key={o} value={o}>{o}</option>
                        ))}
                    </select>
                    <input
                        type="search"
                        placeholder="Search ticket ID, alert title, or finding key…"
                        className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-[12px] text-gray-700 bg-white flex-1 min-w-[240px] focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {errors.adminTickets && (
                    <div className="mb-3 p-2 bg-critical-secondary text-critical text-[12px] rounded-lg border border-critical/15">
                        {errors.adminTickets}
                    </div>
                )}

                <Table
                    header={['Ticket ID', 'Integration', 'Source Alert', 'Severity', 'External Status', 'State', 'Opened']}
                    maxHeight={520}
                    emptyMessage={loading.adminTickets ? 'Loading…' : 'No tickets match the current filters.'}
                >
                    {tickets.map((t) => (
                        <tr key={t.id} className="tr-hover">
                            <td className="text-xs font-mono">
                                {t.external_url ? (
                                    <a href={t.external_url} target="_blank" rel="noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                                        {t.external_id ?? t.id.slice(0, 8)}
                                        <ExternalLink size={10} />
                                    </a>
                                ) : (
                                    t.external_id ?? t.id.slice(0, 8)
                                )}
                            </td>
                            <td className="text-xs text-info">{t.integration ?? t.connection_label ?? '—'}</td>
                            <td className="text-xs max-w-[220px] truncate">{t.alert?.title ?? '—'}</td>
                            <td><Badge label={t.alert?.severity ?? 'info'} /></td>
                            <td className="text-[11px] text-info">{t.external_status ?? '—'}</td>
                            <td>
                                <Badge
                                    label={t.is_likely_open ? 'Open' : 'Closed'}
                                    className={t.is_likely_open ? 'medium' : 'success'}
                                />
                            </td>
                            <td className="text-[11px] text-info whitespace-nowrap">
                                {t.created_at ? new Date(t.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '—'}
                            </td>
                        </tr>
                    ))}
                </Table>
            </DashboardCard>
        </div>
    );
}

export default AdminTickets;

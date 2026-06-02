import { useState, useEffect, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, RefreshCw, X, Filter } from 'lucide-react';

import MainContent from '../components/app/MainContent';
import DashboardCard from '../components/common/DashboardCard';

import AlertTableRow from '../components/alerts/AlertTableRow';
import AlertDetailPanel from '../components/alerts/AlertDetailPanel';

import {
    fetchAlertsList, fetchAlertsStats, fetchAlertDetail, fetchAlertIntegrations,
    selectAlertsList, selectAlertsListLoading,
    selectAlertsStats,
} from '../features/alertsSlice';

const selectAlertsListError = (s) => s.alerts.listError;

import {
    AlertStatus, AlertFilterTab, SeverityOrder, ModuleKey, ModuleLabel,
    SlaState, SlaStateLabel, AlertStatusLabel,
} from '../lib/AlertingEnums';
import { severityPillClasses } from '../lib/format';

const font = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };
const ITEMS_PER_PAGE = 25;

export default function Alerts() {
    const dispatch   = useDispatch();
    const company    = useSelector((s) => s.company.company);
    const companyId  = company?.id;

    // ── Filter state ──────────────────────────────────────────────────────────
    const [activeTab,      setActiveTab]      = useState(AlertFilterTab.All);
    const [severityFilter, setSeverityFilter] = useState('all');
    const [statusFilter,   setStatusFilter]   = useState('all');
    const [moduleFilter,   setModuleFilter]   = useState('all');
    const [slaFilter,      setSlaFilter]      = useState('all');
    const [searchQuery,    setSearchQuery]    = useState('');
    const [activePills,    setActivePills]    = useState(new Set());
    const [selectedIds,    setSelectedIds]    = useState(new Set());
    const [currentPage,    setCurrentPage]    = useState(1);

    // ── Panel state ───────────────────────────────────────────────────────────
    const [panelOpen, setPanelOpen] = useState(false);

    // ── Redux selectors ───────────────────────────────────────────────────────
    const alerts    = useSelector(selectAlertsList);
    const loading   = useSelector(selectAlertsListLoading);
    const listError = useSelector(selectAlertsListError);
    const stats     = useSelector(selectAlertsStats);

    // ── Fetch all alerts once (client-side filtering handles the rest) ──────
    useEffect(() => {
        if (!companyId) return;
        dispatch(fetchAlertsList({ companyId, params: { per_page: 200 } }));
    }, [dispatch, companyId]);

    useEffect(() => {
        if (!companyId) return;
        dispatch(fetchAlertsStats(companyId));
    }, [dispatch, companyId]);

    // ── Derived tab counts from full dataset (not stats API) ────────────────
    const tabCounts = useMemo(() => {
        const arr = Array.isArray(alerts) ? alerts : [];
        return {
            all:           arr.length,
            open:          arr.filter((a) => a.status === 'open').length,
            resolved:      arr.filter((a) => a.status === 'resolved').length,
            acknowledged:  arr.filter((a) => a.status === 'acknowledged').length,
            critical:      arr.filter((a) => a.severity === 'critical').length,
            breached:      arr.filter((a) => a.sla_state === 'breached').length,
        };
    }, [alerts]);

    // ── Client-side filtering pipeline ────────────────────────────────────────
    // alerts -> tabFiltered -> dropdownFiltered -> pillFiltered -> searchedAlerts -> paginated
    const filteredAlerts = useMemo(() => {
        let result = Array.isArray(alerts) ? [...alerts] : [];

        // 1) Tab filter
        switch (activeTab) {
            case AlertFilterTab.Open:
                result = result.filter((a) => a.status === 'open');
                break;
            case AlertFilterTab.Resolved:
                result = result.filter((a) => a.status === 'resolved');
                break;
            case AlertFilterTab.Acknowledged:
                result = result.filter((a) => a.status === 'acknowledged');
                break;
            case AlertFilterTab.CriticalOnly:
                result = result.filter((a) => a.severity === 'critical');
                break;
            case AlertFilterTab.Breached:
                result = result.filter((a) => a.sla_state === 'breached');
                break;
            case AlertFilterTab.All:
            default:
                break;
        }

        // 2) Dropdown filters
        if (severityFilter !== 'all') {
            result = result.filter((a) => a.severity === severityFilter);
        }
        if (statusFilter !== 'all') {
            result = result.filter((a) => a.status === statusFilter);
        }
        if (moduleFilter !== 'all') {
            result = result.filter((a) => a.module === moduleFilter);
        }
        if (slaFilter !== 'all') {
            result = result.filter((a) => a.sla_state === slaFilter);
        }

        // 3) Severity pills (multi-select)
        if (activePills.size > 0) {
            result = result.filter((a) => activePills.has(a.severity));
        }

        // 4) Search (case-insensitive on title, affected_asset, domain_name, module, finding_key)
        const q = searchQuery.trim().toLowerCase();
        if (q) {
            result = result.filter((a) => {
                const title = (a.title || '').toLowerCase();
                const asset = (a.affected_asset || '').toLowerCase();
                const domainName = (a.domain_name || '').toLowerCase();
                const mod = (a.module || '').toLowerCase();
                const key = (a.finding_key || '').toLowerCase();
                return title.includes(q) || asset.includes(q) || domainName.includes(q) || mod.includes(q) || key.includes(q);
            });
        }

        return result;
    }, [alerts, activeTab, searchQuery, severityFilter, statusFilter, moduleFilter, slaFilter, activePills]);

    // ── Pagination on filtered results ──────────────────────────────────────
    const totalFiltered = filteredAlerts.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / ITEMS_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages) || 1;

    const paginatedAlerts = useMemo(() => {
        const start = (safePage - 1) * ITEMS_PER_PAGE;
        return filteredAlerts.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredAlerts, safePage]);

    // ── Active filter badges ──────────────────────────────────────────────────
    const activeFilters = useMemo(() => {
        const items = [];
        if (activeTab !== AlertFilterTab.All) {
            items.push({ key: 'tab', label: activeTab, clear: () => setActiveTab(AlertFilterTab.All) });
        }
        if (searchQuery.trim()) {
            items.push({ key: 'search', label: `Search: "${searchQuery.trim()}"`, clear: () => setSearchQuery('') });
        }
        if (severityFilter !== 'all') {
            items.push({
                key: 'severity',
                label: `Severity: ${severityFilter[0].toUpperCase() + severityFilter.slice(1)}`,
                clear: () => setSeverityFilter('all'),
            });
        }
        if (statusFilter !== 'all') {
            const statusLabel = AlertStatusLabel[statusFilter] || statusFilter;
            items.push({ key: 'status', label: `Status: ${statusLabel}`, clear: () => setStatusFilter('all') });
        }
        if (moduleFilter !== 'all') {
            const modLabel = ModuleLabel[moduleFilter] || moduleFilter;
            items.push({ key: 'module', label: `Module: ${modLabel}`, clear: () => setModuleFilter('all') });
        }
        if (slaFilter !== 'all') {
            const slaLabel = SlaStateLabel[slaFilter] || slaFilter;
            items.push({ key: 'sla', label: `SLA: ${slaLabel}`, clear: () => setSlaFilter('all') });
        }
        if (activePills.size > 0) {
            activePills.forEach((sev) => {
                items.push({
                    key: `pill-${sev}`,
                    label: sev[0].toUpperCase() + sev.slice(1),
                    clear: () => {
                        const next = new Set(activePills);
                        next.delete(sev);
                        setActivePills(next);
                    },
                });
            });
        }
        return items;
    }, [activeTab, searchQuery, severityFilter, statusFilter, moduleFilter, slaFilter, activePills]);

    // ── Clear all ───────────────────────────────────────────────────────────
    const clearAllFilters = useCallback(() => {
        setActiveTab(AlertFilterTab.All);
        setSeverityFilter('all');
        setStatusFilter('all');
        setModuleFilter('all');
        setSlaFilter('all');
        setSearchQuery('');
        setActivePills(new Set());
        setCurrentPage(1);
    }, []);

    const hasAnyFilter = activeFilters.length > 0;

    // ── Handlers ──────────────────────────────────────────────────────────────
    const handleSelectAll = (checked) =>
        setSelectedIds(checked ? new Set(paginatedAlerts.map((a) => a.id)) : new Set());

    const handleSelectOne = (id) => {
        const next = new Set(selectedIds);
        next.has(id) ? next.delete(id) : next.add(id);
        setSelectedIds(next);
    };

    const togglePill = (sev) => {
        const next = new Set(activePills);
        next.has(sev) ? next.delete(sev) : next.add(sev);
        setActivePills(next);
        setCurrentPage(1);
    };

    const openDetail = async (alertId) => {
        await dispatch(fetchAlertDetail(alertId));
        await dispatch(fetchAlertIntegrations(alertId));
        setPanelOpen(true);
    };

    const closePanel = () => setPanelOpen(false);

    // Severity counts for stat cards from stats API
    const statCounts = {
        critical: stats?.critical ?? 0,
        high:     stats?.high     ?? 0,
        medium:   stats?.medium   ?? 0,
        open:     stats?.open     ?? 0,
        breached: stats?.breached ?? 0,
    };

    // Dropdown option helpers
    const severityOptions = [
        { value: 'all', label: 'Severity (all)' },
        ...SeverityOrder.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) })),
    ];
    const statusOptions = [
        { value: 'all',                      label: 'Status (any)' },
        { value: AlertStatus.Open,           label: 'Open' },
        { value: AlertStatus.Acknowledged,   label: 'Acknowledged' },
        { value: AlertStatus.InProgress,     label: 'In Progress' },
        { value: AlertStatus.Resolved,       label: 'Resolved' },
        { value: AlertStatus.FalsePositive,  label: 'False Positive' },
        { value: AlertStatus.AcceptedRisk,   label: 'Accepted Risk' },
        { value: AlertStatus.Suppressed,     label: 'Suppressed' },
    ];
    const moduleOptions = [
        { value: 'all', label: 'Module (any)' },
        ...Object.values(ModuleKey).map((m) => ({ value: m, label: ModuleLabel[m] })),
    ];
    const slaOptions = [
        { value: 'all', label: 'SLA (any)' },
        { value: SlaState.OnTrack, label: 'On Track' },
        { value: SlaState.AtRisk, label: 'At Risk' },
        { value: SlaState.Breached, label: 'Breached' },
    ];

    return (
        <MainContent title="Alerts" description="Persistent findings across your environment">
            {panelOpen && <AlertDetailPanel onClose={closePanel} />}

            {/* ── Summary stat cards ── */}
            <div className="bp-summary-grid mb-4">
                <DashboardCard title="Open Alerts" infoText="Total alerts currently open">
                    <div className="text-3xl font-bold text-primary mt-2">{statCounts.open}</div>
                </DashboardCard>
                <DashboardCard title="Critical" infoText="Critical-severity open alerts" isLoading={!stats}>
                    <div className="text-3xl font-bold text-critical mt-2">{statCounts.critical}</div>
                </DashboardCard>
                <DashboardCard title="High" infoText="High-severity open alerts" isLoading={!stats}>
                    <div className="text-3xl font-bold text-high mt-2">{statCounts.high}</div>
                </DashboardCard>
                <DashboardCard title="SLA Breached" infoText="Alerts past their SLA deadline" isLoading={!stats}>
                    <div className="text-3xl font-bold text-medium mt-2">{statCounts.breached}</div>
                </DashboardCard>
            </div>

            {/* ── Filter card ── */}
            <div className="bp-card">
                {/* Tabs + dropdowns row */}
                <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                    <div className="flex items-center gap-0">
                        {[
                            { id: AlertFilterTab.All,          label: 'All Alerts',    count: tabCounts.all },
                            { id: AlertFilterTab.Open,         label: 'Open',          count: tabCounts.open },
                            { id: AlertFilterTab.Resolved,     label: 'Resolved',      count: tabCounts.resolved },
                            { id: AlertFilterTab.Acknowledged, label: 'Acknowledged',  count: tabCounts.acknowledged },
                            { id: AlertFilterTab.CriticalOnly,  label: 'Critical',      count: tabCounts.critical },
                            { id: AlertFilterTab.Breached,     label: 'SLA Breached',  count: tabCounts.breached },
                        ].map((tab, i) => (
                            <div key={tab.id} className="flex items-center">
                                {i > 0 && <div className="w-px h-3 bg-gray-200 mx-2" />}
                                <button
                                    onClick={() => { setActiveTab(tab.id); setCurrentPage(1); }}
                                    className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors border-b-2 ${activeTab === tab.id ? 'text-primary border-primary' : 'text-gray-500 border-transparent hover:text-primary'}`}
                                    style={font}
                                >
                                    {tab.label}
                                    {tab.count > 0 && (
                                        <span className="text-[10px] bg-primary-secondary text-primary px-1.5 py-0.5 rounded-full font-bold">
                                            {tab.count}
                                        </span>
                                    )}
                                </button>
                            </div>
                        ))}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {[
                            { value: severityFilter, options: severityOptions, onChange: (v) => { setSeverityFilter(v); setCurrentPage(1); } },
                            { value: statusFilter,   options: statusOptions,   onChange: (v) => { setStatusFilter(v);   setCurrentPage(1); } },
                            { value: moduleFilter,   options: moduleOptions,   onChange: (v) => { setModuleFilter(v);   setCurrentPage(1); } },
                            { value: slaFilter,      options: slaOptions,      onChange: (v) => { setSlaFilter(v);      setCurrentPage(1); } },
                        ].map((sel, i) => (
                            <select key={i} value={sel.value} onChange={(e) => sel.onChange(e.target.value)}
                                    className="h-8 text-xs pl-3 pr-7 border border-gray-200 rounded-lg bg-white text-primary font-medium cursor-pointer focus:outline-none focus:border-primary appearance-none"
                                    style={font}>
                                {sel.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                        ))}
                    </div>
                </div>

                {/* Search + pills row */}
                <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                    <div className="relative w-72">
                        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text" placeholder="Search title, finding_key, asset…"
                            value={searchQuery}
                            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-primary"
                            style={font}
                        />
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {SeverityOrder.map((sev) => (
                            <button key={sev} type="button" onClick={() => togglePill(sev)}
                                    aria-pressed={activePills.has(sev)}
                                    className={severityPillClasses(sev, activePills.has(sev))}
                                    style={font}>
                                {sev[0].toUpperCase() + sev.slice(1)}
                            </button>
                        ))}
                        <span className="text-xs text-gray-400 ml-1" style={font}>{totalFiltered} results</span>
                        <button onClick={() => companyId && dispatch(fetchAlertsList({ companyId, params: { per_page: 200 } }))}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-primary hover:bg-primary-secondary transition-colors" title="Refresh">
                            <RefreshCw size={13} />
                        </button>
                    </div>
                </div>

                {/* Active filter badges */}
                {hasAnyFilter && (
                    <div className="flex items-center gap-2 flex-wrap mb-4 pb-4 border-b border-gray-100">
                        <span className="text-[11px] text-gray-500 font-medium mr-1" style={font}>Active filters:</span>
                        {activeFilters.map((filter) => (
                            <span key={filter.key}
                                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-primary-secondary text-primary text-[11px] font-medium border border-primary/10">
                                {filter.label}
                                <button onClick={filter.clear}
                                        className="ml-0.5 hover:text-critical transition-colors"
                                        title="Remove filter">
                                    <X size={11} />
                                </button>
                            </span>
                        ))}
                        <button onClick={clearAllFilters}
                                className="text-[11px] text-critical font-medium hover:underline ml-1"
                                style={font}>
                            Clear All
                        </button>
                    </div>
                )}

                {/* Table */}
                <div className="overflow-auto themed-scroll rounded-xl border border-gray-100">
                    <table className="table w-full">
                        <thead className="sticky top-0 z-10">
                            <tr>
                                <th className="py-3 px-3 w-8">
                                    <input type="checkbox"
                                           checked={paginatedAlerts.length > 0 && selectedIds.size === paginatedAlerts.length}
                                           onChange={(e) => handleSelectAll(e.target.checked)}
                                           className="w-[14px] h-[14px] rounded border border-gray-300 cursor-pointer" />
                                </th>
                                {['Severity','Module','Title','Affected','Discovered','SLA Due','Owner','Score','Status','Actions'].map((h) => (
                                    <th key={h}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 bg-white">
                            {loading && (
                                <tr><td colSpan="11" className="py-10 text-center text-xs text-gray-400">Loading alerts…</td></tr>
                            )}
                            {!loading && listError && (
                                <tr><td colSpan="11" className="py-10 text-center text-xs text-critical">
                                    Alerts API not available yet — backend endpoints may still be deploying.
                                </td></tr>
                            )}
                            {!loading && !listError && paginatedAlerts.length === 0 && (
                                <tr>
                                    <td colSpan="11" className="py-12 text-center">
                                        <div className="flex flex-col items-center gap-2">
                                            <Filter size={24} className="text-gray-300" />
                                            <p className="text-sm text-gray-500 font-medium">No alerts match current filters</p>
                                            <p className="text-xs text-gray-400">Try adjusting your search or clearing filters</p>
                                            {hasAnyFilter && (
                                                <button onClick={clearAllFilters}
                                                        className="mt-1 px-3 py-1.5 text-xs font-medium text-primary bg-primary-secondary rounded-lg hover:bg-primary/15 transition-colors">
                                                    Clear all filters
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            )}
                            {paginatedAlerts.map((a) => (
                                <AlertTableRow
                                    key={a.id} alert={a}
                                    isSelected={selectedIds.has(a.id)}
                                    onSelect={handleSelectOne}
                                    onClick={openDetail}
                                    onActionMenu={() => openDetail(a.id)}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-4 mt-2 border-t border-gray-100">
                        <span className="text-xs text-gray-400" style={font}>
                            Page {safePage} of {totalPages} · {totalFiltered} filtered
                        </span>
                        <div className="flex items-center gap-1">
                            <button disabled={safePage === 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    className="px-3 py-1.5 text-xs font-semibold text-primary border border-primary/20 rounded-lg hover:bg-primary-secondary disabled:opacity-40 disabled:cursor-not-allowed"
                                    style={font}>
                                Previous
                            </button>
                            <button disabled={safePage === totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    className="px-3 py-1.5 text-xs font-semibold text-primary border border-primary/20 rounded-lg hover:bg-primary-secondary disabled:opacity-40 disabled:cursor-not-allowed"
                                    style={font}>
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </MainContent>
    );
}

import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Gavel, Plus, CheckCircle2, XCircle, Timer } from 'lucide-react';

import MainContent from '../../components/app/MainContent';
import DashboardCard from '../../components/common/DashboardCard';
import CasesTable from '../../components/takedown/CasesTable';
import CandidatesPanel from '../../components/takedown/CandidatesPanel';
import CaseCreateModal from '../../components/takedown/CaseCreateModal';

import {
    fetchTakedowns,
    fetchTakedownStats,
    selectTakedownCases,
    selectTakedownCasesLoading,
    selectTakedownCasesError,
    selectTakedownStats,
    selectTakedownStatsLoading,
} from '../../features/takedownSlice';
import {
    CASE_STATUS_LABELS,
    ABUSE_KIND_OPTIONS,
    SEVERITY_OPTIONS,
} from '../../utils/takedown';

// Shared select styling — mirrors the input chrome used elsewhere in the
// product (Issues, Reports). Centralising here keeps the filter row visually
// aligned across pages while ESLint is happy with a single literal.
const selectClass =
    'border border-gray-200 rounded-lg px-3 py-1.5 text-[12px] text-gray-700 bg-white ' +
    'focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors';

const Takedowns = () => {
    const dispatch = useDispatch();
    const company = useSelector((s) => s.company.company);
    const companyId = company?.id;

    const cases = useSelector((s) => selectTakedownCases(s, companyId));
    const casesLoading = useSelector((s) => selectTakedownCasesLoading(s, companyId));
    const casesError = useSelector((s) => selectTakedownCasesError(s, companyId));
    const stats = useSelector((s) => selectTakedownStats(s, companyId));
    const statsLoading = useSelector((s) => selectTakedownStatsLoading(s, companyId));

    const [showCreate, setShowCreate] = useState(false);
    const [statusFilter, setStatusFilter] = useState('');
    const [severityFilter, setSeverityFilter] = useState('');
    const [abuseKindFilter, setAbuseKindFilter] = useState('');

    // Build filter object — undefined keys are stripped by axios params.
    const filters = useMemo(() => ({
        status:     statusFilter || undefined,
        severity:   severityFilter || undefined,
        abuse_kind: abuseKindFilter || undefined,
    }), [statusFilter, severityFilter, abuseKindFilter]);

    // Single effect — fires on mount, company change, or any filter change.
    // Slice condition guard prevents in-flight duplicates.
    useEffect(() => {
        if (!companyId) return;
        dispatch(fetchTakedowns({ companyId, filters }));
        dispatch(fetchTakedownStats({ companyId }));
    }, [dispatch, companyId, filters]);

    // After create / bulk-open the slice clears stale caches, so we
    // explicitly re-trigger fetches here (the deps-based effect above
    // would otherwise skip the refresh since filters did not change).
    const refreshAfterMutation = () => {
        if (!companyId) return;
        dispatch(fetchTakedowns({ companyId, filters }));
        dispatch(fetchTakedownStats({ companyId }));
    };

    const counts = stats?.case_counts || {};
    const totalActive = (counts.open ?? 0)
        + (counts.evidence_collecting ?? 0)
        + (counts.submitting ?? 0)
        + (counts.in_progress ?? 0);

    return (
        <MainContent
            title="Domain Takedown"
            description={
                <>Active lookalike, typosquat &amp; impersonation domains surfaced from Brand Protection — ready to action for{' '}
                <strong className="text-gray-700">{company?.name || 'your company'}</strong>.</>
            }
        >
            {/* ── Action bar ───────────────────────────────────────────── */}
            <div className="flex items-center justify-end mb-4">
                <button
                    onClick={() => setShowCreate(true)}
                    disabled={!companyId}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-guardian-navy text-white text-[13px] font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                    <Plus className="w-4 h-4" />
                    Open manual case
                </button>
            </div>

            {/* ── KPI strip ────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <DashboardCard
                    cardIcon={<Gavel size={18} className="text-primary" />}
                    title="Active cases"
                    subtitle="Open / collecting / submitting / in progress"
                    isLoading={statsLoading}
                >
                    <div className="text-[28px] font-bold text-gray-800 mt-1">{totalActive}</div>
                </DashboardCard>

                <DashboardCard
                    cardIcon={<CheckCircle2 size={18} className="text-success" />}
                    title="Resolved"
                    subtitle="URL verified dead + provider confirmed"
                    isLoading={statsLoading}
                >
                    <div className="text-[28px] font-bold text-success mt-1">{counts.resolved ?? 0}</div>
                </DashboardCard>

                <DashboardCard
                    cardIcon={<XCircle size={18} className="text-critical" />}
                    title="Rejected / expired"
                    subtitle="All options exhausted"
                    isLoading={statsLoading}
                >
                    <div className="text-[28px] font-bold text-critical mt-1">
                        {(counts.rejected ?? 0) + (counts.expired ?? 0)}
                    </div>
                </DashboardCard>

                <DashboardCard
                    cardIcon={<Timer size={18} className="text-medium" />}
                    title="Median resolution"
                    subtitle="Open → verified-dead hours"
                    isLoading={statsLoading}
                >
                    <div className="text-[28px] font-bold text-gray-800 mt-1">
                        {stats?.median_resolution_hours != null
                            ? <>{stats.median_resolution_hours}<span className="text-base text-gray-400 font-medium ml-0.5">h</span></>
                            : '—'}
                    </div>
                </DashboardCard>
            </div>

            {/* ── Candidates surfaced from Brand Protection + Scoring ───── */}
            <div className="mb-6">
                <CandidatesPanel
                    companyId={companyId}
                    onCasesOpened={refreshAfterMutation}
                />
            </div>

            {/* ── Cases list ───────────────────────────────────────────── */}
            <DashboardCard
                title="Active & recent cases"
                subtitle="All takedowns opened, in progress, or recently resolved"
                infoText="Cases promoted from candidates or opened manually. Filter by status, severity, or abuse kind."
            >
                <div className="flex flex-wrap gap-2 mt-3 mb-3">
                    <select
                        className={selectClass}
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="">All statuses</option>
                        {Object.entries(CASE_STATUS_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                        ))}
                    </select>
                    <select
                        className={selectClass}
                        value={severityFilter}
                        onChange={(e) => setSeverityFilter(e.target.value)}
                    >
                        <option value="">All severities</option>
                        {SEVERITY_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                    <select
                        className={selectClass}
                        value={abuseKindFilter}
                        onChange={(e) => setAbuseKindFilter(e.target.value)}
                    >
                        <option value="">All abuse kinds</option>
                        {ABUSE_KIND_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                </div>

                {casesError && (
                    <div className="mb-3 p-2 bg-critical-secondary text-critical text-[12px] rounded-lg border border-critical/15">
                        {casesError}
                    </div>
                )}

                <CasesTable
                    cases={cases}
                    emptyMessage={casesLoading ? 'Loading…' : 'No cases match the current filters.'}
                />
            </DashboardCard>

            {showCreate && (
                <CaseCreateModal
                    onClose={() => setShowCreate(false)}
                    onCreated={() => {
                        setShowCreate(false);
                        // Slice prepended the new case + invalidated stats; refresh stats here.
                        if (companyId) dispatch(fetchTakedownStats({ companyId }));
                    }}
                />
            )}
        </MainContent>
    );
};

export default Takedowns;

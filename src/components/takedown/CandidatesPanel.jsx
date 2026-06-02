import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ShieldAlert, ScanLine } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';
import Table from '../common/Table';
import Badge from '../common/Badge';
import {
    fetchTakedownCandidates,
    bulkOpenCandidates,
    selectTakedownCandidates,
    selectTakedownCandidatesLoading,
    selectTakedownCandidatesError,
    selectTakedownBulkOpening,
} from '../../features/takedownSlice';
import { formatDate } from '../../utils/helpers';

// Human-readable label for the candidate source / threat type. Brand
// protection rows reuse `finding_key` as a coarse kind ("lookalike_domain"
// or "tld_variation"), so we can render meaningful column copy without
// branching all over the JSX.
const KIND_LABEL = {
    lookalike_domain:      'Lookalike domain',
    typosquat:             'Typosquat',
    homoglyph_domain:      'Homoglyph',
    brand_impersonation:   'Brand impersonation',
    phishing_site:         'Phishing site',
    phishing:              'Phishing',
    malware_distribution:  'Malware distribution',
    malware_url:           'Malware URL',
    fake_app_listing:      'Fake app listing',
    fraud_landing_page:    'Fraud landing page',
    tld_variation:         'TLD variation',
    pii_exposure:          'PII exposure',
    trademark_infringement: 'Trademark infringement',
    copyright_infringement: 'Copyright infringement',
};

const labelForKind = (key) =>
    KIND_LABEL[key] || (key ? key.replace(/_/g, ' ') : '—');

const SourcePill = ({ source }) => {
    if (source === 'brand_protection') {
        return (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold uppercase tracking-wide">
                <ShieldAlert size={10} />
                Brand Threat
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-info-secondary text-info text-[10px] font-semibold uppercase tracking-wide">
            <ScanLine size={10} />
            Scoring
        </span>
    );
};

const ThreatStatusBadge = ({ status }) => {
    if (!status) return <span className="text-[11px] text-info">—</span>;
    const tone = status === 'Active'
        ? 'critical'
        : status === 'Parked'
            ? 'medium'
            : 'info';
    return <Badge label={status} className={tone} />;
};

// Lists suspicious domains eligible to be promoted into takedown cases.
// Sources merged in one stream: scoring-engine findings and brand-
// protection threat domains (lookalike / typosquat / TLD variations
// currently active or parked). Multi-select + bulk-open. Already-actioned
// rows show a link to the active case instead of a checkbox.
const CandidatesPanel = ({ companyId, onCasesOpened }) => {
    const dispatch = useDispatch();
    const rows = useSelector((s) => selectTakedownCandidates(s, companyId));
    const loading = useSelector((s) => selectTakedownCandidatesLoading(s, companyId));
    const error = useSelector((s) => selectTakedownCandidatesError(s, companyId));
    const opening = useSelector(selectTakedownBulkOpening);

    const [selected, setSelected] = useState(new Set());
    const [includeActioned, setIncludeActioned] = useState(false);
    const [groupByHost, setGroupByHost] = useState(true);
    const [search, setSearch] = useState('');

    // Reload when company changes or actioned filter flips.
    useEffect(() => {
        if (!companyId) return;
        dispatch(fetchTakedownCandidates({
            companyId,
            filters: {
                include_actioned: includeActioned,
                search: search.trim() || undefined,
                per_page: 50,
            },
        }));
        setSelected(new Set());
    }, [dispatch, companyId, includeActioned]);

    // Debounced search (300ms).
    useEffect(() => {
        if (!companyId) return;
        const t = setTimeout(() => {
            dispatch(fetchTakedownCandidates({
                companyId,
                filters: {
                    include_actioned: includeActioned,
                    search: search.trim() || undefined,
                    per_page: 50,
                },
            }));
        }, 300);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    const actionable = useMemo(
        () => rows.filter((r) => !r.active_case_id),
        [rows],
    );

    const brandThreatCount = useMemo(
        () => rows.filter((r) => r.source === 'brand_protection').length,
        [rows],
    );

    const toggleOne = (id) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
        });
    };

    const toggleAll = () => {
        if (selected.size === actionable.length) {
            setSelected(new Set());
        } else {
            setSelected(new Set(actionable.map((r) => r.candidate_id)));
        }
    };

    const onBulkOpen = async () => {
        if (selected.size === 0) return;
        try {
            const result = await dispatch(bulkOpenCandidates({
                candidate_ids: Array.from(selected),
                group_by_host: groupByHost,
            })).unwrap();
            onCasesOpened?.(result?.opened ?? 0);
            setSelected(new Set());
            // Refresh candidates after bulk-open (slice cleared the cache).
            if (companyId) {
                dispatch(fetchTakedownCandidates({
                    companyId,
                    filters: {
                        include_actioned: includeActioned,
                        search: search.trim() || undefined,
                        per_page: 50,
                    },
                }));
            }
        } catch {
            /* error surfaces via selectTakedownBulkOpenError if needed */
        }
    };

    const subtitle = brandThreatCount > 0
        ? `Active lookalike, typosquat & impersonation domains from Brand Protection — merged with scoring-engine threats. ${brandThreatCount} from brand protection.`
        : 'Active lookalike, typosquat & impersonation domains from Brand Protection — merged with scoring-engine threats.';

    return (
        <DashboardCard
            title="Suspicious domains awaiting takedown"
            subtitle={subtitle}
            infoText="Brand-protection threat domains and scoring-engine findings eligible to become takedown cases. Select rows to bulk-open."
        >
            <div className="flex flex-wrap items-center justify-end gap-3 mt-2 mb-3">
                <label className="text-[11px] text-info inline-flex items-center gap-1.5">
                    <input
                        type="checkbox"
                        checked={includeActioned}
                        onChange={(e) => setIncludeActioned(e.target.checked)}
                    />
                    show actioned
                </label>
                <input
                    type="search"
                    placeholder="Search domain or title…"
                    className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-[12px] text-gray-700 bg-white w-56 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {error && (
                <div className="mb-3 p-2 bg-critical-secondary text-critical text-[12px] rounded-lg border border-critical/15">
                    {error}
                </div>
            )}

            <Table
                header={['', 'Detected', 'Suspicious domain', 'Threat type', 'Status', 'Severity', 'Action']}
                maxHeight={420}
                emptyMessage={loading
                    ? 'Loading…'
                    : 'No suspicious domains detected right now. New brand protection threats and scoring findings will appear here automatically.'}
            >
                {rows.map((r) => {
                    const inCase = r.active_case_id;
                    return (
                        <tr key={r.candidate_id} className="tr-hover">
                            <td className="w-8">
                                {!inCase && (
                                    <input
                                        type="checkbox"
                                        checked={selected.has(r.candidate_id)}
                                        onChange={() => toggleOne(r.candidate_id)}
                                    />
                                )}
                            </td>
                            <td className="text-[11px] text-info whitespace-nowrap">
                                {formatDate(r.detected_at)}
                            </td>
                            <td>
                                <div className="text-[13px] font-medium text-gray-800 font-mono truncate max-w-xs">
                                    {r.affected_asset || '—'}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                    {r.parent_domain && (
                                        <span className="text-[10px] text-info">
                                            impersonating <strong className="text-gray-600">{r.parent_domain}</strong>
                                        </span>
                                    )}
                                    {r.registrar && (
                                        <span className="text-[10px] text-info">
                                            · {r.registrar}
                                        </span>
                                    )}
                                </div>
                            </td>
                            <td>
                                <div className="flex items-center gap-1.5">
                                    <SourcePill source={r.source} />
                                </div>
                                <div className="text-[11px] text-gray-700 mt-1">
                                    {labelForKind(r.finding_key)}
                                </div>
                            </td>
                            <td>
                                <ThreatStatusBadge status={r.threat_status} />
                            </td>
                            <td><Badge label={r.severity} className={r.severity} /></td>
                            <td>
                                {inCase ? (
                                    <Link
                                        to={`/takedowns/${inCase}`}
                                        className="text-[11px] text-info underline hover:text-gray-700"
                                    >
                                        in case {inCase}
                                    </Link>
                                ) : (
                                    <span className="text-[11px] text-info">select to open</span>
                                )}
                            </td>
                        </tr>
                    );
                })}
            </Table>

            <div className="mt-3 pt-3 border-t border-gray-100 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
                <div className="text-[11px] text-info">
                    {actionable.length > 0 && (
                        <label className="inline-flex items-center gap-1.5 mr-3">
                            <input
                                type="checkbox"
                                checked={selected.size === actionable.length}
                                onChange={toggleAll}
                            />
                            select all ({actionable.length})
                        </label>
                    )}
                    {selected.size > 0
                        ? <>Selected <strong>{selected.size}</strong> domain{selected.size === 1 ? '' : 's'}.</>
                        : <>Select rows to bulk-open takedown cases.</>}
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                    <label className="text-[11px] text-info inline-flex items-center gap-1.5">
                        <input
                            type="checkbox"
                            checked={groupByHost}
                            onChange={(e) => setGroupByHost(e.target.checked)}
                        />
                        group sibling URLs into one case
                    </label>
                    <button
                        onClick={onBulkOpen}
                        disabled={selected.size === 0 || opening}
                        className="px-3 py-1.5 rounded-lg bg-guardian-navy text-white text-[12px] font-medium disabled:opacity-50 hover:opacity-90 transition-opacity"
                    >
                        {opening ? 'Opening…' : `Open takedown for ${selected.size || 0}`}
                    </button>
                </div>
            </div>
        </DashboardCard>
    );
};

export default CandidatesPanel;

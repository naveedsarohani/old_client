import { useState, useMemo, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
    Target, Layers, Activity, ShieldAlert, Filter, Search,
    Download, ExternalLink, ChevronDown, ChevronRight, X, CircleDot,
} from 'lucide-react';

import useResolvedDomain from '../../../hooks/useResolvedDomain';
import MainContent from '../../../components/app/MainContent';
import DashboardCard from '../../../components/common/DashboardCard';
import Badge from '../../../components/common/Badge';
import SidePanel from '../../../components/common/SidePanel';
import { fetchMitreData, selectMitreEntry } from '../../../features/mitreSlice';
import { generateScoring, selectScoringByDomain } from '../../../features/scoringSlice';
import { mitreAPI } from '../../../services/api';

// ---------------------------------------------------------------------------
// ATT&CK Enterprise tactics — canonical kill-chain order
// ---------------------------------------------------------------------------
const ENTERPRISE_TACTICS = [
    { id: 'TA0043', name: 'Reconnaissance' },
    { id: 'TA0042', name: 'Resource Development' },
    { id: 'TA0001', name: 'Initial Access' },
    { id: 'TA0002', name: 'Execution' },
    { id: 'TA0003', name: 'Persistence' },
    { id: 'TA0004', name: 'Privilege Escalation' },
    { id: 'TA0005', name: 'Defense Evasion' },
    { id: 'TA0006', name: 'Credential Access' },
    { id: 'TA0007', name: 'Discovery' },
    { id: 'TA0008', name: 'Lateral Movement' },
    { id: 'TA0009', name: 'Collection' },
    { id: 'TA0011', name: 'Command and Control' },
    { id: 'TA0010', name: 'Exfiltration' },
    { id: 'TA0040', name: 'Impact' },
];

const ATTACK_TECHNIQUE_TOTAL = 188;

// ---------------------------------------------------------------------------
// Color helpers — uses project color tokens only
// ---------------------------------------------------------------------------
function relStyle(rels = []) {
    if (rels.includes('enables')) {
        return {
            cell: 'bg-critical-secondary border-critical/20 hover:border-critical/40',
            badge: 'critical',
            dot: 'bg-critical',
            label: 'Enables',
        };
    }
    if (rels.includes('facilitates')) {
        return {
            cell: 'bg-medium-secondary border-medium/20 hover:border-medium/40',
            badge: 'medium',
            dot: 'bg-medium',
            label: 'Facilitates',
        };
    }
    return {
        cell: 'bg-info-secondary border-info/20 hover:border-info/40',
        badge: 'info',
        dot: 'bg-info',
        label: 'Indicates',
    };
}

// Count all unique finding_keys across the entire coverage (used for stat card)
function countUniqueFindingKeys(attackCoverage) {
    if (!attackCoverage?.by_tactic) return 0;
    const seen = new Set();
    for (const tactic of Object.values(attackCoverage.by_tactic)) {
        for (const tech of Object.values(tactic.techniques)) {
            (tech.finding_keys ?? []).forEach((k) => seen.add(k));
        }
    }
    return seen.size;
}

// ---------------------------------------------------------------------------
// Matrix grid
// ---------------------------------------------------------------------------
function MatrixGrid({ coverage, onTechniqueClick }) {
    const columns = ENTERPRISE_TACTICS.map((t) => {
        const tactic = coverage?.by_tactic?.[t.id];
        const techniques = tactic
            ? Object.entries(tactic.techniques).sort((a, b) => b[1].finding_count - a[1].finding_count)
            : [];
        return { ...t, techniques, covered: !!tactic };
    });

    return (
        <div className="overflow-x-auto themed-scroll">
            <div className="p-4" style={{ minWidth: '1540px' }}>
                <div
                    className="grid gap-2"
                    style={{ gridTemplateColumns: 'repeat(14, minmax(108px, 1fr))' }}
                >
                    {columns.map((col) => (
                        <div key={col.id} className="flex flex-col">
                            {/* Tactic header */}
                            <div
                                className={[
                                    'px-2 py-2 rounded-lg text-center border transition-colors',
                                    col.covered
                                        ? 'bg-primary text-white border-primary'
                                        : 'bg-gray-100 text-gray-400 border-gray-200',
                                ].join(' ')}
                            >
                                <div className={`text-[9px] uppercase tracking-wider font-mono ${col.covered ? 'text-white/70' : 'text-gray-400'}`}>
                                    {col.id}
                                </div>
                                <div className="text-[11px] font-semibold leading-tight mt-0.5">
                                    {col.name}
                                </div>
                                <div className={`text-[9px] mt-1 ${col.covered ? 'text-white/70' : 'text-gray-400'}`}>
                                    {col.techniques.length}{' '}
                                    {col.techniques.length === 1 ? 'tech' : 'techs'}
                                </div>
                            </div>

                            {/* Technique cells */}
                            <div className="mt-1.5 space-y-1">
                                {col.techniques.map(([techId, tech]) => {
                                    const s = relStyle(tech.relationships);
                                    return (
                                        <button
                                            key={techId}
                                            onClick={() => onTechniqueClick(col.id, techId)}
                                            className={[
                                                'w-full text-left px-2 py-1.5 rounded-md border transition-all duration-150',
                                                s.cell,
                                            ].join(' ')}
                                        >
                                            <div className="flex items-center justify-between gap-1 mb-0.5">
                                                <span className="text-[9px] font-mono text-gray-500">
                                                    {techId}
                                                </span>
                                                <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
                                            </div>
                                            <div className="text-[10px] font-semibold text-gray-800 leading-tight">
                                                {tech.technique_name}
                                            </div>
                                            <div className="text-[9px] text-gray-400 mt-0.5">
                                                {tech.finding_count}{' '}
                                                {tech.finding_count === 1 ? 'finding' : 'findings'}
                                            </div>
                                        </button>
                                    );
                                })}
                                {col.techniques.length === 0 && (
                                    <div className="px-2 py-3 rounded-md border border-dashed border-gray-200 text-center">
                                        <CircleDot className="h-3 w-3 text-gray-300 mx-auto" />
                                        <div className="text-[9px] text-gray-300 mt-1">No exposure</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Per-tactic breakdown card
// ---------------------------------------------------------------------------
function TacticCard({ tacticId, tactic, onTechniqueClick }) {
    const [open, setOpen] = useState(true);
    const techniques = Object.entries(tactic.techniques).sort(
        (a, b) => b[1].finding_count - a[1].finding_count
    );

    return (
        <DashboardCard
            title={tactic.tactic_name}
            textLabel={`${tactic.technique_count} technique${tactic.technique_count !== 1 ? 's' : ''} · ${tactic.finding_count} finding${tactic.finding_count !== 1 ? 's' : ''}`}
        >
            <div className="mt-[-8px]">
                <button
                    onClick={() => setOpen(!open)}
                    className="w-full flex items-center justify-between py-1.5 text-[10px] font-mono text-gray-400 uppercase tracking-wider hover:text-gray-600 transition-colors"
                >
                    <span>{tacticId}</span>
                    {open
                        ? <ChevronDown className="h-3.5 w-3.5" />
                        : <ChevronRight className="h-3.5 w-3.5" />
                    }
                </button>

                {open && (
                    <div className="divide-y divide-gray-50">
                        {techniques.map(([techId, tech]) => {
                            const s = relStyle(tech.relationships);
                            return (
                                <button
                                    key={techId}
                                    onClick={() => onTechniqueClick(tacticId, techId)}
                                    className="w-full flex items-start justify-between gap-3 py-2.5 text-left hover:bg-gray-50 transition-colors rounded px-1"
                                >
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="text-[10px] font-mono text-gray-400">{techId}</span>
                                            <span className="text-xs font-semibold text-gray-800 truncate">{tech.technique_name}</span>
                                        </div>
                                        <div className="mt-1 flex flex-wrap gap-1">
                                            {(tech.finding_keys ?? []).slice(0, 3).map((k) => (
                                                <span
                                                    key={k}
                                                    className="text-[9px] px-1.5 py-0.5 rounded bg-info-secondary text-info font-mono"
                                                >
                                                    {k}
                                                </span>
                                            ))}
                                            {(tech.finding_keys ?? []).length > 3 && (
                                                <span className="text-[9px] text-gray-400">
                                                    +{tech.finding_keys.length - 3} more
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                        <Badge label={s.label} className={s.badge} />
                                        <span className="text-[10px] text-gray-400">
                                            {tech.finding_count}{' '}
                                            {tech.finding_count === 1 ? 'finding' : 'findings'}
                                        </span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </DashboardCard>
    );
}

// ---------------------------------------------------------------------------
// Technique detail side panel
// Real API returns findings:[] so we show finding_keys from the technique object
// ---------------------------------------------------------------------------
function TechniquePanel({ data, onClose }) {
    const s = relStyle(data.technique.relationships);
    const findingKeys = data.technique.finding_keys ?? [];

    const relationshipExplainer = data.technique.relationships.includes('enables')
        ? 'An attacker can exercise this technique directly using these findings.'
        : data.technique.relationships.includes('facilitates')
            ? 'These findings make the technique easier or more likely; not sufficient on their own.'
            : 'These findings suggest preparation for this technique may already be under way.';

    return (
        <SidePanel
            title={`${data.techniqueId} · ${data.technique.technique_name}`}
            subtitle={`${data.tacticId} · ${data.tacticName}`}
            onClose={onClose}
        >
            <div className="p-[14px_18px] space-y-4">
                {/* Relationship badge + MITRE link */}
                <div className="flex items-center gap-2 flex-wrap">
                    <Badge label={s.label} className={s.badge} />
                    <a
                        href={`https://attack.mitre.org/techniques/${data.techniqueId.replace('.', '/')}/`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs inline-flex items-center gap-1 text-primary hover:underline"
                    >
                        ATT&amp;CK reference <ExternalLink className="h-3 w-3" />
                    </a>
                </div>

                {/* Relationship explainer */}
                <div className="text-[13px] text-gray-600 leading-relaxed bg-info-secondary rounded-lg p-3">
                    <span className="font-semibold text-gray-800">{s.label} — </span>
                    {relationshipExplainer}
                </div>

                {/* Finding keys — the API returns finding_keys per technique */}
                <div>
                    <p className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold mb-2">
                        {findingKeys.length} mapped{' '}
                        {findingKeys.length === 1 ? 'finding' : 'findings'}
                    </p>
                    {findingKeys.length > 0 ? (
                        <div className="space-y-1.5">
                            {findingKeys.map((key) => (
                                <div
                                    key={key}
                                    className="flex items-center gap-2 rounded-lg border border-gray-100 bg-white px-3 py-2.5 shadow-sm"
                                >
                                    <div
                                        className={`h-2 w-2 rounded-full flex-shrink-0 ${s.dot}`}
                                    />
                                    <span className="text-[12px] font-mono text-gray-700 break-all">
                                        {key}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-[12px] text-gray-400 text-center py-4">
                            No findings mapped to this technique.
                        </p>
                    )}
                </div>

                {/* Meta */}
                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-info-secondary rounded p-2">
                        <div className="text-[9px] text-gray-500 font-semibold uppercase">Technique ID</div>
                        <div className="text-[11px] font-bold text-gray-700 font-mono">{data.techniqueId}</div>
                    </div>
                    <div className="bg-info-secondary rounded p-2">
                        <div className="text-[9px] text-gray-500 font-semibold uppercase">Tactic</div>
                        <div className="text-[11px] font-bold text-gray-700">{data.tacticName}</div>
                    </div>
                </div>

                <p className="text-[10px] text-gray-300 pt-2 border-t border-gray-100">
                    Mapping source: GuardianGaze · config/mitre_attack.yaml
                </p>
            </div>
        </SidePanel>
    );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------
function MitreAttack() {
    const dispatch = useDispatch();
    // Centralized selected domain — single source of truth (Header switcher)
    const { domainId, selectedDomain } = useResolvedDomain();

    const { company, loading: companyLoading } = useSelector((state) => state.company);
    // Real company ID comes from Redux, not from the URL param
    const realCompanyId = company?.id;

    const { loading, data, error } = useSelector((state) => selectMitreEntry(state, domainId));

    // ── Page-level data loading (cache-aware via mitreSlice condition guard) ───
    useEffect(() => {
        if (!domainId) return;
        dispatch(fetchMitreData({ domainId, companyId: realCompanyId }));
    }, [dispatch, domainId, realCompanyId]);

    const [relFilter, setRelFilter] = useState('all');
    const [query, setQuery] = useState('');
    const [selectedTechnique, setSelectedTechnique] = useState(null);

    const domainName =
        selectedDomain?.domain ||
        selectedDomain?.name ||
        'company.com';

    // The dedicated MITRE endpoint returns tactic_count:0 when no scoring run exists yet.
    // Fall back to attack_coverage from the scoring response which always contains it.
    // ?? alone doesn't work because { tactic_count: 0 } is truthy — check tactic_count > 0.
    const scoringData = useSelector((state) => selectScoringByDomain(state, domainId));
    const mitreCoverage   = data?.attack_coverage?.tactic_count > 0 ? data.attack_coverage : null;
    const scoringCoverage = scoringData?.attack_coverage?.tactic_count > 0 ? scoringData.attack_coverage : null;
    const attackCoverage  = mitreCoverage ?? scoringCoverage ?? null;
    const companyName = data?.company_name ?? scoringData?.company_name ?? null;
    const meta = data?.meta ?? null;

    // Count unique finding_keys across all techniques (findings[] is always [] in this API)
    const uniqueFindingKeysCount = useMemo(
        () => countUniqueFindingKeys(attackCoverage),
        [attackCoverage]
    );

    // Filtered coverage based on relationship filter + search
    const filteredCoverage = useMemo(() => {
        if (!attackCoverage?.by_tactic) return { by_tactic: {} };
        const byTactic = {};
        for (const [tid, tactic] of Object.entries(attackCoverage.by_tactic)) {
            const techs = {};
            for (const [techId, tech] of Object.entries(tactic.techniques)) {
                const passRel = relFilter === 'all' || tech.relationships.includes(relFilter);
                const haystack =
                    `${techId} ${tech.technique_name} ${(tech.finding_keys ?? []).join(' ')}`.toLowerCase();
                const passSearch = query === '' || haystack.includes(query.toLowerCase());
                if (passRel && passSearch) techs[techId] = tech;
            }
            if (Object.keys(techs).length > 0) {
                byTactic[tid] = {
                    ...tactic,
                    techniques: techs,
                    technique_count: Object.keys(techs).length,
                    finding_count: Object.values(techs).reduce((s, t) => s + t.finding_count, 0),
                };
            }
        }
        return { ...attackCoverage, by_tactic: byTactic };
    }, [attackCoverage, relFilter, query]);

    const topTactic = useMemo(() => {
        if (!attackCoverage?.by_tactic) return null;
        let best = null;
        for (const [, t] of Object.entries(attackCoverage.by_tactic)) {
            if (!best || t.technique_count > best.count) {
                best = { name: t.tactic_name, count: t.technique_count };
            }
        }
        return best;
    }, [attackCoverage]);

    const coveragePct = attackCoverage?.technique_count
        ? Math.round((attackCoverage.technique_count / ATTACK_TECHNIQUE_TOTAL) * 1000) / 10
        : 0;

    // Drawer data — finding_keys come from the technique object itself
    const drawerData = useMemo(() => {
        if (!selectedTechnique || !attackCoverage?.by_tactic) return null;
        const tactic = attackCoverage.by_tactic[selectedTechnique.tacticId];
        if (!tactic) return null;
        const technique = tactic.techniques[selectedTechnique.techniqueId];
        if (!technique) return null;
        return {
            tacticId: selectedTechnique.tacticId,
            tacticName: tactic.tactic_name,
            techniqueId: selectedTechnique.techniqueId,
            technique,
        };
    }, [selectedTechnique, attackCoverage]);

    const handleExport = async () => {
        if (!realCompanyId) return;
        try {
            const res = await mitreAPI.exportNavigatorLayer(realCompanyId);
            const url = URL.createObjectURL(res.data);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${companyName || domainName}-attack-layer.json`;
            a.click();
            URL.revokeObjectURL(url);
        } catch {
            // Export endpoint not yet available — silent fail
        }
    };

    const anyLoading = loading || companyLoading;

    return (
        <MainContent
            title="MITRE ATT&CK"
            description={
                <>
                    Techniques exposed for:{' '}
                    <strong className="text-gray-700">
                        {companyName || domainName}
                    </strong>
                </>
            }
            isLoading={companyLoading}
        >
            {drawerData && (
                <TechniquePanel
                    data={drawerData}
                    onClose={() => setSelectedTechnique(null)}
                />
            )}

            <div className="bp-page">
                <div className="bp-content">

                    {/* ── Header actions row ── */}
                    <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
                        <div className="flex items-center gap-2 text-xs text-gray-400">
                            <Target className="h-3.5 w-3.5" />
                            <span>ATT&amp;CK Enterprise</span>
                            {attackCoverage?.attack_version && (
                                <>
                                    <span className="text-gray-200">·</span>
                                    <span>{attackCoverage.attack_version}</span>
                                </>
                            )}
                            {meta?.engine_version && (
                                <>
                                    <span className="text-gray-200">·</span>
                                    <span>engine {meta.engine_version}</span>
                                </>
                            )}
                            {meta?.generated_at && (
                                <>
                                    <span className="text-gray-200">·</span>
                                    <span>{new Date(meta.generated_at).toLocaleDateString()}</span>
                                </>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={handleExport}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:border-primary hover:text-primary transition-colors"
                                style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                            >
                                <Download className="h-3.5 w-3.5" />
                                Export Navigator layer
                            </button>
                            <a
                                href="https://attack.mitre.org/"
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-primary transition-colors"
                            >
                                ATT&amp;CK reference <ExternalLink className="h-3 w-3" />
                            </a>
                        </div>
                    </div>

                    {/* ── Error state — only show when no fallback data is available ── */}
                    {error && !anyLoading && !attackCoverage && (
                        <div className="bp-card p-4 mb-4 text-center text-sm text-gray-400">
                            Could not load MITRE ATT&amp;CK data for this domain.
                        </div>
                    )}

                    {/* ── 4-card summary grid ── */}
                    <div className="bp-summary-grid">

                        <DashboardCard
                            cardIcon={<Layers />}
                            cardIconClass="icon-globe"
                            title="Tactics Covered"
                            subtitle={`of ${ENTERPRISE_TACTICS.length} ATT&CK Enterprise`}
                            infoText="ATT&CK tactic categories that have at least one technique mapped from your scored findings."
                            isLoading={anyLoading}
                        >
                            <div className="text-3xl font-bold text-primary mt-2">
                                {attackCoverage?.tactic_count ?? 0}
                            </div>
                        </DashboardCard>

                        <DashboardCard
                            cardIcon={<Activity />}
                            cardIconClass="icon-globe"
                            title="Techniques Exposed"
                            subtitle={`${coveragePct}% of ATT&CK Enterprise`}
                            infoText="Unique ATT&CK techniques your external posture exposes, driven by scored findings only."
                            isLoading={anyLoading}
                        >
                            <div className="text-3xl font-bold text-primary mt-2">
                                {attackCoverage?.technique_count ?? 0}
                            </div>
                        </DashboardCard>

                        <DashboardCard
                            cardIcon={<Target />}
                            cardIconClass="icon-shield"
                            title="Top Tactic"
                            subtitle={topTactic ? `${topTactic.count} technique${topTactic.count !== 1 ? 's' : ''}` : 'no exposure'}
                            label={topTactic ? 'High' : undefined}
                            infoText="The ATT&CK tactic with the most exposed techniques — your broadest attack surface area."
                            isLoading={anyLoading}
                        >
                            <div className="text-sm font-semibold text-gray-700 mt-2 truncate">
                                {topTactic?.name ?? '—'}
                            </div>
                        </DashboardCard>

                        <DashboardCard
                            cardIcon={<ShieldAlert />}
                            cardIconClass="icon-shield"
                            title="Findings Mapped"
                            subtitle="unique finding keys across all techniques"
                            infoText="Number of distinct security findings that are mapped to at least one ATT&CK technique."
                            isLoading={anyLoading}
                        >
                            <div className="text-3xl font-bold text-primary mt-2">
                                {uniqueFindingKeysCount}
                            </div>
                        </DashboardCard>

                    </div>

                    {/* ── Filter bar ── */}
                    <div className="bp-card px-4 py-3 flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-1.5 text-xs text-gray-400 uppercase tracking-wider">
                            <Filter className="h-3.5 w-3.5" />
                            Filter
                        </div>

                        <div className="flex items-center gap-1.5">
                            {[
                                { v: 'all', label: 'All' },
                                { v: 'enables', label: 'Enables' },
                                { v: 'facilitates', label: 'Facilitates' },
                                { v: 'indicates', label: 'Indicates' },
                            ].map((opt) => (
                                <button
                                    key={opt.v}
                                    onClick={() => setRelFilter(opt.v)}
                                    className={[
                                        'px-3 py-1 text-xs rounded-full border transition-colors',
                                        relFilter === opt.v
                                            ? 'bg-primary text-white border-primary'
                                            : 'bg-white text-gray-500 border-gray-200 hover:border-primary hover:text-primary',
                                    ].join(' ')}
                                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex-grow" />

                        {/* Search */}
                        <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search T-ID, technique, finding key…"
                                className="pl-8 pr-7 py-1.5 text-xs rounded-lg border border-gray-200 bg-white w-64 focus:outline-none focus:border-primary transition-colors"
                            />
                            {query && (
                                <button
                                    onClick={() => setQuery('')}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            )}
                        </div>

                        {/* Legend */}
                        <div className="flex items-center gap-3 text-[11px] text-gray-500">
                            <LegendDot color="bg-critical" label="Enables" />
                            <LegendDot color="bg-medium" label="Facilitates" />
                            <LegendDot color="bg-info" label="Indicates" />
                        </div>
                    </div>

                    {/* ── No-data empty state (domains not scanned yet) ── */}
                    {!anyLoading && attackCoverage && attackCoverage.tactic_count === 0 && (
                        <div className="bp-card p-10 flex flex-col items-center gap-3 text-center">
                            <div className="w-12 h-12 rounded-full bg-info-secondary flex items-center justify-center">
                                <Target className="h-6 w-6 text-info" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-gray-700">No MITRE ATT&amp;CK mapping found</p>
                                <p className="text-xs text-gray-400 mt-1 max-w-sm">
                                    {(meta?.domains_included ?? 0) === 0
                                        ? 'No domains have been included in MITRE mapping yet. Complete a full domain scan first.'
                                        : 'Mapping is still being generated. Check back shortly after the scan completes.'}
                                </p>
                            </div>
                            {(meta?.domains_included ?? 0) === 0 && (
                                <div className="flex items-center gap-1.5 text-[11px] text-gray-400 bg-info-secondary rounded-lg px-3 py-1.5">
                                    <span className="font-semibold">Domains included:</span>
                                    <span>{meta?.domains_included ?? 0}</span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ── ATT&CK Matrix (only when there is data) ── */}
                    {(!attackCoverage || attackCoverage.tactic_count > 0) && (
                        <div className="bp-card overflow-hidden">
                            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
                                <div>
                                    <p className="bp-card-title">Tactic × Technique Heat-Map</p>
                                    <p className="text-xs text-gray-400 mt-0.5">
                                        Each cell is an ATT&amp;CK technique your external posture exposes. Click to see the mapped findings.
                                    </p>
                                </div>
                                {anyLoading && (
                                    <span className="text-xs text-gray-400 animate-pulse">Loading…</span>
                                )}
                            </div>

                            {attackCoverage ? (
                                <MatrixGrid
                                    coverage={filteredCoverage}
                                    onTechniqueClick={(tacticId, techniqueId) =>
                                        setSelectedTechnique({ tacticId, techniqueId })
                                    }
                                />
                            ) : (
                                !anyLoading && (
                                    <div className="py-12 text-center text-sm text-gray-400">
                                        No MITRE ATT&amp;CK data available yet.
                                    </div>
                                )
                            )}
                        </div>
                    )}

                    {/* ── Per-tactic breakdown cards ── */}
                    {Object.keys(filteredCoverage?.by_tactic ?? {}).length > 0 && (
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                            {Object.entries(filteredCoverage.by_tactic)
                                .sort((a, b) => b[1].technique_count - a[1].technique_count)
                                .map(([tid, tactic]) => (
                                    <TacticCard
                                        key={tid}
                                        tacticId={tid}
                                        tactic={tactic}
                                        onTechniqueClick={(techniqueId) =>
                                            setSelectedTechnique({ tacticId: tid, techniqueId })
                                        }
                                    />
                                ))}
                        </div>
                    )}

                    {!anyLoading &&
                        attackCoverage &&
                        attackCoverage.tactic_count > 0 &&
                        Object.keys(filteredCoverage?.by_tactic ?? {}).length === 0 && (
                            <div className="bp-card p-8 text-center text-sm text-gray-400">
                                No techniques match the current filter.
                            </div>
                        )}

                </div>
            </div>
        </MainContent>
    );
}

function LegendDot({ color, label }) {
    return (
        <span className="inline-flex items-center gap-1.5">
            <span className={`inline-block h-2 w-2 rounded-full ${color}`} />
            {label}
        </span>
    );
}

export default MitreAttack;

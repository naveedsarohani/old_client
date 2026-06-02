/**
 * Format a risk score for display: parse → round → integer.
 * Returns 0 for non-finite values. Never appends %.
 */
export const formatRiskScore = (score) =>
    Number.isFinite(Number(score)) ? Math.round(Number(score)) : 0;

export const normalizeTierLabel = (value) => {
    if (!value) return 'Safe';
    const raw = String(value).replace(/_/g, ' ').toLowerCase();
    if (raw === 'healthy') return 'Safe';
    if (raw === 'moderate') return 'Moderate';
    if (raw === 'medium') return 'Medium';
    if (raw === 'high') return 'High';
    if (raw === 'critical') return 'Critical';
    if (raw === 'completed' || raw === 'checked') return 'Safe';
    return raw.replace(/\b\w/g, (c) => c.toUpperCase());
};

export const getScoreValue = (scoreData, fallback = 0) => {
    const value = scoreData?.risk ?? scoreData?.risk_score ?? scoreData?.score ?? fallback;
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number) : fallback;
};

export const getOverallScoreValue = (record, fallback = 0) => {
    const value = record?.overall?.risk_score ?? record?.risk_score ?? record?.score ?? fallback;
    const number = Number(value);
    return Number.isFinite(number) ? Math.round(number) : fallback;
};

export const getScoreTier = (record, moduleScore) => normalizeTierLabel(
    moduleScore?.tier || moduleScore?.risk_level || moduleScore?.status_label || record?.overall?.tier || record?.tier
);

export const getBackendFindingsForModule = (record, moduleName) => {
    const findings = record?.scored_findings || record?.top_risks || [];
    if (!moduleName) return findings;
    return findings.filter((finding) => finding.module === moduleName || finding.source_module === moduleName);
};

export const getFindingBreakdown = (findings = []) => findings.map((finding) => ({
    label: finding.title || finding.finding_key || 'Finding',
    points: finding.final_score ?? finding.base_score ?? 0,
    level: normalizeTierLabel(finding.severity),
}));

export const getBackendSeverity = (moduleScore = {}) => moduleScore.severity_breakdown || {};

/* ── Matrix cells from backend ────────────────────────────────────────────── */
export const getMatrixCells = (record) => {
    // Prefer explicit risk_matrix.cells if available
    const explicitCells = record?.risk_matrix?.cells;
    if (Array.isArray(explicitCells) && explicitCells.length > 0) return explicitCells;

    // Derive from scored_findings[].matrix_cell
    const findings = record?.scored_findings || [];
    if (!Array.isArray(findings) || findings.length === 0) return [];

    const cellMap = {};
    findings.forEach((f) => {
        const mc = f.matrix_cell;
        if (!mc) return;
        const sev = String(mc.severity || f.severity || 'low').toLowerCase();
        const av = String(mc.asset_value || mc.assetValue || f.asset_value || f.assetValue || 'low').toLowerCase();
        const key = `${sev}::${av}`;
        if (!cellMap[key]) {
            cellMap[key] = {
                severity: sev,
                asset_value: av,
                priority: mc.priority || 'P3',
                action: mc.action || '',
                finding_count: 0,
            };
        }
        cellMap[key].finding_count += 1;
    });
    return Object.values(cellMap);
};

export const getMatrixSummary = (record) => record?.matrix_summary || [];

/* ── Extract risk score from any record shape ──────────────────────────────── */
export const getRecordRiskScore = (record) => {
    if (!record) return 0;
    // Module-level response: record.module_score.risk
    const moduleScore = record.module_score?.risk ?? record.module_score?.risk_score;
    if (Number.isFinite(Number(moduleScore))) return Number(moduleScore);
    // Flat record: record.risk_score / record.risk / record.score
    const flatScore = record.risk_score ?? record.risk ?? record.score ?? 0;
    return Number.isFinite(Number(flatScore)) ? Number(flatScore) : 0;
};

/* ── Trend source for TrendIndicator ────────────────────────────────────────── */
/**
 * Returns a trend object suitable for TrendIndicator / ModuleScoreCard.
 * Priority: explicit backend trend object → history records derivation.
 * historyRecords is the full array of backend scoring records for a module.
 */
export const getTrendSource = (record, moduleScore, historyRecords) => {
    const ownTrend = moduleScore?.trend || moduleScore?.history;
    if (ownTrend && (ownTrend.direction || ownTrend.delta != null)) return { ...ownTrend };

    const recTrend = record?.trend || record?.history || record?.risk_movement;
    if (recTrend && (recTrend.direction || recTrend.delta != null)) return { ...recTrend };

    // Derive from history records array when backend provides no explicit trend object
    if (Array.isArray(historyRecords) && historyRecords.length >= 2) {
        return buildTrendFromHistory(historyRecords);
    }

    return null;
};

/* ── Map backend tier string to UI badge class and label ──────────────────── */
export const getTierBadgeAndLabel = (tier) => {
    const t = (tier || '').toUpperCase().replace(/_/g, ' ');
    if (t === 'HEALTHY')     return { badge: 'safe',     label: 'Healthy' };
    if (t === 'SAFE')        return { badge: 'safe',     label: 'Safe' };
    if (t === 'LOW')         return { badge: 'low',      label: 'Low' };
    if (t === 'MODERATE')    return { badge: 'medium',   label: 'Moderate' };
    if (t === 'MEDIUM')      return { badge: 'medium',   label: 'Medium' };
    if (t === 'HIGH')        return { badge: 'high',     label: 'High' };
    if (t === 'CRITICAL')    return { badge: 'critical', label: 'Critical' };
    if (t === 'UNAVAILABLE' || t === 'NOT PROVIDED' || t === 'NOT_PROVIDED') {
        return { badge: 'info', label: 'N/A' };
    }
    return null;
};

/* ── Centralized scoring transformation utilities ────────────────────────────
 *
 * These operate on the raw backend scoring records returned by
 * GET /scoring/{domainId}/module/{module}
 * Each record shape: { id, domain_id, module, module_score, overall,
 *                      findings, scored_findings, created_at, generated_at }
 * ─────────────────────────────────────────────────────────────────────────── */

/**
 * Builds chart-ready data points from an array of raw backend scoring records.
 * Returns array sorted ascending (oldest → newest) for Recharts LineChart.
 * Each point: { idx, score, date, ts }
 * Safe: returns [] for empty/null/non-array input.
 */
export const getTrendGraphData = (records = []) => {
    if (!Array.isArray(records) || records.length === 0) return [];
    const sorted = [...records].sort(
        (a, b) => new Date(a.created_at || a.generated_at || 0) - new Date(b.created_at || b.generated_at || 0)
    );
    return sorted.map((r, i) => {
        const raw = r.module_score?.risk ?? r.module_score?.risk_score ?? r.risk_score ?? r.overall?.risk_score ?? 0;
        const ts  = r.created_at || r.generated_at || null;
        return {
            idx:   i + 1,
            score: Math.round(Number(raw) || 0),
            date:  ts ? new Date(ts).toLocaleDateString('en-GB', { month: 'short', day: 'numeric' }) : `Run ${i + 1}`,
            ts,
        };
    });
};

/** Alias of getTrendGraphData — use when semantically referring to a timeline. */
export const buildScoreTimeline = getTrendGraphData;

/**
 * Derives a trend summary from 2+ backend scoring records.
 * Returns { latestScore, previousScore, delta, isImproving, isDeclining, label, direction }
 * or null when fewer than 2 records are available.
 * isImproving = score went DOWN (lower risk = safer).
 */
export const buildTrendFromHistory = (records = []) => {
    const pts = getTrendGraphData(records);
    if (pts.length < 2) return null;
    const latestScore   = pts[pts.length - 1].score;
    const previousScore = pts[pts.length - 2].score;
    const delta         = latestScore - previousScore;
    const isImproving   = delta < 0;
    const isDeclining   = delta > 0;
    const direction     = isImproving ? 'improving' : isDeclining ? 'declining' : 'stable';
    return {
        latestScore,
        previousScore,
        delta,
        isImproving,
        isDeclining,
        label:     isImproving ? 'Improving' : isDeclining ? 'Declining' : 'Stable',
        direction,
    };
};

/**
 * Normalizes a single raw backend scoring record into a consistent internal shape.
 * Safe to call with null/undefined — returns null.
 */
export const normalizeScoringRecord = (record) => {
    if (!record) return null;
    const ms = record.module_score ?? {};
    return {
        id:                record.id,
        domainId:          record.domain_id,
        companyId:         record.company_id,
        domain:            record.domain,
        module:            record.module,
        status:            record.status,
        createdAt:         record.created_at || record.generated_at || null,
        overallRiskScore:  record.overall?.risk_score ?? null,
        overallTier:       record.overall?.tier ?? null,
        moduleRisk:        ms.risk ?? ms.risk_score ?? null,
        moduleTier:        ms.tier ?? null,
        moduleReason:      ms.reason ?? null,
        moduleWeight:      ms.weight ?? null,
        coveragePct:       ms.coverage_pct ?? null,
        dataQuality:       ms.data_quality ?? null,
        scoreDrivers:      ms.score_drivers ?? [],
        findingsCount:     ms.findings_count ?? 0,
        activeFindings:    ms.active_findings ?? 0,
        severityBreakdown: ms.severity_breakdown ?? { critical: 0, high: 0, medium: 0, low: 0 },
        scoredFindings:    record.scored_findings ?? [],
        findingFlags:      record.findings ?? {},
        moduleScore:       ms,
    };
};

/**
 * Extracts a human-readable summary from the most recent record in a history array.
 * Returns { risk, tier, reason, findingsCount, activeFindings, severityBreakdown,
 *           scoreDrivers, dataQuality, scoredFindings } or null if no records.
 */
export const getModuleScoreSummary = (records = []) => {
    if (!Array.isArray(records) || records.length === 0) return null;
    const sorted = [...records].sort(
        (a, b) => new Date(b.created_at || b.generated_at || 0) - new Date(a.created_at || a.generated_at || 0)
    );
    const latest = sorted[0];
    if (!latest?.module_score) return null;
    const ms = latest.module_score;
    return {
        risk:              ms.risk ?? ms.risk_score ?? null,
        tier:              ms.tier ?? null,
        reason:            ms.reason ?? null,
        findingsCount:     ms.findings_count ?? 0,
        activeFindings:    ms.active_findings ?? 0,
        severityBreakdown: ms.severity_breakdown ?? { critical: 0, high: 0, medium: 0, low: 0 },
        scoreDrivers:      ms.score_drivers ?? [],
        dataQuality:       ms.data_quality ?? null,
        scoredFindings:    latest.scored_findings ?? [],
    };
};

/* ── Derive a color string for a backend tier ─────────────────────────────── */
// Reads from the central theme tokens so a palette change in
// `configs/theme.tokens.js` reaches Recharts fills, inline styles, and
// Tailwind utility classes at the same time.
import { tierColor as _tierColor, RISK } from '../configs/theme.tokens';

export const getTierColor = (tier) => {
    const t = (tier || '').toUpperCase();
    // Pre-existing convention: callers expect HEALTHY/SAFE *and* LOW to
    // render in the platform "all good" green. Branch here so the shared
    // tierColor helper can keep LOW visually distinct elsewhere.
    if (t === 'HEALTHY' || t === 'SAFE' || t === 'LOW') return RISK.healthy.DEFAULT;
    return _tierColor(tier);
};

/**
 * adminUtils.js
 *
 * Pure data transformation and utility functions for the Admin Dashboard.
 * All admin business logic lives here — admin page components are presentational only.
 */

// ─── Constants ────────────────────────────────────────────────────────────────

export const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

export const ISSUE_STATUS_OPTIONS = [
    { value: 'open',         label: 'Open',         color: 'critical' },
    { value: 'in_progress',  label: 'In Progress',  color: 'medium'   },
    { value: 'resolved',     label: 'Resolved',     color: 'success'  },
    { value: 'false_positive',label: 'False Positive',color: 'info'   },
    { value: 'accepted',     label: 'Accepted Risk', color: 'primary' },
];

export const USER_ROLE_LABELS = {
    admin:   'Super Admin',
    manager: 'Manager',
    analyst: 'Analyst',
    user:    'User',
};

// ─── Risk & Severity Helpers ──────────────────────────────────────────────────

/**
 * Aggregate global issue counts by severity from an issues array.
 * @param {Array} issues
 * @returns {{ critical, high, medium, low, total }}
 */
export const computeGlobalRiskSummary = (issues = []) => {
    const counts = { critical: 0, high: 0, medium: 0, low: 0, total: issues.length };
    issues.forEach((issue) => {
        const sev = issue.severity?.toLowerCase();
        if (counts[sev] !== undefined) counts[sev]++;
    });
    return counts;
};

/**
 * Derive a risk level label for a company based on its open issue counts.
 * @param {object} company
 * @returns {string} 'Critical' | 'High' | 'Medium' | 'Low' | 'Safe'
 */
export const computeCompanyRiskLevel = (company) => {
    const critical = company.critical_issues_count ?? 0;
    const high     = company.high_issues_count     ?? 0;
    const medium   = company.medium_issues_count   ?? 0;
    if (critical > 0) return 'Critical';
    if (high     > 0) return 'High';
    if (medium   > 0) return 'Medium';
    const hasScannedDomain = (company.domains || []).some(d => d.scanned_at != null);
    return hasScannedDomain ? 'Safe' : 'Pending';
};

/**
 * Build severity distribution data for the SeverityBar chart.
 * @param {Array} issues
 * @returns {Array<{ label, count, colorClass, pct }>}
 */
export const buildSeverityDistribution = (issues = []) => {
    const summary = computeGlobalRiskSummary(issues);
    const total   = summary.total || 1; // avoid divide-by-zero
    return [
        { label: 'Critical', count: summary.critical, colorClass: 'bg-critical',  pct: Math.round((summary.critical / total) * 100) },
        { label: 'High',     count: summary.high,     colorClass: 'bg-high',      pct: Math.round((summary.high     / total) * 100) },
        { label: 'Medium',   count: summary.medium,   colorClass: 'bg-medium',    pct: Math.round((summary.medium   / total) * 100) },
        { label: 'Low',      count: summary.low,      colorClass: 'bg-low',       pct: Math.round((summary.low      / total) * 100) },
    ];
};

/**
 * Build a normalised time-series array for the ScanTrendChart from raw API data.
 * Handles both {date, count} objects and plain arrays.
 * @param {Array} scanTrends  — raw /scans/trends payload
 * @returns {Array<{ label: string, value: number }>}
 */
export const buildScanTrendSeries = (scanTrends = []) => {
    if (!Array.isArray(scanTrends) || scanTrends.length === 0) return [];
    return scanTrends.map((item) => ({
        label: item.date   ?? item.label ?? item.period ?? '—',
        value: item.count  ?? item.total ?? item.value  ?? 0,
    }));
};

/**
 * Build heatmap cell data — one row per company, one column per severity.
 * @param {Array} companies
 * @returns {Array<{ company: string, critical, high, medium, low }>}
 */
export const buildHeatmapData = (companies = []) =>
    companies.map((c) => ({
        company:  c.name ?? c.company_name ?? `Company ${c.id}`,
        critical: c.critical_issues_count ?? 0,
        high:     c.high_issues_count     ?? 0,
        medium:   c.medium_issues_count   ?? 0,
        low:      c.low_issues_count      ?? 0,
    }));

// ─── Formatters ───────────────────────────────────────────────────────────────

/**
 * Return a human-readable role label.
 * @param {string} type
 * @returns {string}
 */
export const formatUserRole = (type) => USER_ROLE_LABELS[type] ?? type ?? '—';

/**
 * Map an issue status string to the corresponding Tailwind severity class.
 * @param {string} status
 * @returns {string}
 */
export const getIssueStatusColor = (status) => {
    const map = {
        open:          'critical',
        in_progress:   'medium',
        resolved:      'success',
        false_positive:'info',
        accepted:      'primary',
    };
    return map[status?.toLowerCase()] ?? 'info';
};

/**
 * Compute platform-wide scan coverage percentage.
 * coverage = companies with at least one scan / total companies.
 * @param {Array} companies
 * @returns {number} 0–100
 */
export const computeScanCoverage = (companies = []) => {
    if (companies.length === 0) return 0;
    const scanned = companies.filter((c) =>
        (c.domains || []).some(d => d.scanned_at != null)
    ).length;
    return Math.round((scanned / companies.length) * 100);
};

/**
 * Find the company with the most critical + high issues.
 * @param {Array} companies
 * @returns {object|null}
 */
export const findMostVulnerableCompany = (companies = []) => {
    if (companies.length === 0) return null;
    return [...companies].sort((a, b) => {
        const scoreA = (a.critical_issues_count ?? 0) * 10 + (a.high_issues_count ?? 0);
        const scoreB = (b.critical_issues_count ?? 0) * 10 + (b.high_issues_count ?? 0);
        return scoreB - scoreA;
    })[0];
};

/**
 * Format an ISO date string to a short readable label.
 * @param {string} iso
 * @returns {string}
 */
export const formatDate = (iso) => {
    if (!iso) return '—';
    try {
        return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
        return iso;
    }
};

/**
 * Sort issues by severity, then by date descending.
 * @param {Array} issues
 * @returns {Array}
 */
export const sortIssuesBySeverity = (issues = []) =>
    [...issues].sort((a, b) => {
        const sevDiff = (SEV_ORDER[a.severity?.toLowerCase()] ?? 5) - (SEV_ORDER[b.severity?.toLowerCase()] ?? 5);
        if (sevDiff !== 0) return sevDiff;
        return new Date(b.created_at ?? 0) - new Date(a.created_at ?? 0);
    });

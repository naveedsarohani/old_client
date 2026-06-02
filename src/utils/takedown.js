// Shared helpers for the takedown module — labels, badge mappings,
// SLA state derivation, duration formatting, tier ordering.

export const CASE_STATUS_LABELS = {
    open:                'Open',
    evidence_collecting: 'Collecting evidence',
    submitting:          'Submitting',
    in_progress:         'In progress',
    resolved:            'Resolved',
    expired:             'Expired',
    rejected:            'Rejected',
    closed:              'Closed',
};

// Map a case status onto the Badge component's className enum (which
// resolves into Tailwind severity tokens — bg-critical / text-medium / …).
export const CASE_STATUS_BADGE_CLASS = {
    open:                'info',
    evidence_collecting: 'primary',
    submitting:          'primary',
    in_progress:         'medium',
    resolved:            'safe',
    expired:             'critical',
    rejected:            'critical',
    closed:              'info',
};

export const SUBMISSION_STATUS_BADGE_CLASS = {
    queued:       'info',
    submitted:    'primary',
    acknowledged: 'medium',
    resolved:     'safe',
    rejected:     'critical',
    expired:      'medium',
    failed:       'critical',
};

export const TIER_LABEL = {
    browser:         'Browser',
    registrar:       'Registrar',
    host:            'Host',
    cdn:             'CDN',
    threat_intel:    'Threat intel',
    government:      'Government',
    email_provider:  'Email',
    managed_service: 'Managed',
};

// Display order for tiers — fast-user-protection tiers first.
export const TIER_ORDER = [
    'browser',
    'threat_intel',
    'cdn',
    'host',
    'registrar',
    'email_provider',
    'managed_service',
    'government',
];

export const ABUSE_KIND_OPTIONS = [
    { value: 'phishing',              label: 'Phishing' },
    { value: 'malware_distribution',  label: 'Malware distribution' },
    { value: 'brand_impersonation',   label: 'Brand impersonation' },
    { value: 'fraud',                 label: 'Fraud' },
    { value: 'fake_app',              label: 'Fake app' },
    { value: 'pii_exposure',          label: 'PII exposure' },
    { value: 'trademark_violation',   label: 'Trademark violation' },
    { value: 'copyright_violation',   label: 'Copyright violation' },
    { value: 'other',                 label: 'Other' },
];

export const SEVERITY_OPTIONS = [
    { value: 'critical', label: 'Critical' },
    { value: 'high',     label: 'High' },
    { value: 'medium',   label: 'Medium' },
    { value: 'low',      label: 'Low' },
];

export const TERMINAL_CASE_STATUSES = ['resolved', 'rejected', 'expired', 'closed'];

// SLA state — null when no SLA set; 'breached' / 'warn' (<6h) / 'ok'.
export const slaState = (sla_due_at) => {
    if (!sla_due_at) return null;
    const ms = new Date(sla_due_at).getTime() - Date.now();
    if (ms < 0) return 'breached';
    if (ms < 6 * 3600 * 1000) return 'warn';
    return 'ok';
};

export const formatDuration = (seconds) => {
    if (seconds == null) return '—';
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.round(seconds / 3600)}h`;
    return `${Math.round(seconds / 86400)}d`;
};

export const isCaseTerminal = (status) => TERMINAL_CASE_STATUSES.includes(status);

// Group submissions by tier, preserving TIER_ORDER for stable rendering.
export const groupSubmissionsByTier = (submissions) => {
    const buckets = {};
    (submissions || []).forEach((s) => {
        (buckets[s.tier] ||= []).push(s);
    });
    const ordered = [];
    TIER_ORDER.forEach((tier) => {
        if (buckets[tier]) ordered.push([tier, buckets[tier]]);
    });
    Object.entries(buckets).forEach(([tier, arr]) => {
        if (!TIER_ORDER.includes(tier)) ordered.push([tier, arr]);
    });
    return ordered;
};

// Parse newline-separated URL textarea into a clean, deduped array.
export const parseUrlList = (raw) =>
    Array.from(new Set(
        String(raw || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
    ));

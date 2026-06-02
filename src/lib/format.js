import { AlertSeverity, AlertStatus, SlaState } from './AlertingEnums';

// Severity — bg/text using existing app color tokens from style.css
export function severityClasses(severity) {
    switch (severity) {
        case AlertSeverity.Critical: return 'bg-critical-secondary text-critical';
        case AlertSeverity.High:     return 'bg-high-secondary text-high';
        case AlertSeverity.Medium:   return 'bg-medium-secondary text-medium';
        case AlertSeverity.Low:      return 'bg-low-secondary text-low';
        default:                     return 'bg-primary-secondary text-primary';
    }
}

export function severityPillClasses(severity, active) {
    const base = 'inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer select-none';
    switch (severity) {
        case AlertSeverity.Critical:
            return `${base} ${active
                ? 'bg-critical-secondary text-critical border-critical'
                : 'bg-white text-critical border-critical/30 hover:bg-critical-secondary'}`;
        case AlertSeverity.High:
            return `${base} ${active
                ? 'bg-high-secondary text-high border-high'
                : 'bg-white text-high border-high/30 hover:bg-high-secondary'}`;
        case AlertSeverity.Medium:
            return `${base} ${active
                ? 'bg-medium-secondary text-medium border-medium'
                : 'bg-white text-medium border-medium/30 hover:bg-medium-secondary'}`;
        case AlertSeverity.Low:
            return `${base} ${active
                ? 'bg-low-secondary text-low border-low'
                : 'bg-white text-low border-low/30 hover:bg-low-secondary'}`;
        default:
            return base;
    }
}

export function statusTextClass(status) {
    switch (status) {
        case AlertStatus.Open:          return 'text-critical';
        case AlertStatus.Acknowledged:  return 'text-primary';
        case AlertStatus.InProgress:    return 'text-[#0052CC]';
        case AlertStatus.Resolved:      return 'text-success';
        case AlertStatus.Suppressed:    return 'text-info';
        case AlertStatus.FalsePositive: return 'text-info';
        case AlertStatus.AcceptedRisk:  return 'text-medium';
        default:                        return 'text-info';
    }
}

export function statusDotClass(status) {
    switch (status) {
        case AlertStatus.Open:          return 'bg-critical';
        case AlertStatus.Acknowledged:  return 'bg-primary';
        case AlertStatus.InProgress:    return 'bg-[#0052CC]';
        case AlertStatus.Resolved:      return 'bg-success';
        case AlertStatus.Suppressed:    return 'bg-info';
        case AlertStatus.FalsePositive: return 'bg-info';
        case AlertStatus.AcceptedRisk:  return 'bg-medium';
        default:                        return 'bg-info';
    }
}

export function slaPillClasses(slaState) {
    switch (slaState) {
        case SlaState.Breached: return 'bg-critical-secondary text-critical border-critical/30';
        case SlaState.AtRisk:   return 'bg-medium-secondary text-medium border-medium/30';
        case SlaState.OnTrack:  return 'bg-success-secondary text-success border-success/30';
        default:                return 'bg-primary-secondary text-primary border-primary/30';
    }
}

export function formatDate(iso, fallback = '—') {
    if (!iso) return fallback;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return fallback;
    return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;
}

export function formatDateTime(iso, fallback = '—') {
    if (!iso) return fallback;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return fallback;
    return `${formatDate(iso)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function relativeTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const diff = d.getTime() - Date.now();
    const abs  = Math.abs(diff);
    const units = [
        [60_000,        1_000,        'second'],
        [3_600_000,     60_000,       'minute'],
        [86_400_000,    3_600_000,    'hour'],
        [2_592_000_000, 86_400_000,   'day'],
        [Infinity,      2_592_000_000,'month'],
    ];
    for (const [cap, divisor, unit] of units) {
        if (abs < cap) {
            const n = Math.round(abs / divisor);
            const label = n === 1 ? unit : `${unit}s`;
            return diff < 0 ? `${n} ${label} ago` : `in ${n} ${label}`;
        }
    }
    return '';
}

export function formatImpact(n) {
    if (n === null || n === undefined) return '—';
    const num = typeof n === 'string' ? parseFloat(n) : n;
    if (Number.isNaN(num)) return '—';
    return num.toFixed(1);
}

export function titleCase(s) {
    if (!s) return '';
    return s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

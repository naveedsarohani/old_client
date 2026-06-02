import Badge from '../common/Badge';

/* ── Score grade badge ──────────────────────────────────────────────────── */
export function GradeBadge({ grade }) {
    const colors = {
        A: 'bg-success-secondary text-success',
        B: 'bg-success-secondary text-success',
        C: 'bg-medium-secondary text-medium',
        D: 'bg-high-secondary text-high',
        F: 'bg-critical-secondary text-critical',
    };
    return (
        <span className={`inline-flex h-7 w-7 items-center justify-center rounded-md text-[12px] font-bold ${colors[grade] || colors.C}`}>
            {grade}
        </span>
    );
}

/* ── Tier badge (uses shared Badge component) ─────────────────────────── */
export function TierBadge({ tier }) {
    const map = {
        CRITICAL: 'critical',
        HIGH: 'high',
        MODERATE: 'medium',
        HEALTHY: 'safe',
        PENDING: 'info',
    };
    const label = tier || 'PENDING';
    return <Badge label={label} className={map[label] || 'info'} />;
}

/* ── Operational status dot ────────────────────────────────────────────── */
export function StatusDot({ status, reason }) {
    const colors = {
        ok: 'bg-success',
        warn: 'bg-medium',
        bad: 'bg-critical',
        pending: 'bg-info',
    };
    return <span className={`inline-block h-2 w-2 rounded-full ${colors[status] || colors.pending}`} title={reason} />;
}

/* ── Module health bar (6 segments) ───────────────────────────────────── */
export function ModuleBar({ modules }) {
    const order = ['BR', 'DS', 'AS', 'NS', 'CS', 'CM'];
    const segColors = {
        healthy: 'bg-success',
        warn: 'bg-medium',
        bad: 'bg-critical',
        na: 'bg-gray-200',
    };
    return (
        <div className="space-y-1">
            <div className="flex h-3 gap-[2px] overflow-hidden rounded-[3px]">
                {order.map((k) => (
                    <div key={k} className={`flex-1 ${segColors[modules[k]] || segColors.na}`} title={`${k}: ${modules[k] || 'n/a'}`} />
                ))}
            </div>
            <div className="flex gap-[2px]">
                {order.map((k) => (
                    <span key={k} className="flex-1 text-center text-[9px] tracking-wider text-gray-400">{k}</span>
                ))}
            </div>
        </div>
    );
}

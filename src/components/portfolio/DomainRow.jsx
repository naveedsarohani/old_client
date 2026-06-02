import { Loader2, ChevronRight } from 'lucide-react';
import { GradeBadge, TierBadge, StatusDot, ModuleBar } from './PortfolioBadges';

export default function DomainRow({ domain, scan, isActive, onOpen }) {
    const scanData = scan?.data;
    const scoreData = scanData?.score || {};
    const moduleScores = scoreData?.module_scores || {};

    const rawRisk = scanData?.risk_score ?? scoreData?.overall_risk_score ?? domain?.latest_score?.risk_score;
    const displayScore = rawRisk != null ? Math.round(Number(rawRisk)) : null;

    let grade = '—';
    if (displayScore != null) {
        if (displayScore >= 90) grade = 'A';
        else if (displayScore >= 80) grade = 'B';
        else if (displayScore >= 70) grade = 'C';
        else if (displayScore >= 60) grade = 'D';
        else grade = 'F';
    }

    const tier = scanData?.tier ?? scoreData?.overall_tier ?? domain?.latest_score?.tier ?? 'PENDING';

    const getModuleHealth = (m) => {
        if (!m || m.status === 'not_checked' || m.status === 'not_provided' || m.status === 'failed') return 'na';
        if (m.risk == null) return 'na';
        if (m.risk >= 50) return 'bad';
        if (m.risk >= 20) return 'warn';
        return 'healthy';
    };

    const modules = {
        BR: getModuleHealth(moduleScores.brand_protection),
        DS: getModuleHealth(moduleScores.domain_security),
        AS: getModuleHealth(moduleScores.application_security),
        NS: getModuleHealth(moduleScores.network_security),
        CS: getModuleHealth(moduleScores.cloud_security),
        CM: getModuleHealth(moduleScores.compliance),
    };

    const findings = { open: 0, critical: 0, high: 0, medium: 0, low: 0 };
    Object.values(moduleScores).forEach((m) => {
        if (m?.severity_breakdown) {
            findings.critical += m.severity_breakdown.critical || 0;
            findings.high += m.severity_breakdown.high || 0;
            findings.medium += m.severity_breakdown.medium || 0;
            findings.low += m.severity_breakdown.low || 0;
        }
        if (m?.active_findings != null) findings.open += m.active_findings;
    });

    const isScanning = scan?.status === 'processing';
    const isCompleted = scan?.status === 'completed';
    const isPending = !scan || scan.status === 'pending';

    const rowStatus = isCompleted
        ? (tier === 'HEALTHY' ? 'ok' : tier === 'CRITICAL' ? 'bad' : 'warn')
        : 'pending';

    const statusReason = isScanning
        ? 'Scanning in progress...'
        : isPending
            ? 'Awaiting scan'
            : tier === 'HEALTHY'
                ? 'All findings within SLA'
                : `Tier: ${tier}`;

    const sevSummary = `${findings.critical} crit · ${findings.high} high`;

    return (
        <tr
            onClick={() => onOpen?.(domain.domain_id)}
            className={`tr-hover ${isActive ? 'bg-primary-secondary' : ''}`}
        >
            <td>
                <div className="text-sm font-semibold text-guardian-navy">{domain.domain}</div>
                <div className="text-xs text-gray-400">
                    {domain.is_primary ? 'Primary corporate' : 'Secondary domain'}
                </div>
            </td>
            <td>
                <div className="flex items-center gap-2">
                    {displayScore != null ? (
                        <>
                            <GradeBadge grade={grade} />
                            <span className="text-sm font-semibold text-guardian-navy">{displayScore}</span>
                        </>
                    ) : (
                        <span className="text-sm text-gray-400">—</span>
                    )}
                </div>
            </td>
            <td>
                <span className="text-xs text-gray-400">new</span>
            </td>
            <td>
                <TierBadge tier={tier} />
            </td>
            <td>
                <ModuleBar modules={modules} />
            </td>
            <td>
                <div className="text-sm font-semibold text-guardian-navy">
                    {isPending ? '—' : findings.open}
                </div>
                {!isPending && <div className="text-xs text-gray-400">{sevSummary}</div>}
            </td>
            <td>
                <div className="text-xs text-gray-500">
                    {isScanning ? (
                        <span className="flex items-center gap-1.5 text-primary font-medium">
                            <Loader2 size={12} className="animate-spin" />
                            Scanning...
                        </span>
                    ) : isCompleted ? 'Just now' : 'Pending'}
                </div>
                <div className="text-[10px] text-gray-400">daily</div>
            </td>
            <td className="text-right">
                <div className="flex items-center justify-end gap-2">
                    {isScanning && (
                        <Loader2 size={14} className="animate-spin text-primary" />
                    )}
                    <StatusDot status={rowStatus} reason={statusReason} />
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                </div>
            </td>
        </tr>
    );
}

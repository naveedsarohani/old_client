import DashboardCard from '../common/DashboardCard';
import Tooltip from '../common/ToolTip';
import { Shield, Activity, AlertTriangle, TrendingDown, FileCheck } from 'lucide-react';

/* ── Tier-distribution mini-bar ───────────────────────────────────────────── */
function TierMini({ counts }) {
    const total = counts.critical + counts.high + counts.moderate + counts.healthy;
    if (total === 0) return null;
    const segments = [
        { key: 'critical', color: 'bg-critical', count: counts.critical, label: 'crit' },
        { key: 'high', color: 'bg-high', count: counts.high, label: 'high' },
        { key: 'moderate', color: 'bg-medium', count: counts.moderate, label: 'mod' },
        { key: 'healthy', color: 'bg-success', count: counts.healthy, label: 'heal' },
    ];
    return (
        <>
            <div className="mt-2 flex h-1.5 gap-[2px] overflow-hidden rounded-sm">
                {segments.map((s) => s.count > 0 ? (
                    <div key={s.key} className={s.color} style={{ flex: s.count }} />
                ) : null)}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-gray-400">
                {segments.map((s) => <span key={s.key}>{s.count} {s.label}</span>)}
            </div>
        </>
    );
}

/* ── Single stat card ───────────────────────────────────────────────────── */
function StatCard({ id, cardIcon, title, subtitle, label, value, valueText, children, infoText, isLoading }) {
    return (
        <DashboardCard
            id={id}
            cardIcon={cardIcon}
            title={title}
            subtitle={subtitle}
            label={label}
            infoText={infoText}
            isLoading={isLoading}
        >
            {value !== undefined && (
                <div className="mt-2">
                    <span className="text-[24px] font-bold leading-none text-guardian-navy">{value}</span>
                    {valueText && <span className="text-sm text-gray-400 ml-1">{valueText}</span>}
                </div>
            )}
            {children}
        </DashboardCard>
    );
}

/* ── Portfolio stat cards grid ──────────────────────────────────────────── */
export default function PortfolioStatCards({ stats, isLoading }) {
    const tierLabel = stats.tierCounts.critical > 0 ? 'critical'
        : stats.tierCounts.high > 0 ? 'high'
            : stats.tierCounts.moderate > 0 ? 'moderate'
                : 'safe';

    const findingsLabel = stats.criticalFindings > 0 ? 'critical'
        : stats.highFindings > 0 ? 'high'
            : stats.openFindings > 0 ? 'medium'
                : 'safe';

    return (
        <>
            {/* ── Card-level rich tooltips (hover card body) ─────────────────── */}
            <Tooltip targetId="portfolio-score-trigger">
                <div className="min-w-[220px]">
                    <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-1">
                        <span className="text-[12px] font-bold text-gray-700">Portfolio Score</span>
                        <span className="text-[13px] font-bold text-guardian-navy">{stats.portfolioScore != null ? Math.round(Number(stats.portfolioScore)) : '—'}<span className="text-[10px] font-normal text-gray-400"> / 100</span></span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-relaxed">
                        This score averages the security posture across all managed domains. Higher scores indicate stronger defensive posture and fewer exposed attack surfaces.
                    </p>
                </div>
            </Tooltip>

            <Tooltip targetId="portfolio-tier-trigger">
                <div className="min-w-[200px]">
                    <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-1">
                        <span className="text-[12px] font-bold text-gray-700">Tier Breakdown</span>
                        <span className="text-[12px] font-black text-primary">{stats.tierCounts.critical + stats.tierCounts.high + stats.tierCounts.moderate + stats.tierCounts.healthy} domains</span>
                    </div>
                    {[
                        { label: 'Critical', count: stats.tierCounts.critical, color: 'text-critical' },
                        { label: 'High', count: stats.tierCounts.high, color: 'text-high' },
                        { label: 'Moderate', count: stats.tierCounts.moderate, color: 'text-medium' },
                        { label: 'Healthy', count: stats.tierCounts.healthy, color: 'text-success' },
                    ].map((t) => (
                        <div key={t.label} className="flex justify-between items-center text-[11px] py-0.5">
                            <span className="text-gray-600 font-semibold">{t.label}</span>
                            <span className={`font-bold ${t.color}`}>{t.count} domain{t.count !== 1 ? 's' : ''}</span>
                        </div>
                    ))}
                </div>
            </Tooltip>

            <Tooltip targetId="portfolio-findings-trigger">
                <div className="min-w-[200px]">
                    <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-1">
                        <span className="text-[12px] font-bold text-gray-700">Findings by Severity</span>
                        <span className="text-[12px] font-black text-primary">{stats.openFindings} total</span>
                    </div>
                    {[
                        { label: 'Critical', count: stats.criticalFindings, color: 'text-critical' },
                        { label: 'High', count: stats.highFindings, color: 'text-high' },
                        { label: 'Medium', count: stats.lowerFindings, color: 'text-medium' },
                    ].map((f) => (
                        <div key={f.label} className="flex justify-between items-center text-[11px] py-0.5">
                            <span className="text-gray-600 font-semibold">{f.label}</span>
                            <span className={`font-bold ${f.color}`}>{f.count} finding{f.count !== 1 ? 's' : ''}</span>
                        </div>
                    ))}
                </div>
            </Tooltip>

            <Tooltip targetId="portfolio-sla-trigger">
                <div className="min-w-[220px]">
                    <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-1">
                        <span className="text-[12px] font-bold text-gray-700">SLA Breaches</span>
                        <span className="text-[13px] font-bold text-guardian-navy">{stats.slaBreaches}</span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-relaxed">
                        Domains in Critical or High risk tiers that have exceeded their SLA remediation window. These require immediate attention to reduce portfolio exposure.
                    </p>
                </div>
            </Tooltip>

            <Tooltip targetId="portfolio-compliance-trigger">
                <div className="min-w-[220px]">
                    <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-1">
                        <span className="text-[12px] font-bold text-gray-700">Compliance Risk</span>
                        <span className="text-[13px] font-bold text-guardian-navy">
                            {stats.compliancePct != null ? `${stats.compliancePct} / 100` : '—'}
                        </span>
                    </div>
                    <p className="text-[11px] text-gray-600 leading-relaxed">
                        Compliance module risk score across the portfolio. A score of 0 means no compliance findings. Higher values indicate uncovered or violated controls.
                    </p>
                </div>
            </Tooltip>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
                <StatCard
                    id="portfolio-score-trigger"
                    cardIcon={<Shield size={18} />}
                    title="Portfolio Score"
                    subtitle="Average security score"
                    label={stats.portfolioScore != null ? 'info' : 'info'}
                    infoText="The average security posture across all managed domains, computed from module risk scores. A higher score indicates stronger defensive posture and fewer exposed attack surfaces."
                    value={stats.portfolioScore != null ? Math.round(Number(stats.portfolioScore)) : null}
                    valueText="/ 100"
                    isLoading={isLoading}
                />
                <StatCard
                    id="portfolio-tier-trigger"
                    cardIcon={<Activity size={18} />}
                    title="Tier Distribution"
                    subtitle="Security tiers across domains"
                    label={tierLabel}
                    infoText="Classification of domains into risk tiers based on cumulative findings: Critical (immediate action), High (urgent), Moderate (planned), and Healthy (within policy). Use this to prioritise remediation."
                    isLoading={isLoading}
                >
                    <TierMini counts={stats.tierCounts} />
                </StatCard>
                <StatCard
                    id="portfolio-findings-trigger"
                    cardIcon={<AlertTriangle size={18} />}
                    title="Open Findings"
                    subtitle={`${stats.criticalFindings} critical · ${stats.highFindings} high`}
                    label={findingsLabel}
                    infoText="Total number of unresolved security findings across all modules. Critical and high-severity items should be addressed first to reduce overall portfolio risk."
                    value={stats.openFindings}
                    isLoading={isLoading}
                />
                <StatCard
                    id="portfolio-sla-trigger"
                    cardIcon={<TrendingDown size={18} />}
                    title="SLA Breaches"
                    subtitle="Risky tier domains"
                    label={stats.slaBreaches > 0 ? 'high' : 'safe'}
                    infoText="Domains currently in Critical or High risk tiers that have exceeded their SLA remediation window. These represent the highest priority for security operations."
                    value={stats.slaBreaches}
                    isLoading={isLoading}
                />
                <StatCard
                    id="portfolio-compliance-trigger"
                    cardIcon={<FileCheck size={18} />}
                    title="Compliance"
                    subtitle="Module risk score"
                    label={stats.compliancePct != null ? (stats.compliancePct === 0 ? 'safe' : 'medium') : 'info'}
                    infoText="Compliance module risk score (0–100). A score of 0 indicates no compliance findings. Higher scores reflect uncovered or violated compliance controls."
                    value={stats.compliancePct != null ? stats.compliancePct : null}
                    valueText="/ 100"
                    isLoading={isLoading}
                />
            </div>
        </>
    );
}

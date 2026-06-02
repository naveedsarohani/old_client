import { Shield, AlertTriangle } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';
import DashboardCardSectionCounterBox from '../common/DashboardCardSectionCounterBox';
import DashboardCardNote from '../common/DashboardCardNote';
import Badge from '../common/Badge';

/**
 * SubdomainLivenessCard
 *
 * Column 3 — Subdomain Liveness
 * Renders HTTP probe results for all discovered subdomains.
 * Live subdomains with non-200 responses are flagged for review.
 *
 * Props
 * ─────
 * subdomainLiveness {object|null} — raw API 02 response
 * isLoading         {boolean}     — drives DashboardCard overlay
 * errorMsg          {string|null} — error message if fetch failed
 */
const SubdomainLivenessCard = ({ subdomainLiveness, isLoading, errorMsg }) => (
    <DashboardCard
        cardIcon={<Shield />}
        title="Subdomain Liveness"
        subtitle={subdomainLiveness
            ? `${subdomainLiveness.total_count} checked · ${subdomainLiveness.live_count} live`
            : 'Live subdomain verification'}
        label={subdomainLiveness
            ? ((subdomainLiveness.live_count || 0) > 0 ? 'Medium' : 'Safe')
            : 'Pending'}
        infoText="HTTP probe results for discovered subdomains. Live subdomains with non-200 responses may indicate misconfigured or improperly secured services."
        isLoading={isLoading}
    >
        {errorMsg ? (
            <p className="text-xs text-critical">{errorMsg}</p>
        ) : !subdomainLiveness ? (
            <p className="text-xs text-gray-400">Liveness data pending…</p>
        ) : (
            <>
                <DashboardCardSectionCounterBox boxes={{
                    'Checked':  subdomainLiveness.total_count || 0,
                    'Live':     subdomainLiveness.live_count  || 0,
                    'Not Live': (subdomainLiveness.total_count || 0) - (subdomainLiveness.live_count || 0),
                }} />

                <div className="mt-2 space-y-0.5">
                    {(subdomainLiveness.results || []).map((r, i) => (
                        <div key={i} className="flex justify-between items-center px-2.5 py-1.5 bg-gray-50 rounded-lg">
                            <span className="text-[11px] font-mono text-gray-700 truncate max-w-[160px]">
                                {r.url.replace('https://', '').replace('http://', '')}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                                {r.ip && <span className="text-[10px] text-gray-400">{r.ip}</span>}
                                <Badge
                                    label={`${r.status}`}
                                    className={
                                        r.status === 200 ? 'safe'
                                        : r.status >= 500 ? 'critical'
                                        : r.status === 403 ? 'medium'
                                        : 'info'
                                    }
                                />
                            </div>
                        </div>
                    ))}
                </div>

                {(subdomainLiveness.live_count || 0) === 0 && (
                    <DashboardCardNote
                        icon={<AlertTriangle className="text-medium" />}
                        label="No Live Subdomains Found"
                        sublabel="All probed subdomains returned non-200 responses. They may be protected or inactive."
                        className="bg-medium-secondary border border-medium/20 mt-3"
                    />
                )}
            </>
        )}
    </DashboardCard>
);

export default SubdomainLivenessCard;

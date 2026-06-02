import { Globe } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';
import DashboardCardSection from '../common/DashboardCardSection';
import StatusExplainer from '../common/StatusExplainer';
import Table from '../common/Table';
import Badge from '../common/Badge';

/**
 * ContentDiscoveryCard
 *
 * Column 2 — Content Discovery & Exposed Paths
 * Shows total URL count and an all-passive category breakdown bar chart.
 * Endpoints and Documents are listed first; remaining categories follow.
 */
const ContentDiscoveryCard = ({
    contentStats,
    exposedPaths,
    contentPassive,
    isLoading,
    onSelectVuln,
    className = '',
}) => (
    <DashboardCard
        cardIcon={<Globe />}
        cardIconClass="icon-globe"
        title="Content Discovery & Exposed Paths"
        subtitle={`${contentStats.total} URLs discovered`}
        label={
            exposedPaths.some((p) => p.risk === 'Critical') ? 'Critical'
            : exposedPaths.some((p) => p.risk === 'High')   ? 'High'
            : exposedPaths.length > 0                        ? 'Medium'
            : contentPassive                                  ? 'Safe'
            : 'Pending'
        }
        infoText="Passively discovered URLs across your domain. All data is collected via historical crawl and archival sources. Sensitive paths are flagged for review."
        className={`target-endpoints-card ${className}`}
        isLoading={isLoading}
    >
        <div className="overflow-y-auto" style={{ maxHeight: '480px' }}>
            {/* URL Category Bar Chart — all dark blue, Endpoints & Documents first */}
            {contentStats.passive > 0 && (
                <DashboardCardSection title="URL Category Breakdown" className="mt-1">
                    <div className="p-3 bg-info-secondary/70 rounded-lg space-y-2">
                        {[
                            { label: 'Endpoints',  count: contentStats.endpoints  },
                            { label: 'Documents',  count: contentStats.documents  },
                            { label: 'Images',     count: contentStats.images     },
                            { label: 'JS Files',   count: contentStats.js         },
                            { label: 'CSS Files',  count: contentStats.css        },
                            { label: 'Fonts',      count: contentStats.fonts      },
                        ].map(({ label, count }) => (
                            <div key={label} className="flex items-center gap-2 text-[11px]">
                                <span className="text-gray-600 w-20 shrink-0">{label}</span>
                                <div className="flex-1 h-[6px] bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full rounded-full transition-all duration-700 bg-primary"
                                        style={{
                                            width: `${contentStats.passive > 0 ? Math.min((count / contentStats.passive) * 100, 100) : 0}%`,
                                        }}
                                    />
                                </div>
                                <span className="font-bold text-gray-800 w-8 text-right">{count}</span>
                            </div>
                        ))}
                    </div>
                </DashboardCardSection>
            )}

            {/* Sensitive Paths */}
            {exposedPaths.length > 0 ? (
                <>
                    <StatusExplainer
                        status={`${exposedPaths.filter((p) => p.risk === 'Critical').length} critical path(s) exposed to the public internet`}
                        impact="Sensitive files and paths accessible via the web can expose credentials, source code, or admin interfaces to attackers."
                        nextStep="Remove or restrict access to sensitive paths. Ensure no backup files or version control metadata are served publicly."
                        urgent={exposedPaths.some((p) => p.risk === 'Critical')}
                    />
                    <Table header={['Path', 'Type', 'Risk']} maxHeight="200px">
                        {exposedPaths.map((p, i) => (
                            <tr
                                key={i}
                                className="tr-hover"
                                onClick={() => onSelectVuln({
                                    title:          p.path,
                                    id:             p.path,
                                    severity:       p.risk.toLowerCase(),
                                    module:         'Endpoints',
                                    description:    p.description,
                                    recommendation: `Restrict access to ${p.path} or remove it from the public web root.`,
                                })}
                            >
                                <td className="font-mono text-[11px]">{p.path}</td>
                                <td className="text-[11px] text-gray-500">{p.type}</td>
                                <td><Badge label={p.risk} /></td>
                            </tr>
                        ))}
                    </Table>
                </>
            ) : contentPassive && (
                <p className="text-xs text-success mt-2">No sensitive paths detected in the discovered URL set.</p>
            )}
        </div>
    </DashboardCard>
);

export default ContentDiscoveryCard;

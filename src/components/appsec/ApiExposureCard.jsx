import { Link } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';
import DashboardCardSection from '../common/DashboardCardSection';
import CollapsibleTechDetail from '../common/CollapsibleTechDetail';
import Table from '../common/Table';
import Badge from '../common/Badge';

/**
 * ApiExposureCard
 *
 * Column 3 — API & Interface Exposure
 * Renders API endpoints and web interfaces discovered during passive content
 * analysis. Exposes a collapsible detail section with raw detected URLs.
 *
 * Props
 * ─────
 * apiInterfaces  {Array}        — from detectApiInterfaces() in webScanUtils.js
 * contentPassive  {object|null}  — used only for pending/safe label logic
 * isLoading       {boolean}      — drives DashboardCard overlay
 * onSelectVuln    {func}         — open VulnSidePanel
 */
const ApiExposureCard = ({ apiInterfaces, contentPassive, isLoading, onSelectVuln }) => (
    <DashboardCard
        cardIcon={<Link />}
        title="API & Interface Exposure"
        subtitle={`${apiInterfaces.length} interface(s) detected from content discovery`}
        label={
            apiInterfaces.some((a) => a.risk === 'High' || a.risk === 'Critical') ? 'High'
            : apiInterfaces.length > 0 ? 'Medium'
            : contentPassive ? 'Safe'
            : 'Pending'
        }
        infoText="API endpoints and web interfaces discovered during passive content analysis. Publicly accessible API docs or unauthenticated endpoints widen the attack surface."
        className="target-api-card"
        isLoading={isLoading}
    >
        {apiInterfaces.length === 0 ? (
            <p className="text-xs text-success py-2">No API interfaces detected in discovered URLs.</p>
        ) : (
            <Table header={['Interface', 'Detected', 'Status', 'Risk']} maxHeight={null}>
                {apiInterfaces.map((a, i) => (
                    <tr
                        key={i}
                        className="tr-hover"
                        onClick={() => onSelectVuln({
                            title:          a.name,
                            id:             a.name,
                            severity:       a.risk.toLowerCase(),
                            module:         'APIs',
                            description:    a.description,
                            recommendation: `Review and secure the ${a.name} interface. Ensure authentication is enforced and documentation is not publicly accessible.`,
                        })}
                    >
                        <td className="text-xs font-semibold">{a.name}</td>
                        <td className="text-[11px]">{a.detected}</td>
                        <td>
                            <Badge
                                label={a.status}
                                className={
                                    a.status === 'Exposed'    ? 'critical'
                                    : a.status === 'Discovered' ? 'medium'
                                    : 'info'
                                }
                            />
                        </td>
                        <td><Badge label={a.risk} /></td>
                    </tr>
                ))}
            </Table>
        )}

        {apiInterfaces.length > 0 && (
            <CollapsibleTechDetail label="Interface Details">
                <DashboardCardSection title="Discovered Endpoints">
                    {apiInterfaces.map((a, i) => (
                        <div key={i} className="py-1.5 border-b border-gray-100 last:border-0">
                            <p className="text-xs font-semibold text-gray-700 m-0">{a.name}</p>
                            <p className="text-[10px] font-mono text-gray-400 m-0 break-all">{a.url}</p>
                        </div>
                    ))}
                </DashboardCardSection>
            </CollapsibleTechDetail>
        )}
    </DashboardCard>
);

export default ApiExposureCard;

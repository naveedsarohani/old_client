import { useState } from 'react';
import { Zap } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';
import Table from '../common/Table';
import Badge from '../common/Badge';
import CriticalFunctionalitySidePanel from './CriticalFunctionalitySidePanel';

const CRIT_BADGE = {
    critical: 'critical',
    high:     'high',
    medium:   'medium',
    low:      'safe',
};

const CriticalFunctionalityCard = ({ criticalFunctionality, contentActive, contentPassive, isLoading, className = '' }) => {
    const [selected, setSelected] = useState(null);

    const criticalCount = criticalFunctionality.filter((f) => f.criticality === 'critical').length;
    const highCount     = criticalFunctionality.filter((f) => f.criticality === 'high').length;
    const hasData       = contentActive || contentPassive;

    return (
        <>
            <DashboardCard
                cardIcon={<Zap />}
                cardIconClass="icon-globe"
                title="Critical Functionality"
                subtitle={`${criticalFunctionality.length} function(s) detected from discovered URLs`}
                label={
                    criticalCount > 0                  ? 'Critical'
                    : highCount > 0                    ? 'High'
                    : criticalFunctionality.length > 0 ? 'Medium'
                    : hasData                          ? 'Safe'
                    : 'Pending'
                }
                infoText="High-value application paths detected from discovered URLs."
                isLoading={isLoading}
                className={className}
            >
                {criticalFunctionality.length === 0 ? (
                    <p className="text-xs text-success py-2">
                        No critical functionality patterns detected in discovered URLs.
                    </p>
                ) : (
                    <div className="overflow-y-auto themed-scroll" style={{ maxHeight: '340px' }}>
                        <Table header={['Functionality', 'Type', 'Criticality']}>
                            {criticalFunctionality.map((f, i) => (
                                <tr
                                    key={i}
                                    className="cursor-pointer hover:bg-gray-50 transition-colors"
                                    onClick={() => setSelected(f)}
                                >
                                    <td className="text-xs font-semibold text-gray-800">{f.label}</td>
                                    <td className="text-[11px] text-gray-500 capitalize">
                                        {f.type.replace(/_/g, ' ')}
                                    </td>
                                    <td>
                                        <Badge
                                            label={f.criticality}
                                            className={CRIT_BADGE[f.criticality] ?? 'info'}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </Table>
                    </div>
                )}
            </DashboardCard>

            {selected && (
                <CriticalFunctionalitySidePanel
                    item={selected}
                    onClose={() => setSelected(null)}
                />
            )}
        </>
    );
};

export default CriticalFunctionalityCard;

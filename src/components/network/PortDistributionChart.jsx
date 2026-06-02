import { AlertTriangle, Shield } from 'lucide-react';
import { portDisplayName, portRiskLevel } from '../../utils/networkUtils';

const RISK_PILL = {
    critical: 'bg-critical-secondary text-critical border-critical/30',
    high:     'bg-high-secondary text-high border-high/30',
    medium:   'bg-medium-secondary text-medium border-medium/30',
    info:     'bg-info-secondary text-info border-info/20',
};

function PortPill({ port }) {
    const risk    = portRiskLevel(port.port);
    const svcName = portDisplayName(port.port, port.service);

    return (
        <div
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${RISK_PILL[risk]}`}
            title={port.complianceCritical ? 'Compliance-critical port' : port.shodanOnly ? 'Shodan only — not nmap confirmed' : ''}
        >
            <span>{port.port}</span>
            {svcName && <span className="font-normal opacity-70">/{svcName}</span>}
            {port.complianceCritical && <AlertTriangle size={9} className="shrink-0" />}
        </div>
    );
}

function PortDistributionChart({ openPorts = [], nmapConfirmed = [], shodanPorts = [], staleInShodan = [], complianceCritical = [] }) {
    const totalKnown = Math.max([...new Set([...nmapConfirmed, ...shodanPorts])].length, 1);
    const nmapPct    = Math.round((nmapConfirmed.length  / totalKnown) * 100);
    const stalePct   = Math.round((staleInShodan.length  / totalKnown) * 100);
    const shodanOnlyList = shodanPorts.filter(p => !nmapConfirmed.includes(p));
    const shodanOnlyPct = Math.round((shodanOnlyList.length / totalKnown) * 100);

    return (
        <div>
            {/* Stats strip */}
            <div className="grid grid-cols-3 gap-2 mb-4 border-b border-gray-100 pb-3">
                <div>
                    <div className="text-[10px] text-gray-500 font-semibold uppercase">Nmap Open</div>
                    <div className="text-lg font-bold text-success">{nmapConfirmed.length}</div>
                </div>
                <div>
                    <div className="text-[10px] text-gray-500 font-semibold uppercase">Compliance Risk</div>
                    <div className={`text-lg font-bold ${complianceCritical.length > 0 ? 'text-critical' : 'text-gray-400'}`}>
                        {complianceCritical.length}
                    </div>
                </div>
                <div>
                    <div className="text-[10px] text-gray-500 font-semibold uppercase">Stale Ports</div>
                    <div className={`text-lg font-bold ${staleInShodan.length > 0 ? 'text-medium' : 'text-gray-400'}`}>
                        {staleInShodan.length}
                    </div>
                </div>
            </div>

            {/* Segmented breakdown bar */}
            <div className="mb-3">
                <div className="flex h-3 rounded-full overflow-hidden bg-gray-100 gap-[1px]">
                    {nmapPct > 0 && (
                        <div
                            className="bg-success transition-all"
                            style={{ width: `${nmapPct}%` }}
                            title={`${nmapConfirmed.length} confirmed open (nmap)`}
                        />
                    )}
                    {shodanOnlyPct > 0 && (
                        <div
                            className="bg-info/40 transition-all"
                            style={{ width: `${shodanOnlyPct}%` }}
                            title="Shodan-reported only"
                        />
                    )}
                    {stalePct > 0 && (
                        <div
                            className="bg-medium transition-all"
                            style={{ width: `${stalePct}%` }}
                            title={`${staleInShodan.length} stale (Shodan only)`}
                        />
                    )}
                </div>
                <div className="flex items-center gap-3 mt-1.5 text-[9px] text-gray-400">
                    <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-success inline-block" />Nmap confirmed
                    </span>
                    {shodanOnlyPct > 0 && (
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-info/40 inline-block" />Shodan only
                        </span>
                    )}
                    {staleInShodan.length > 0 && (
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-medium inline-block" />Stale
                        </span>
                    )}
                </div>
            </div>

            {/* Port pills */}
            <div className="flex flex-wrap gap-1.5 mt-3">
                {openPorts.map(p => <PortPill key={p.port} port={p} />)}
            </div>

            {openPorts.length === 0 && (
                <div className="flex items-center gap-2 py-4 text-xs text-gray-400">
                    <Shield size={14} className="text-success" />
                    No open ports detected
                </div>
            )}
        </div>
    );
}

export default PortDistributionChart;

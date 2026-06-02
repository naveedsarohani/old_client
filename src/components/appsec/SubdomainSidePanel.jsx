import SidePanel from "../common/SidePanel";
import Badge from "../common/Badge";
import { InfoIcon, CheckIcon, AlertTriIcon } from "../common/Icons";

const RISK_ICON_STYLES = {
    critical: 'bg-critical-secondary text-critical',
    high: 'bg-high-secondary text-high',
    medium: 'bg-medium-secondary text-medium',
    low: 'bg-low-secondary text-low',
    safe: 'bg-success-secondary text-success',
};

function SubdomainSidePanel({ subdomain, onClose }) {
    if (!subdomain) return null;

    const { domain, status, risk, type, ip, tech, openPorts = [], description, headers = [], recommendation } = subdomain;
    const riskKey = risk?.toLowerCase();
    const iconStyle = RISK_ICON_STYLES[riskKey] ?? RISK_ICON_STYLES.low;
    const isHighRisk = ['critical', 'high'].includes(riskKey);

    return (
        <SidePanel
            title="Subdomain Detail"
            subtitle={domain}
            onClose={onClose}
        >
            <div className="p-4 space-y-6">

                <div className="bg-slate-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-3 mb-4">
                        <div className={`p-2 rounded-lg ${iconStyle}`}>
                            {isHighRisk ? <AlertTriIcon /> : <CheckIcon />}
                        </div>
                        <div>
                            <div className="text-[14px] font-bold font-mono text-gray-900 break-all">{domain}</div>
                            {type && <div className="text-[11px] text-gray-500 font-medium">Type: {type}</div>}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                            <span className="text-[12px] text-gray-500">Risk Level</span>
                            <Badge label={risk} />
                        </div>
                        <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                            <span className="text-[12px] text-gray-500">Status</span>
                            <Badge label={status} className={status === 'Active' ? 'safe' : 'info'} />
                        </div>
                        {ip && (
                            <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                                <span className="text-[12px] text-gray-500">Resolved IP</span>
                                <span className="text-[11px] font-mono font-semibold text-primary">{ip}</span>
                            </div>
                        )}
                        {tech && (
                            <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                                <span className="text-[12px] text-gray-500">Technology</span>
                                <span className="text-[11px] font-semibold text-gray-700">{tech}</span>
                            </div>
                        )}
                    </div>
                </div>

                {openPorts.length > 0 && (
                    <div>
                        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <InfoIcon size={14} /> Open Ports
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                            {openPorts.map(port => (
                                <span
                                    key={port}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border ${[21, 22, 23, 3306, 5432, 6379, 27017].includes(port) ? 'bg-critical-secondary text-critical border-critical/20' : 'bg-info-secondary text-primary border-primary/10'}`}
                                >
                                    :{port}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {description && (
                    <div>
                        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <InfoIcon size={14} /> Finding Detail
                        </h3>
                        <div className="bg-white border border-gray-100 rounded-lg p-3">
                            <p className="text-[13px] text-gray-700 leading-relaxed m-0">{description}</p>
                        </div>
                    </div>
                )}

                {headers.length > 0 && (
                    <div>
                        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <InfoIcon size={14} /> Security Headers
                        </h3>
                        <div className="space-y-1.5">
                            {headers.map((h, i) => (
                                <div key={i} className="flex justify-between items-center px-2.5 py-1.5 bg-gray-50 rounded-lg">
                                    <span className="text-[11px] font-semibold text-gray-700">{h.name}</span>
                                    <Badge label={h.status} className={h.status === 'Present' ? 'safe' : h.status === 'Missing' ? 'critical' : 'medium'} />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {recommendation && (
                    <div>
                        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <CheckIcon size={14} /> Recommendation
                        </h3>
                        <div className="bg-success-secondary border border-success/20 rounded-lg p-3">
                            <p className="text-[12px] text-success leading-relaxed m-0">{recommendation}</p>
                        </div>
                    </div>
                )}

            </div>

            <SidePanel.Footer>
                <button
                    className="flex-1 p-[9px_6px] bg-gray-100 text-gray-700 rounded-lg text-[12px] font-bold hover:bg-gray-200 transition-colors"
                    onClick={onClose}
                >
                    Close
                </button>
            </SidePanel.Footer>
        </SidePanel>
    );
}

export default SubdomainSidePanel;
import SidePanel from "../common/SidePanel";
import Badge from "../common/Badge";
import { ShieldIcon, InfoIcon, AlertTriIcon, CheckIcon } from "../common/Icons";

const SEV_ICON_STYLES = {
    critical: 'bg-critical-secondary text-critical',
    high: 'bg-high-secondary text-high',
    medium: 'bg-medium-secondary text-medium',
    low: 'bg-low-secondary text-low',
    info: 'bg-info-secondary text-info',
};

function VulnSidePanel({ vuln, onClose }) {
    if (!vuln) return null;

    const { id, title, severity, component, description, recommendation, cvss, module, cweId, references } = vuln;
    const sevKey = severity?.toLowerCase();
    const iconStyle = SEV_ICON_STYLES[sevKey] ?? SEV_ICON_STYLES.info;
    const isCritical = ['critical', 'high'].includes(sevKey);

    return (
        <SidePanel
            title="Vulnerability Detail"
            subtitle={id || title}
            onClose={onClose}
        >
            <div className="p-4 space-y-6">

                <div className="bg-slate-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-3 mb-4">
                        <div className={`p-2 rounded-lg ${iconStyle}`}>
                            {isCritical ? <AlertTriIcon /> : <ShieldIcon />}
                        </div>
                        <div>
                            <div className="text-[14px] font-bold text-gray-900">{id || title}</div>
                            {module && (
                                <div className="text-[11px] text-gray-500 font-medium">Module: {module}</div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                            <span className="text-[12px] text-gray-500">Severity</span>
                            <Badge label={severity} />
                        </div>
                        {cvss && (
                            <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                                <span className="text-[12px] text-gray-500">CVSS Score</span>
                                <span className={`text-[12px] font-bold ${cvss >= 9 ? 'text-critical' : cvss >= 7 ? 'text-high' : cvss >= 4 ? 'text-medium' : 'text-low'}`}>
                                    {cvss} / 10
                                </span>
                            </div>
                        )}
                        {component && (
                            <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                                <span className="text-[12px] text-gray-500">Affected Component</span>
                                <span className="text-[11px] font-mono font-semibold text-primary">{component}</span>
                            </div>
                        )}
                        {cweId && (
                            <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                                <span className="text-[12px] text-gray-500">CWE</span>
                                <span className="text-[11px] font-mono font-semibold text-primary">{cweId}</span>
                            </div>
                        )}
                    </div>
                </div>

                {description && (
                    <div>
                        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <InfoIcon size={14} /> Description
                        </h3>
                        <div className="bg-white border border-gray-100 rounded-lg p-3">
                            <p className="text-[13px] text-gray-700 leading-relaxed m-0">{description}</p>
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

                {references && references.length > 0 && (
                    <div>
                        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <InfoIcon size={14} /> References
                        </h3>
                        <div className="space-y-1">
                            {references.map((ref, i) => (
                                <div key={i} className="px-2.5 py-1.5 bg-gray-50 rounded-lg text-[11px] font-mono text-primary break-all">
                                    {ref}
                                </div>
                            ))}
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

export default VulnSidePanel;
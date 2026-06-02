import SidePanel from "../common/SidePanel";
import Badge from "../common/Badge";
import { ShieldIcon, InfoIcon, AlertTriIcon, CheckIcon } from "../common/Icons";

const STATUS_PILL_CLASSES = {
    healthy: 'bg-success-secondary text-success',
    detected: 'bg-blue-100 text-blue-700',
    enforced: 'bg-success-secondary text-success',
    partial_enforcement: 'bg-medium-secondary text-medium',
    softfail: 'bg-medium-secondary text-medium',
    hardfail: 'bg-success-secondary text-success',
    likely_configured: 'bg-blue-100 text-blue-700',
    monitor_only: 'bg-medium-secondary text-medium',
    missing: 'bg-critical-secondary text-critical',
    legacy_protocols_enabled: 'bg-critical-secondary text-critical',
    policy_none: 'bg-critical-secondary text-critical',
    provider_detected: 'bg-blue-100 text-blue-700',
    known_providers_only: 'bg-success-secondary text-success',
    aggregate_only: 'bg-medium-secondary text-medium',
};


const SEV_ICON_STYLES = {
    critical: 'bg-critical-secondary text-critical',
    high: 'bg-high-secondary text-high',
    medium: 'bg-medium-secondary text-medium',
    low: 'bg-low-secondary text-low',
    info: 'bg-info-secondary text-info',
};

function FindingSidePanel({ finding, onClose }) {
    if (!finding) return null;
    const { title, summary, severity, description, recommendation, evidence, status, module, check } = finding;

    const sevKey = severity?.toLowerCase();
    const iconStyle = SEV_ICON_STYLES[sevKey] ?? SEV_ICON_STYLES.info;
    const isCritical = ['critical', 'high'].includes(sevKey);

    return (
        <SidePanel
            title="Security Finding"
            subtitle={title}
            onClose={onClose}
        >
            <div className="p-4 space-y-6">

                <div className="bg-slate-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-3 mb-4">
                        <div className={`p-2 rounded-lg ${iconStyle}`}>
                            {isCritical ? <AlertTriIcon /> : <ShieldIcon />}
                        </div>
                        <div>
                            <div className="text-[14px] font-bold text-gray-900">{title}</div>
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
                        <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                            <span className="text-[12px] text-gray-500">Status</span>
                            <Badge label={status?.replace(/_/g, '-')} />
                        </div>
                        {check && (
                            <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                                <span className="text-[12px] text-gray-500">Check</span>
                                <span className="text-[11px] font-mono font-semibold text-primary">
                                    {check.replace(/_/g, '-')}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {summary && (
                    <div>
                        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <InfoIcon size={14} /> Summary
                        </h3>
                        <div className="bg-white border border-gray-100 rounded-lg p-3">
                            <p className="text-[13px] text-gray-700 leading-relaxed m-0">{summary}</p>
                        </div>
                    </div>
                )}

                {description && (
                    <div>
                        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <InfoIcon size={14} /> Description
                        </h3>
                        <div className="bg-white border border-gray-100 rounded-lg p-3">
                            <p className="text-[12px] text-gray-500 leading-relaxed m-0">{description}</p>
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

                {evidence && (
                    <div>
                        <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <AlertTriIcon size={14} /> Raw Evidence
                        </h3>
                        <pre className="bg-[#1e1e2e] text-[#cdd6f4] text-[10.5px] p-3 rounded-lg overflow-auto max-h-64 leading-relaxed m-0">
                            {JSON.stringify(evidence, null, 2)}
                        </pre>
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

export default FindingSidePanel;

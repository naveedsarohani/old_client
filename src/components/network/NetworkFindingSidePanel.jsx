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

function NetworkFindingSidePanel({ item, onClose }) {
    if (!item) return null;

    const { title, subtitle, severity, details = [], description, recommendation } = item;
    const sevKey = severity?.toLowerCase();
    const iconStyle = SEV_ICON_STYLES[sevKey] ?? SEV_ICON_STYLES.info;
    const isCritical = ['critical', 'high'].includes(sevKey);

    return (
        <SidePanel title="Network Finding" subtitle={title} onClose={onClose}>
            <div className="p-4 space-y-6">
                <div className="bg-slate-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-3 mb-4">
                        <div className={`p-2 rounded-lg ${iconStyle}`}>
                            {isCritical ? <AlertTriIcon /> : <ShieldIcon />}
                        </div>
                        <div>
                            <div className="text-[14px] font-bold text-gray-900">{title}</div>
                            {subtitle && (
                                <div className="text-[11px] text-gray-500 font-medium">{subtitle}</div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        {severity && (
                            <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                                <span className="text-[12px] text-gray-500">Severity</span>
                                <Badge label={severity} />
                            </div>
                        )}
                        {details.map(({ label, value }) =>
                            value != null && (
                                <div key={label} className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                                    <span className="text-[12px] text-gray-500">{label}</span>
                                    <span className="text-[12px] font-semibold text-gray-800">{value}</span>
                                </div>
                            )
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

export default NetworkFindingSidePanel;

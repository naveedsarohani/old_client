import Tooltip from "../common/ToolTip";
import { XCircle, AlertTriangle, MinusCircle } from "lucide-react";

const ComplianceControlsTooltip = ({ targetId, totalFailed = 0, totalPartial = 0, totalMapped = 0 }) => {
    const criticalFailed = Math.round(totalFailed * 0.4);
    const highFailed     = totalFailed - criticalFailed;
    const maxBar         = Math.max(totalFailed, totalPartial, 1);

    const rows = [
        {
            Icon:      XCircle,
            iconClass: 'text-critical',
            label:     'Failed Controls',
            value:     totalFailed,
            desc:      totalFailed > 0
                ? `${criticalFailed} critical · ${highFailed} high priority`
                : 'No failed controls — great posture',
            barClass:  'bg-critical',
            barPct:    Math.min((totalFailed / maxBar) * 100, 100),
        },
        {
            Icon:      AlertTriangle,
            iconClass: 'text-medium',
            label:     'Partially Covered',
            value:     totalPartial,
            desc:      totalPartial > 0
                ? 'Evidence present but incomplete — needs strengthening'
                : 'No partially covered controls',
            barClass:  'bg-medium',
            barPct:    Math.min((totalPartial / maxBar) * 100, 100),
        },
        {
            Icon:      MinusCircle,
            iconClass: 'text-info',
            label:     'Need Additional Evidence',
            value:     totalPartial,
            desc:      'Controls evaluated but missing audit-ready documentation',
            barClass:  'bg-info',
            barPct:    Math.min((totalPartial / maxBar) * 100, 100),
        },
    ];

    return (
        <Tooltip targetId={targetId}>
            <div className="min-w-[280px] max-w-[340px]">
                <div className="mb-3 pb-2 border-b border-gray-100">
                    <span className="text-[12px] font-semibold text-gray-700">Controls Requiring Attention</span>
                    {totalMapped > 0 && (
                        <p className="text-[10px] text-gray-400 mt-0.5">
                            {totalFailed + totalPartial} of {totalMapped} total controls require action
                        </p>
                    )}
                </div>

                <ul className="space-y-3">
                    {rows.map(({ Icon, iconClass, label, value, desc, barClass, barPct }, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                            <Icon size={14} className={`${iconClass} mt-0.5 shrink-0`} />
                            <div className="flex-1">
                                <div className="flex justify-between items-center mb-[3px]">
                                    <span className="text-[11px] text-gray-600">{label}</span>
                                    <span className="text-[12px] font-bold text-gray-900">{value}</span>
                                </div>
                                <div className="h-[3px] bg-gray-100 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${barClass}`} style={{ width: `${barPct}%` }} />
                                </div>
                                <p className="text-[9px] text-gray-400 mt-0.5 m-0">{desc}</p>
                            </div>
                        </li>
                    ))}
                </ul>

                <div className="mt-3 pt-2 border-t border-gray-100 text-[9px] text-gray-400">
                    Resolve failed controls first — they directly reduce your compliance score.
                </div>
            </div>
        </Tooltip>
    );
};

export default ComplianceControlsTooltip;

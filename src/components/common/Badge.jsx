import { Fragment, useState } from "react";
import String from "../../utils/string";
import Tooltip from "./ToolTip";

const Badge = ({ label, className, tooltip }) => {
    const [targetId] = useState(() =>
        tooltip ? 'badge-' + label?.toLowerCase().replace(/\s+/g, '-') + '-' + Math.random().toString(36).substr(2, 5) : null
    );

    const map = {
        primary: 'text-primary bg-primary-secondary border border-primary/10',
        critical: 'text-critical bg-critical-secondary border border-critical/10',
        high: 'text-high bg-high-secondary border border-high/10',
        moderate: 'text-medium bg-medium-secondary border border-medium/10',
        medium: 'text-medium bg-medium-secondary border border-medium/10',
        low: 'text-low bg-low-secondary border border-low/10',
        safe: 'text-success bg-success-secondary border border-success/10',
        success: 'text-success bg-success-secondary border border-success/10',
        info: 'text-info bg-info-secondary border border-info/10',
        'high risk': 'text-critical bg-critical-secondary border border-critical/10',
        'suspicious': 'text-high bg-high-secondary border border-high/10',
        'similarity/moderate': 'text-medium bg-medium-secondary border border-medium/10',
        'Active-Critical': 'bg-critical-secondary text-critical border border-critical/10',
        'Active-Medium': 'bg-medium-secondary text-medium border border-medium/10',
        'Active-Low': 'bg-success-secondary text-success border border-success/10',
        'Parked': 'bg-info-secondary text-info border border-info/10',
        'Unregistered': 'bg-primary-secondary text-primary border border-primary/10',
        'Unknown': 'bg-info-secondary text-info border border-info/10',
        healthy: 'bg-success-secondary text-success border border-success/10 ',
        detected: 'bg-primary-secondary text-primary border border-primary/10 ',
        enforced: 'bg-success-secondary text-success border border-success/10',
        'partial-enforcement': 'bg-medium-secondary text-medium border border-medium/10',
        softfail: 'bg-medium-secondary text-medium border border-medium/10',
        hardfail: 'bg-success-secondary text-success border border-success/10',
        'likely-configured': 'bg-primary-secondary text-primary border border-primary/10',
        'monitor-only': 'bg-medium-secondary text-medium',
        missing: 'bg-critical-secondary text-critical border border-success/10',
        'legacy-protocols-enabled': 'bg-critical-secondary text-critical border border-critical/10',
        'policy-none': 'bg-critical-secondary text-critical border border-critical/10',
        'provider-detected': 'bg-primary-secondary text-primary border border-primary/10',
        'known-providers-only': 'bg-success-secondary text-success border border-success/10',
        'aggregate-only': 'bg-medium-secondary text-medium border border-medium/10',
    };

    return (
        <Fragment>
            {tooltip && (
                <Tooltip targetId={targetId}>
                    <div className="text-[11px] leading-relaxed font-normal max-w-[200px]">
                        {tooltip}
                    </div>
                </Tooltip>
            )}

            <span id={targetId} className={`inline-block py-[3px] px-[9px] rounded-[5px] text-[11px] font-semibold whitespace-nowrap ${map[className ?? label?.toLowerCase()] ?? 'bg-info-secondary text-info'}`}>
                {String.capEach(label?.replace(/[-_]/g, ' '))}
            </span>
        </Fragment>
    );
}

export default Badge;
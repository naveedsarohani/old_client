import { useState, useEffect } from 'react';
import { Info, AlertTriangle, ShieldCheck, ShieldAlert, X } from 'lucide-react';

const SEVERITY_STYLES = {
    safe: {
        bg: 'bg-success-secondary',
        border: 'border-success/25',
        accentBar: 'bg-success',
        icon: ShieldCheck,
        iconColor: 'text-success',
        titleColor: 'text-success',
        dismissColor: 'text-success hover:bg-success/15',
        title: 'All Clear',
    },
    low: {
        bg: 'bg-low-secondary',
        border: 'border-low/25',
        accentBar: 'bg-low',
        icon: Info,
        iconColor: 'text-low',
        titleColor: 'text-low',
        dismissColor: 'text-low hover:bg-low/15',
        title: 'Low Risk',
    },
    medium: {
        bg: 'bg-medium-secondary',
        border: 'border-medium/25',
        accentBar: 'bg-medium',
        icon: AlertTriangle,
        iconColor: 'text-medium',
        titleColor: 'text-medium',
        dismissColor: 'text-medium hover:bg-medium/15',
        title: 'Needs Attention',
    },
    high: {
        bg: 'bg-high-secondary',
        border: 'border-high/25',
        accentBar: 'bg-high',
        icon: AlertTriangle,
        iconColor: 'text-high',
        titleColor: 'text-high',
        dismissColor: 'text-high hover:bg-high/15',
        title: 'Action Required',
    },
    critical: {
        bg: 'bg-critical-secondary',
        border: 'border-critical/25',
        accentBar: 'bg-critical',
        icon: ShieldAlert,
        iconColor: 'text-critical',
        titleColor: 'text-critical',
        dismissColor: 'text-critical hover:bg-critical/15',
        title: 'Urgent Action Needed',
    },
};

const InsightBanner = ({ message, severity = 'medium', isLoading = false }) => {
    const [dismissed, setDismissed] = useState(false);

    // Re-show banner whenever the message updates (e.g. after data refreshes)
    useEffect(() => {
        setDismissed(false);
    }, [message]);

    if (isLoading || !message || dismissed) return null;

    const style = SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.medium;
    const Icon = style.icon;

    return (
        <div className={`rounded-lg border overflow-hidden flex ${style.bg} ${style.border}`}>
            {/* Left accent bar */}
            {/* <div className={`w-1 shrink-0 ${style.accentBar}`} /> */}

            {/* Content */}
            <div className="flex items-start gap-3 px-4 py-3.5 flex-1 min-w-0">
                <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${style.bg} border ${style.border}`}>
                    <Icon size={16} className={style.iconColor} />
                </div>
                <div className="min-w-0 flex-1">
                    <p className={`text-xs font-bold uppercase tracking-wide mb-0.5 ${style.titleColor}`}>
                        {style.title}
                    </p>
                    <p className="text-[13px] text-guardian-navy font-medium leading-relaxed m-0">
                        {message}
                    </p>
                </div>
            </div>

            {/* Dismiss button */}
            <button
                onClick={() => setDismissed(true)}
                aria-label="Dismiss"
                className={`shrink-0 self-start mt-2 mr-2 p-1.5 rounded-lg border-none bg-transparent cursor-pointer transition-colors ${style.dismissColor}`}
            >
                <X size={14} />
            </button>
        </div>
    );
};

export default InsightBanner;

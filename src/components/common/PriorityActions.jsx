import { Zap, Clock, Eye } from 'lucide-react';
import Badge from './Badge'
import DashboardCard from './DashboardCard'

const COLUMNS = [
    {
        key: 'fixNow',
        title: 'Fix Now',
        subtitle: 'Urgent issues requiring immediate action',
        infoText: 'Critical issues that require immediate attention. These vulnerabilities are actively putting your domain or email security at high risk.',
        Icon: Zap,
        iconBg: 'bg-critical-secondary',
        iconColor: 'text-critical',
        itemBorder: 'border-critical/15',
        itemBg: 'hover:bg-critical-secondary/40',
        emptyText: 'No urgent fixes needed',
    },
    {
        key: 'fixNext',
        title: 'Fix Next',
        subtitle: 'Important items to address soon',
        infoText: 'Important security improvements that should be addressed soon to strengthen your overall defense and follow best practices.',
        Icon: Clock,
        iconBg: 'bg-medium-secondary',
        iconColor: 'text-medium',
        itemBorder: 'border-medium/15',
        itemBg: 'hover:bg-medium-secondary/40',
        emptyText: 'No pending fixes',
    },
    {
        key: 'monitor',
        title: 'Monitor',
        subtitle: 'Keep an eye on these items',
        infoText: 'Settings that are currently stable but should be periodically reviewed to ensure they remain optimized and secure.',
        Icon: Eye,
        iconBg: 'bg-primary-secondary',
        iconColor: 'text-primary',
        itemBorder: 'border-primary/15',
        itemBg: 'hover:bg-primary-secondary/10',
        emptyText: 'Nothing to monitor',
    },
];

const PriorityActions = ({ fixNow = [], fixNext = [], monitor = [], onItemClick, isLoading = false }) => {
    if (isLoading) return null;

    const data = { fixNow, fixNext, monitor };
    const hasAny = fixNow.length > 0 || fixNext.length > 0 || monitor.length > 0;
    if (!hasAny) return null;

    const badgeColor = { fixNow: 'critical', fixNext: 'medium', monitor: 'primary' };

    return (
        <>
            {/* eslint-disable-next-line no-unused-vars */}
            {COLUMNS.map(({ key, title, subtitle, infoText, Icon, iconBg, iconColor, itemBorder, itemBg, emptyText }) => (
                <DashboardCard key={key} className="h-fit" title={title} subtitle={subtitle} infoText={infoText} cardIcon={<Icon size={18} />} cardIconClass={iconColor + ' ' + iconBg}>
                    <div className="space-y-1.5 overflow-y-auto max-h-[280px] pr-0.5">
                        {data[key].length === 0 ? (
                            <p className="text-xs text-info italic py-3 text-center m-0">{emptyText}</p>
                        ) : (
                            data[key].map((item, i) => (
                                <div
                                    key={i}
                                    onClick={() => onItemClick?.(item)}
                                    className={`group px-3 py-2 rounded-lg border ${itemBorder} ${itemBg} cursor-pointer transition-colors duration-500`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex-1 min-w-0 flex flex-col pt-[2px] text-xs text-gray-700 leading-relaxed">
                                            {/* Truncated State (Visible Idle, Hidden Hover) */}
                                            <div className="grid grid-rows-[1fr] group-hover:grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-in-out" aria-hidden="false">
                                                <div className="overflow-hidden min-h-0">
                                                    <span className="block truncate opacity-100 group-hover:opacity-0 transition-opacity duration-500">
                                                        {item.plainLabel || item.title}
                                                    </span>
                                                </div>
                                            </div>
                                            {/* Expanded State (Hidden Idle, Visible Hover) */}
                                            <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] transition-[grid-template-rows] duration-500 ease-in-out" aria-hidden="true">
                                                <div className="overflow-hidden min-h-0">
                                                    <span className="block opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-75">
                                                        {item.plainLabel || item.title}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="shrink-0 flex items-start">
                                            {item.module && <Badge className={badgeColor[key] ?? 'primary'} label={item.module} />}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </DashboardCard>
            ))}
        </>
    );
};

export default PriorityActions;

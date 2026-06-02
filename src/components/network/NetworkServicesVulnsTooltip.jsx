import Tooltip from "../common/ToolTip";

const NetworkServicesVulnsTooltip = ({ targetId, servicesSummary = {} }) => {
    const items = [
        {
            label: 'Service Fingerprints',
            value: servicesSummary.fingerprints ?? 0,
            desc: 'Unique service banners captured across all open ports',
            color: 'text-primary',
        },
        {
            label: 'Outdated Services',
            value: servicesSummary.outdated ?? 0,
            desc: 'Services running end-of-life or unpatched versions',
            color: 'text-medium',
        },
        {
            label: 'CVEs Matched',
            value: servicesSummary.cvesMatched ?? 0,
            desc: 'Known public vulnerabilities mapped to detected services',
            color: 'text-high',
        },
        {
            label: 'Critical / High CVEs',
            value: servicesSummary.criticalHighCves ?? 0,
            desc: 'Exploitable vulnerabilities requiring urgent remediation',
            color: 'text-critical',
        },
    ];

    return (
        <Tooltip targetId={targetId}>
            <div className="min-w-[260px] max-w-[320px]">
                <div className="mb-3 pb-2 border-b border-gray-100">
                    <span className="text-[12px] font-semibold text-gray-700">Services & Vulnerability Breakdown</span>
                </div>
                <ul className="space-y-3">
                    {items.map((item, i) => (
                        <li key={i}>
                            <div className="flex justify-between items-center mb-[2px]">
                                <span className="text-[11px] text-gray-600">{item.label}</span>
                                <span className={`text-[13px] font-bold ${item.color}`}>{item.value}</span>
                            </div>
                            <p className="text-[10px] text-gray-400 m-0">{item.desc}</p>
                        </li>
                    ))}
                </ul>
            </div>
        </Tooltip>
    );
};

export default NetworkServicesVulnsTooltip;

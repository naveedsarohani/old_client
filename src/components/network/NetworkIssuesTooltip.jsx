import Tooltip from "../common/ToolTip";

const NetworkIssuesTooltip = ({ targetId, issuesSummary = {} }) => {
    const levels = [
        { label: 'Critical', value: issuesSummary.critical ?? 0, barClass: 'bg-critical', textClass: 'text-critical' },
        { label: 'High', value: issuesSummary.high ?? 0, barClass: 'bg-high', textClass: 'text-high' },
        { label: 'Medium', value: issuesSummary.medium ?? 0, barClass: 'bg-medium', textClass: 'text-medium' },
        { label: 'Low', value: issuesSummary.low ?? 0, barClass: 'bg-low', textClass: 'text-success' },
    ];
    const total = issuesSummary.total || levels.reduce((s, l) => s + l.value, 0) || 1;

    return (
        <Tooltip targetId={targetId}>
            <div className="min-w-[240px] max-w-[300px]">
                <div className="flex justify-between items-center mb-3 pb-2 border-b border-gray-100">
                    <span className="text-[12px] font-semibold text-gray-700">Issues Breakdown</span>
                    <span className="text-[13px] font-bold text-gray-900">
                        {total} <span className="text-[10px] font-normal text-gray-400">total</span>
                    </span>
                </div>
                <ul className="space-y-[10px]">
                    {levels.map((level, i) => (
                        <li key={i}>
                            <div className="flex justify-between items-center text-[11px] mb-[3px]">
                                <span className="text-gray-600">{level.label}</span>
                                <span className={`font-bold ${level.textClass}`}>{level.value}</span>
                            </div>
                            <div className="h-[3px] bg-gray-100 rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full ${level.barClass}`}
                                    style={{ width: `${Math.min((level.value / total) * 100, 100)}%` }}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
                <p className="text-[10px] text-gray-400 mt-3 pt-2 border-t border-gray-100 m-0">
                    Click the card to scroll to the full findings list.
                </p>
            </div>
        </Tooltip>
    );
};

export default NetworkIssuesTooltip;

import Badge from "../common/Badge";


const getThreatTooltip = (summary, listLength, typeLabel) => {
    if (summary?.critical > 0) {
        return `${summary.critical} newly registered ${typeLabel} — high risk`;
    }
    if (summary?.medium > 0) {
        return `${summary.medium} recently registered ${typeLabel} — moderate concern`;
    }
    if (listLength > 0) {
        return `${listLength} ${typeLabel} — all low risk`;
    }
    return `No ${typeLabel} detected`;
};

const CardRow = ({ count, label, summary, typeLabel, badge = true, ...props }) => (
    <div {...props}>
        <div className="bp-threat-row flex items-center">
            <div className="min-w-[40px] flex items-center">
                <span className="bp-threat-num text-2xl font-bold leading-none">{count}</span>
            </div>

            <div className="flex-grow flex flex-col justify-center">
                <span className="bp-threat-label text-[13px] font-semibold text-gray-700">
                    {label}
                </span>

                {summary && summary.total > 0 && (
                    <div className="flex gap-2 mt-0.5">
                        {summary.critical > 0 && <span className="text-[10px] text-high font-semibold">{summary.critical} Critical</span>}
                        {summary.medium > 0 && <span className="text-[10px] text-medium font-semibold">{summary.medium} Medium</span>}
                        {summary.low > 0 && <span className="text-[10px] text-success font-semibold">{summary.low} Low</span>}
                    </div>
                )}
            </div>

            {badge && <div className="flex items-center" data-suppress-parent-tooltip>
                <Badge
                    label={summary?.critical > 0 ? 'high' : summary?.medium > 0 ? 'moderate' : 'low'}
                    tooltip={getThreatTooltip(summary, count, typeLabel)}
                />
            </div>}
        </div>
    </div>
);

export default CardRow;
import Tooltip from "../common/ToolTip";

const ScoreBreakdownTooltip = ({ breakdown, score }) => {
    return (
        <Tooltip targetId="risk-score-trigger">
            <div className="space-y-3">
                <div className="flex justify-between items-center border-b pb-2 mb-2">
                    <span className="text-[12px] font-bold text-gray-700">Risk Analysis</span>
                    <span className="text-[12px] font-black text-primary">{score}</span>
                </div>

                {breakdown?.length === 0 ? (
                    <p className="text-[11px] text-green-600 font-medium italic">
                        No threats detected — Domain is secure.
                    </p>
                ) : (
                    <ul className="space-y-2">
                        {breakdown.map((item, i) => (
                            <li key={i} className="flex justify-between items-start gap-3 text-[11px]">
                                <span className="text-gray-500 flex-1 leading-relaxed">
                                    {item.label}
                                </span>
                                <span className={`font-bold shrink-0 text-${item.level?.toLowerCase() || 'info'}`}>
                                    {item.level?.toUpperCase()}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </Tooltip>
    );
};

export default ScoreBreakdownTooltip;
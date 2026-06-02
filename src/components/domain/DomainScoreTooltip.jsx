import Tooltip from "../common/ToolTip";

const ptsTextClass = (pts) =>
    pts >= 30 ? 'text-critical'
  : pts >= 15 ? 'text-medium'
  :             'text-success';

const ptsBgClass = (pts) =>
    pts >= 30 ? 'bg-critical'
  : pts >= 15 ? 'bg-medium'
  :             'bg-success';

const DomainScoreTooltip = ({ targetId, riskBreakdown = [], riskScore = 0 }) => {
    return (
        <Tooltip targetId={targetId}>
            <div className="min-w-[280px] max-w-[340px]">
                <div className="flex justify-between items-center mb-3 pb-2 border-b border-gray-100">
                    <span className="text-[12px] font-semibold text-gray-700">Risk Score Breakdown</span>
                    <span className="text-[13px] font-bold text-gray-900">
                        {riskScore} <span className="text-[10px] font-normal text-gray-400">/ 100</span>
                    </span>
                </div>

                {riskBreakdown.length === 0 ? (
                    <p className="text-[11px] text-success font-medium py-1">
                        No threats detected — score is 0
                    </p>
                ) : (
                    <ul className="space-y-[10px]">
                        {riskBreakdown.map((item, i) => (
                            <li key={i}>
                                <div className="flex justify-between items-start gap-2 text-[11px] mb-[3px]">
                                    <span className="text-gray-600 flex-1 leading-relaxed">{item.label}</span>
                                    <span className={`font-bold shrink-0 ${ptsTextClass(item.points)}`}>
                                        {item.points}/100
                                    </span>
                                </div>
                                <div className="h-[3px] bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full ${ptsBgClass(item.points)}`}
                                        style={{ width: `${Math.min(item.points, 100)}%` }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <div className="mt-4 pt-3 border-t border-gray-100">
                    <p className="text-[9px] text-gray-400 mb-1 font-medium uppercase tracking-wide">Risk thresholds</p>
                    <div className="relative h-[5px] rounded-full overflow-hidden flex">
                        <div className="bg-success" style={{ width: '1%' }} />
                        <div className="bg-low" style={{ width: '29%' }} />
                        <div className="bg-medium" style={{ width: '20%' }} />
                        <div className="bg-critical" style={{ width: '50%' }} />
                    </div>
                    <div className="relative h-[10px]">
                        <div
                            className="absolute top-0 w-[2px] h-[8px] rounded-full bg-gray-800"
                            style={{ left: `${Math.min(riskScore, 99)}%`, transform: 'translateX(-50%)' }}
                        />
                    </div>
                    <div className="flex justify-between text-[9px] text-gray-400 mt-[-2px]">
                        <span>Safe</span>
                        <span>Low (&lt;30)</span>
                        <span>Med (30-50)</span>
                        <span>High (&gt;50)</span>
                    </div>
                </div>
            </div>
        </Tooltip>
    );
};

export default DomainScoreTooltip;

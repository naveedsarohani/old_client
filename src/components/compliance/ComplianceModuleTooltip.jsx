import Tooltip from "../common/ToolTip";

const ComplianceModuleTooltip = ({ targetId, modulesData = [] }) => (
    <Tooltip targetId={targetId}>
        <div className="min-w-[280px] max-w-[340px]">
            <div className="mb-3 pb-2 border-b border-gray-100">
                <span className="text-[12px] font-semibold text-gray-700">Module Compliance Breakdown</span>
            </div>

            <ul className="space-y-3">
                {modulesData.map((m, i) => {
                    const total = m.passed + m.failed + m.partial;
                    const passPct = total > 0 ? Math.round((m.passed / total) * 100) : 0;
                    return (
                        <li key={i}>
                            <div className="flex justify-between items-center mb-[3px]">
                                <span className="text-[11px] font-semibold text-gray-700">{m.name}</span>
                                <span className={`text-[11px] font-bold ${m.score >= 70 ? 'text-success' : m.score >= 50 ? 'text-medium' : 'text-critical'}`}>
                                    {m.score}
                                </span>
                            </div>
                            <div className="h-[4px] bg-gray-100 rounded-full overflow-hidden flex">
                                <div className="bg-success rounded-full" style={{ width: `${passPct}%` }} />
                                <div
                                    className="bg-critical rounded-full"
                                    style={{ width: `${total > 0 ? Math.round((m.failed / total) * 100) : 0}%` }}
                                />
                                <div
                                    className="bg-medium rounded-full"
                                    style={{ width: `${total > 0 ? Math.round((m.partial / total) * 100) : 0}%` }}
                                />
                            </div>
                            <div className="flex gap-3 mt-0.5 text-[9px]">
                                <span className="text-success">{m.passed} passed</span>
                                <span className="text-critical">{m.failed} failed</span>
                                <span className="text-medium">{m.partial} partial</span>
                            </div>
                        </li>
                    );
                })}
            </ul>

            <div className="mt-3 pt-2 border-t border-gray-100 flex gap-3 text-[9px] text-gray-400">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-success inline-block" /> Passed</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-critical inline-block" /> Failed</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-medium inline-block" /> Partial</span>
            </div>
        </div>
    </Tooltip>
);

export default ComplianceModuleTooltip;

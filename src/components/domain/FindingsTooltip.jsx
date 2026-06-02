import Tooltip from "../common/ToolTip";

const SEV_COLOR = {
    critical: 'text-critical',
    high:     'text-high',
    medium:   'text-medium',
    low:      'text-low',
    info:     'text-info',
};

const FindingsTooltip = ({ targetId, allFindings }) => {
    const modules = [...new Set(allFindings.map(f => f.module))];

    return (
        <Tooltip targetId={targetId}>
            <div className="space-y-2.5">
                <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-1">
                    <span className="text-[12px] font-bold text-gray-700">Findings by Module</span>
                    <span className="text-[12px] font-black text-primary">{allFindings.length} total</span>
                </div>

                {modules.length === 0 ? (
                    <p className="text-[11px] text-success font-medium italic">
                        No findings detected.
                    </p>
                ) : (
                    modules.map(mod => {
                        const modFindings = allFindings.filter(f => f.module === mod);
                        const worst = modFindings[0]?.severity?.toLowerCase();
                        return (
                            <div key={mod} className="flex justify-between items-center text-[11px]">
                                <span className="text-gray-500 font-semibold">{mod}</span>
                                <span className={`font-bold ${SEV_COLOR[worst] ?? 'text-info'}`}>
                                    {modFindings.length} finding{modFindings.length !== 1 ? 's' : ''}
                                </span>
                            </div>
                        );
                    })
                )}
            </div>
        </Tooltip>
    );
};

export default FindingsTooltip;

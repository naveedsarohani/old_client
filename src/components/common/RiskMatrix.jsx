import React from 'react';

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low'];
const ASSET_ORDER = ['low', 'medium', 'high', 'critical'];

const PRIORITY_STYLES = {
    P0_PATCH_NOW: 'bg-critical text-white border-critical',
    P0_PATCH: 'bg-high text-white border-high',
    P1: 'bg-medium text-white border-medium',
    P2: 'bg-primary text-white border-primary',
    P3: 'bg-gray-200 text-gray-700 border-gray-300',
};

const SEV_BG_MAP = {
    critical: 'bg-critical/10',
    high: 'bg-high/10',
    medium: 'bg-medium/10',
    low: 'bg-primary/10',
};

function RiskMatrix({ cells = [], summary = [], onCellClick }) {
    const cellMap = {};
    cells.forEach((cell) => {
        if (!cellMap[cell.severity]) cellMap[cell.severity] = {};
        cellMap[cell.severity][cell.asset_value] = cell;
    });

    return (
        <div className="space-y-3">
            <div className="grid gap-1" style={{ gridTemplateColumns: 'auto repeat(4, 1fr)' }}>
                <div className="text-[10px] text-gray-400 flex items-end justify-end pb-1 pr-2">
                    Severity / Asset
                </div>
                {ASSET_ORDER.map((av) => (
                    <div key={av} className="text-[10px] font-semibold text-gray-500 text-center pb-1 capitalize">
                        {av}
                    </div>
                ))}

                {SEVERITY_ORDER.map((sev) => (
                    <React.Fragment key={sev}>
                        <div className="text-[10px] font-semibold text-gray-500 flex items-center justify-end pr-2 capitalize">
                            {sev}
                        </div>
                        {ASSET_ORDER.map((av) => {
                            const cell = cellMap[sev]?.[av];
                            const count = cell?.finding_count || 0;
                            const priority = cell?.priority || 'P3';
                            const hasFindings = count > 0;

                            return (
                                <button
                                    key={`${sev}-${av}`}
                                    onClick={() => hasFindings && onCellClick?.(cell)}
                                    disabled={!hasFindings}
                                    className={`
                                        relative rounded-lg border p-2 text-center transition-all
                                        ${hasFindings
                                            ? `${PRIORITY_STYLES[priority] || PRIORITY_STYLES.P3} shadow-sm hover:shadow-md hover:scale-[1.02] cursor-pointer`
                                            : `${SEV_BG_MAP[sev]} border-transparent opacity-40 cursor-default`
                                        }
                                    `}
                                >
                                    {hasFindings ? (
                                        <>
                                            <div className="text-lg font-bold leading-none">{count}</div>
                                            <div className="text-[9px] mt-0.5 opacity-90">{priority}</div>
                                        </>
                                    ) : (
                                        <div className="text-xs text-gray-400">—</div>
                                    )}
                                </button>
                            );
                        })}
                    </React.Fragment>
                ))}
            </div>

            {summary.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                    {summary.map((s, i) => (
                        <div
                            key={i}
                            className={`
                                inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-medium
                                ${PRIORITY_STYLES[s.priority] || PRIORITY_STYLES.P3}
                            `}
                        >
                            <span>{s.finding_count} findings</span>
                            <span className="opacity-75">{s.priority}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default RiskMatrix;

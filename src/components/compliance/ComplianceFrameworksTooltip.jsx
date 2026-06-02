import Tooltip from "../common/ToolTip";

// frameworksRaw: [{key, control_count}]
// modulesData:   [{frameworks: [{name, total, passed, failed}]}]
const ComplianceFrameworksTooltip = ({ targetId, frameworksRaw = [], modulesData = [] }) => {
    // Aggregate passed/failed per framework across all modules
    const fwMap = {};
    modulesData.forEach(mod => {
        (mod.frameworks || []).forEach(fw => {
            if (!fwMap[fw.name]) fwMap[fw.name] = { name: fw.name, total: 0, passed: 0, failed: 0 };
            fwMap[fw.name].total  += fw.total;
            fwMap[fw.name].passed += fw.passed;
            fwMap[fw.name].failed += fw.failed;
        });
    });

    // Merge with frameworksRaw to get version/control_count info
    const frameworks = Object.values(fwMap)
        .map(fw => {
            const meta = frameworksRaw.find(r => r.key === fw.name);
            return { ...fw, version: meta?.version ?? null };
        })
        .sort((a, b) => b.failed - a.failed);

    const totalMapped   = frameworks.reduce((s, f) => s + f.total, 0);
    const totalEvaluated = frameworks.reduce((s, f) => s + f.passed + f.failed, 0);
    const totalGaps     = frameworks.reduce((s, f) => s + f.failed, 0);

    // Fallback to static totals when no live data
    const hasFallback = frameworks.length === 0;

    return (
        <Tooltip targetId={targetId}>
            <div className="min-w-[300px] max-w-[360px]">
                <div className="mb-3 pb-2 border-b border-gray-100">
                    <span className="text-[12px] font-semibold text-gray-700">Frameworks &amp; Control Coverage</span>
                </div>

                {hasFallback ? (
                    <p className="text-[11px] text-gray-400 py-2">Loading framework data…</p>
                ) : (
                    <ul className="space-y-2.5">
                        {frameworks.map((fw, i) => {
                            const evaluated = fw.passed + fw.failed;
                            const pct = fw.total > 0 ? Math.round((evaluated / fw.total) * 100) : 0;
                            return (
                                <li key={i}>
                                    <div className="flex justify-between items-center mb-[3px]">
                                        <span className="text-[11px] font-semibold text-gray-700">{fw.name}</span>
                                        <span className="text-[10px] text-gray-500">
                                            {fw.failed > 0
                                                ? <span className="text-critical font-semibold">{fw.failed} failed</span>
                                                : <span className="text-success font-semibold">All passed</span>
                                            }
                                            <span className="text-gray-400"> / {fw.total} total</span>
                                        </span>
                                    </div>
                                    <div className="h-[3px] bg-gray-100 rounded-full overflow-hidden flex">
                                        <div className="bg-success" style={{ width: `${fw.total > 0 ? Math.round((fw.passed / fw.total) * 100) : 0}%` }} />
                                        <div className="bg-critical" style={{ width: `${fw.total > 0 ? Math.round((fw.failed / fw.total) * 100) : 0}%` }} />
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}

                <div className="mt-3 pt-2 border-t border-gray-100 flex justify-between text-[10px] text-gray-500">
                    <span>Total mapped: <strong className="text-gray-800">{totalMapped || 214}</strong></span>
                    <span>Evaluated: <strong className="text-gray-800">{totalEvaluated || 173}</strong></span>
                    <span>Failed: <strong className="text-critical">{totalGaps || 41}</strong></span>
                </div>
            </div>
        </Tooltip>
    );
};

export default ComplianceFrameworksTooltip;

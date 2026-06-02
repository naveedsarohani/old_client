const ptsTextClass = (pts) =>
    pts >= 30 ? 'text-critical'
  : pts >= 15 ? 'text-medium'
  :             'text-success';

const ptsBgClass = (pts) =>
    pts >= 30 ? 'bg-critical'
  : pts >= 15 ? 'bg-medium'
  :             'bg-success';

const ScoreDrivers = ({ breakdown = [], maxItems = 3 }) => {
    const topItems = breakdown.slice(0, maxItems);

    if (topItems.length === 0) {
        return (
            <div className="mt-3 px-3 py-2.5 bg-success-secondary rounded-lg">
                <p className="text-[13px] text-success font-medium m-0 text-center">
                    No risk factors detected
                </p>
            </div>
        );
    }

    return (
        <div className="mt-3 space-y-2">
            <p className="text-xs text-info font-bold uppercase tracking-wider m-0">Top Risk Drivers</p>
            {topItems.map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center mb-1">
                            <span className="text-[13px] text-gray-600 truncate flex-1 mr-2">{item.label}</span>
                            <span className={`text-[13px] font-bold shrink-0 ${ptsTextClass(item.points)}`}>
                                +{item.points}
                            </span>
                        </div>
                        <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${ptsBgClass(item.points)}`}
                                style={{ width: `${Math.min(item.points * 2, 100)}%` }}
                            />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default ScoreDrivers;

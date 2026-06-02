const CipherBar = ({ label, count, total, colorClass }) => (
    <div className="mb-2">
        <div className="flex justify-between mb-0.5">
            <span className="text-xs text-gray-500">{label}</span>
            <span className={`text-xs font-bold ${colorClass}`}>{count}</span>
        </div>
        <div className="h-1 rounded-full bg-gray-200 overflow-hidden">
            <div
                className={`h-full rounded-full transition-all duration-500 ${colorClass.replace('text-', 'bg-')}`}
                style={{ width: `${total > 0 ? (count / total) * 100 : 0}%` }}
            />
        </div>
    </div>
);

export default CipherBar;
const TableSummary = ({ summary }) => {
    if (!summary || summary.total === 0) return null;
    return (
        <div className="flex flex-wrap gap-2">
            {summary.critical > 0 && (
                <span className="text-[10px] text-high font-semibold">{summary.critical} Critical</span>
            )}
            {summary.medium > 0 && (
                <span className="text-[10px] text-medium font-semibold"> {summary.medium} Medium</span>
            )}
            {summary.low > 0 && (
                <span className="text-[10px] text-success font-semibold">{summary.low} Low</span>
            )}
            <span className="text-[10px] text-info font-semibold">{summary.total} total</span>
        </div>
    );
};

export default TableSummary;
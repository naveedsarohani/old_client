const DashboardCardSectionCounterBox = ({ boxes }) => {
    return (
        <div className="flex flex-row gap-2 mb-4 w-full">
            {Object.entries(boxes).map(([key, val]) => (
                <div key={key} className="flex-1 text-center !mt-0 py-2 bg-gray-50 rounded-lg">
                    <div className="text-xl font-extrabold text-primary">{val}</div>
                    <div className="text-xs text-info">{key}</div>
                </div>
            ))}
        </div>
    );
}
export default DashboardCardSectionCounterBox;
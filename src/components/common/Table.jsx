const Table = ({ header, maxHeight = null, children, emptyMessage = 'No data available' }) => {
    const isEmpty = !children || (Array.isArray(children) && children.length === 0);

    const containerStyle = maxHeight ? { maxHeight } : {};

    return (
        <div className={`overflow-auto themed-scroll ${maxHeight ? '' : 'max-h-none'}`} style={containerStyle}>
            <table className="table">
                <thead className="sticky top-0 z-10">
                    <tr>{header.map(th => <th key={th}>{th}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-gray-50 bg-white">
                    {isEmpty ? (
                        <tr>
                            <td colSpan={header.length} className="text-center py-8 text-gray-400 text-[12px] italic">
                                {emptyMessage}
                            </td>
                        </tr>
                    ) : children}
                </tbody>
            </table>
        </div>
    )
}

export default Table;
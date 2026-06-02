const DashboardCardNote = ({ icon, label, sublabel, ...props }) => {
    return (
        <div  {...props} className={`flex items-center gap-3 p-3 rounded-lg mb-3 border ${props.className}`}>
            {icon && <span className="text-2xl">{icon}</span>}
            <div>
                {label && <div className="text-sm font-bold text-gray-900">{label}</div>}
                {sublabel && <div className="text-xs">{sublabel}</div>}
            </div>
        </div>
    )
}

export default DashboardCardNote;
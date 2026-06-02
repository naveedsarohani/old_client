const DashboardCardSection = ({ title, children, ...props }) => {
    return (
        <div className="mb-4">
            <p {...props} className={`text-xs font-bold mb-2 text-info ${props.className}`}>{title}</p>
            {children}
        </div>
    )
}

export default DashboardCardSection;
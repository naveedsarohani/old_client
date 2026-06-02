const DOMAIN_STATE_STYLES = {
    'Active-Critical': 'bg-critical-secondary text-critical border border-critical/10',
    'Active-Medium': 'bg-medium-secondary text-medium border border-medium/10',
    'Active-Low': 'bg-success-secondary text-success border border-success/10',
    'Parked': 'bg-info-secondary text-info border border-info/10',
    'Unregistered': 'bg-primary-secondary text-primary border border-primary/10',
    'Unknown': 'bg-info-secondary text-info border border-info/10',
};

const StatBadge = ({ domainState, domainRisk, domainStateNote }) => {
    const key = domainState === 'Active' ? `Active-${domainRisk}` : (domainState || 'Unknown');
    const cls = DOMAIN_STATE_STYLES[key] || DOMAIN_STATE_STYLES['Unknown'];
    return (
        <span className={`inline-block px-2 py-[2px] rounded-[5px] text-[10px] font-semibold whitespace-nowrap ${cls}`}>
            {domainState === 'Unregistered' ? 'Available' : (domainState || 'Unknown')}
        </span>
    );
};

export default StatBadge
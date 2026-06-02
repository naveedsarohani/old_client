import DashboardCard from '../common/DashboardCard';

/**
 * AdminStatCard
 *
 * Compact top-row metric card for the Admin Overview page.
 * Wraps DashboardCard with an admin-specific large number display.
 *
 * Props
 * ─────
 * title       {string}   — metric name
 * value       {number|string} — primary metric value
 * subtitle    {string}   — secondary context line
 * icon        {ReactNode} — lucide icon
 * iconClass   {string}   — icon background/color class
 * trend       {string}   — optional trend string e.g. '+12 this week'
 * trendUp     {boolean}  — true = green, false = red
 * isLoading   {boolean}
 */
const AdminStatCard = ({ title, value, subtitle, icon, iconClass, trend, trendUp, isLoading }) => (
    <DashboardCard
        title={title}
        subtitle={subtitle}
        cardIcon={icon}
        cardIconClass={iconClass}
        isLoading={isLoading}
    >
        <div className="mt-3 flex flex-col gap-1">
            <span className="text-3xl font-bold text-guardian-navy leading-none">
                {value ?? '—'}
            </span>
            {trend && (
                <span className={`text-xs font-semibold ${trendUp ? 'text-success' : 'text-critical'}`}>
                    {trend}
                </span>
            )}
        </div>
    </DashboardCard>
);

export default AdminStatCard;

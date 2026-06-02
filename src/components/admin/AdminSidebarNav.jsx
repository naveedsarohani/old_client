import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard, Building2, Users, ShieldAlert, Bell, Ticket,
    TrendingUp, Settings, ChevronRight,
} from 'lucide-react';

const NAV = [
    { to: '/admin',             label: 'Overview',      Icon: LayoutDashboard, end: true },
    { to: '/admin/companies',   label: 'Companies',     Icon: Building2 },
    { to: '/admin/users',       label: 'Users',         Icon: Users },
    { to: '/admin/alerts',      label: 'Alerts',        Icon: Bell },
    { to: '/admin/tickets',     label: 'Tickets',       Icon: Ticket },
    { to: '/admin/issues',      label: 'Issues',        Icon: ShieldAlert },
    { to: '/admin/scan-trends', label: 'Scan Trends',   Icon: TrendingUp },
    { to: '/admin/settings',    label: 'Settings',      Icon: Settings },
];

/**
 * AdminSidebarNav
 *
 * The navigation list rendered inside the admin control-center sidebar.
 * Extracted as a separate component for reusability and single-responsibility.
 */
const AdminSidebarNav = () => (
    <nav className="flex flex-col gap-1 px-3">
        {/* eslint-disable-next-line no-unused-vars */}
        {NAV.map(({ to, label, Icon: NavIcon, end }) => (
            <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                    `flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group
                    ${isActive
                        ? 'bg-white/15 text-white shadow-sm'
                        : 'text-white/60 hover:bg-white/8 hover:text-white/90'
                    }`
                }
            >
                {({ isActive }) => (
                    <>
                        <span className="flex items-center gap-3">
                            <NavIcon size={17} className={isActive ? 'text-white' : 'text-white/50 group-hover:text-white/80'} />
                            {label}
                        </span>
                        {isActive && <ChevronRight size={14} className="text-white/50" />}
                    </>
                )}
            </NavLink>
        ))}
    </nav>
);

export default AdminSidebarNav;

import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ChevronDown, Target, Gavel } from 'lucide-react';
import { useSelector } from 'react-redux';
import ModulesDropdown from './ModulesDropdown';
import useAccessState from '../../hooks/useAccessState';

const BASE_NAV_ITEMS = [
    { path: '/dashboard',    label: 'Dashboard',    icon: '/images/dashboard.svg',   hasDropdown: false },
    // { path: '/issues',       label: 'Issues',        icon: '/images/Issues.svg',      hasDropdown: true  },
    { path: '/portfolio',    label: 'Portfolio',     icon: '/images/Portfolio.svg',   hasDropdown: true  },
    { path: '/reports',      label: 'Reports',       icon: '/images/Reports.svg',     hasDropdown: false, dynamic: true },
    { path: '/integrations', label: 'Integrations',  icon: '/images/integration.svg', hasDropdown: true  },
    { path: '/compliance',   label: 'Compliance',    icon: '/images/compliance.svg',  hasDropdown: false },
    { path: '/takedowns',    label: 'Takedowns',     icon: null, isTakedown: true,    hasDropdown: false },
    { path: null,            label: 'MITRE ATT&CK',  icon: null, isMitre: true,       hasDropdown: false },
    { path: '/alerts',       label: 'Alerts',        icon: '/images/alerts.svg',      hasDropdown: false },
];

const Navigations = ({ isMobile, onItemClick }) => {
    const { selectedDomainId: domainId } = useSelector((state) => state.company);
    const { canAccessFullPlatform } = useAccessState();

    // Hide the entire nav bar when the user has no company yet, OR has
    // a company but no domain has been scanned yet. The OnboardingGuard
    // restricts which routes are reachable in those states; hiding the
    // nav prevents users from seeing entry points they cannot use.
    if (!canAccessFullPlatform) return null;

    const anyDomainScanned = true; // implied by canAccessFullPlatform === true

    // MITRE link is domain-scoped; global selectedDomainId drives it.
    const mitrePath = domainId ? '/company/mitre-attack' : null;

    const reportsPath = '/reports';
    const NAV_ITEMS = BASE_NAV_ITEMS.map((item) =>
        item.dynamic ? { ...item, path: reportsPath } : item
    );

    const desktopNavClass = "hidden lg:block bg-white border-b border-gray-200 sticky top-0 z-50";
    const desktopLinkClass = ({ isActive }) => `
        flex items-center gap-2 text-[#40407B] text-sm h-14
        whitespace-nowrap transition-all duration-200 border-b-2
        ${isActive ? 'border-[#40407B] font-semibold' : 'border-transparent font-medium hover:text-opacity-70'}
    `;

    const mobileNavClass = "space-y-1";
    const mobileLinkClass = ({ isActive }) => `
        w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-sm
        ${isActive ? 'text-[#0A0B77] bg-[#F5F8FF]' : 'text-[#BCBABA] hover:bg-gray-50'}
    `;

    if (isMobile) {
        return (
            <nav className={mobileNavClass}>
                {NAV_ITEMS.map((item) => {
                    if (item.isMitre) {
                        if (!mitrePath) return null;
                        return (
                            <NavLink key="mitre" to={mitrePath} onClick={onItemClick} className={mobileLinkClass}
                                style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                                <Target className="w-5 h-5" />
                                <span>{item.label}</span>
                            </NavLink>
                        );
                    }
                    if (item.isTakedown) {
                        return (
                            <NavLink key="takedown" to={item.path} onClick={onItemClick} className={mobileLinkClass}
                                style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                                <Gavel className="w-5 h-5" />
                                <span>{item.label}</span>
                            </NavLink>
                        );
                    }
                    return (
                        <NavLink key={item.label} to={item.path} end={item.dynamic} onClick={onItemClick}
                            className={mobileLinkClass}
                            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                            <img src={item.icon} alt="" className="w-5 h-5" />
                            <span>{item.label}</span>
                        </NavLink>
                    );
                })}
            </nav>
        );
    }

    return (
        <nav className={desktopNavClass}>
            <div className="px-6 lg:px-8">
                <div className="flex items-center justify-between h-14">
                    <div className="flex items-center gap-5 lg:gap-6 overflow-hidden">
                        {NAV_ITEMS.map((item) => {
                            if (item.isMitre) {
                                const active = window.location.pathname.includes('/mitre-attack');
                                if (!mitrePath) {
                                    return (
                                        <span key="mitre"
                                            className="flex items-center gap-2 text-gray-300 text-sm h-14 whitespace-nowrap font-medium border-b-2 border-transparent cursor-not-allowed"
                                            title="Select a domain first"
                                            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                                            <Target className="w-4 h-4" />
                                            <span>{item.label}</span>
                                        </span>
                                    );
                                }
                                return (
                                    <NavLink key="mitre" to={mitrePath}
                                        className={`flex items-center gap-2 text-[#40407B] text-sm h-14 whitespace-nowrap transition-all duration-200 border-b-2 font-medium ${active ? 'border-[#40407B] font-semibold' : 'border-transparent hover:text-opacity-70'}`}
                                        style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                                        <Target className="w-4 h-4" />
                                        <span>{item.label}</span>
                                    </NavLink>
                                );
                            }
                            if (item.isTakedown) {
                                return (
                                    <NavLink key="takedown" to={item.path}
                                        className={desktopLinkClass}
                                        style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                                        <Gavel className="w-4 h-4" />
                                        <span>{item.label}</span>
                                    </NavLink>
                                );
                            }
                            return (
                                <NavLink key={item.label} to={item.path} end={item.dynamic}
                                    className={desktopLinkClass}
                                    style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                                    <img src={item.icon} alt="" className="w-4 h-4" />
                                    <span>{item.label}</span>
                                    {item.hasDropdown && <ChevronDown className="w-4 h-4 opacity-70" />}
                                </NavLink>
                            );
                        })}
                    </div>

                    <ModulesDropdown anyScanned={anyDomainScanned} domainId={domainId} />
                </div>
            </div>
        </nav>
    );
};

export default Navigations;

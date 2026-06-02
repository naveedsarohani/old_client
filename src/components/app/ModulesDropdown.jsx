import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronDown, ShieldCheck, Globe, LayoutGrid, Cpu, Server } from 'lucide-react';

const MODULES_NAVS = [
    { path: 'brand-protection', label: 'Brand Protection', icon: ShieldCheck },
    { path: 'domain-security', label: 'Domain Security', icon: Globe },
    { path: 'application-security', label: 'Application Security', icon: Cpu },
    { path: 'network-security', label: 'Network Security', icon: Server },
];

const ModulesDropdown = ({ anyScanned, domainId }) => {
    const [showModules, setShowModules] = useState(false);

    // Global domain selection drives whether module links are active.
    const hasDomain = !!domainId;

    if (!anyScanned) return null;

    return (
        <div
            className="relative h-14 flex items-center shrink-0 ml-4"
            onMouseEnter={() => setShowModules(true)}
            onMouseLeave={() => setShowModules(false)}
        >
            <button
                className="flex items-center gap-2 text-[#40407B] text-sm h-14 whitespace-nowrap font-medium border-b-2 border-transparent transition-all duration-200"
                style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
            >
                <LayoutGrid className="w-4 h-4" />
                <span>Modules</span>
                <ChevronDown className={`w-4 h-4 opacity-70 transition-transform duration-200 ${showModules ? 'rotate-180' : ''}`} />
            </button>

            {showModules && (
                <div className="absolute top-full right-0 w-56 bg-white rounded-xl shadow-xl border border-gray-100 z-50 py-2 mt-[-2px]">
                    {MODULES_NAVS.map((module) => {
                        const fullPath = `/company/${module.path}`;

                        return (
                            <NavLink
                                key={module.path}
                                to={hasDomain ? fullPath : '#'}
                                onClick={() => setShowModules(false)}
                                className={({ isActive }) => `
                                    w-full flex items-center gap-3 px-4 py-3 text-sm transition-all duration-200
                                    ${!hasDomain ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
                                    ${isActive
                                        ? 'bg-[#6060a617] text-primary font-semibold border-r-4 border-primary'
                                        : 'text-[#40407B] hover:bg-gray-50'}
                                `}
                                style={{
                                    fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
                                    pointerEvents: hasDomain ? 'auto' : 'none'
                                }}
                            >
                                <module.icon className="w-4 h-4 flex-shrink-0 text-primary" />
                                <span className="flex-grow">{module.label}</span>

                                {!hasDomain ? (
                                    <span className="text-[10px] text-gray-400 italic">Locked</span>
                                ) : (
                                    <div className="active-indicator"></div>
                                )}
                            </NavLink>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default ModulesDropdown;

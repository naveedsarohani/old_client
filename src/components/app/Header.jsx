import { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { ChevronDown, CheckCircle, Globe } from 'lucide-react';
import Notifications from './Notifications';
import UserCard from './UserCard';
import { setSelectedDomainId } from '../../features/companySlice';
import { selectHasActiveLicense } from '../../features/licenseSlice';

const font = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

const Header = ({ setMobileMenuOpen }) => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const { company, selectedDomainId } = useSelector((s) => s.company);
    const { domains } = useSelector((s) => s.domain);
    // Task 2b — gate the Assessment header entry on an active license.
    // Use the same selector route guards (OnboardingGuard) already read,
    // so the header and the gate stay in sync.
    const hasLicense = useSelector(selectHasActiveLicense);

    const scannedDomains = domains.filter((d) => d.scanned_at != null);
    const anyScanned     = scannedDomains.length > 0;

    // Current selected domain object (for display label)
    const activeDomain = scannedDomains.find((d) => d.id === selectedDomainId)
        ?? scannedDomains[0]
        ?? null;

    const [open, setOpen] = useState(false);
    const dropdownRef = useRef(null);

    // Close when clicking outside
    useEffect(() => {
        const handler = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const handleSelectDomain = (domain) => {
        dispatch(setSelectedDomainId(domain.id));
        setOpen(false);
        // Global domain selection — no domain ID in URL.
        navigate('/company/results-dashboard');
    };

    // If no company or no scanned domains — show Assessment button instead
    if (!company) {
        return (
            <HeaderShell setMobileMenuOpen={setMobileMenuOpen}>
                <button onClick={() => navigate('/add-company')}
                        className="hidden lg:flex bg-[#10B981] hover:bg-[#059669] text-white px-4 lg:px-6 py-2 lg:py-2.5 rounded-full font-medium text-sm transition-colors items-center gap-2"
                        style={font}>
                    Add New
                </button>
            </HeaderShell>
        );
    }

    if (!anyScanned) {
        // Task 2b — hide Assessment entirely when no active license. The
        // assessment runner hits gated module endpoints and would 402 anyway;
        // surfacing the button while it's blocked is misleading.
        if (!hasLicense) {
            return <HeaderShell setMobileMenuOpen={setMobileMenuOpen} />;
        }
        return (
            <HeaderShell setMobileMenuOpen={setMobileMenuOpen}>
                <button onClick={() => navigate('/company/assessment')}
                        className="hidden lg:flex border-2 border-primary text-primary px-4 lg:px-6 py-2 lg:py-2.5 rounded-full font-medium text-sm hover:bg-primary hover:text-white transition-colors items-center gap-2"
                        style={font}>
                    Assessment
                </button>
            </HeaderShell>
        );
    }

    return (
        <HeaderShell setMobileMenuOpen={setMobileMenuOpen}>
            {/* ── Domain switcher dropdown ── */}
            <div ref={dropdownRef} className="relative hidden lg:block">
                <button
                    onClick={() => setOpen((v) => !v)}
                    className="flex items-center gap-2 border-2 border-primary text-primary px-4 py-2 rounded-full font-medium text-sm hover:bg-primary hover:text-white transition-colors group"
                    style={font}
                >
                    <Globe className="w-4 h-4 flex-shrink-0" />
                    <span className="max-w-[140px] truncate">
                        {activeDomain
                            ? (activeDomain.domain || activeDomain.name || 'Your Domain')
                            : 'Your Domain(s)'}
                    </span>
                    <ChevronDown className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
                </button>

                {open && (
                    <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 z-[200] py-2 overflow-hidden">
                        <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-gray-400 font-semibold border-b border-gray-50 mb-1">
                            Switch Domain
                        </div>

                        {scannedDomains.map((d) => {
                            const label      = d.domain || d.name || d.id;
                            const isActive   = d.id === (selectedDomainId ?? activeDomain?.id);
                            return (
                                <button
                                    key={d.id}
                                    onClick={() => handleSelectDomain(d)}
                                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm text-left transition-colors ${
                                        isActive
                                            ? 'bg-[#6060a617] text-primary font-semibold'
                                            : 'text-gray-700 hover:bg-gray-50'
                                    }`}
                                    style={font}
                                >
                                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isActive ? 'bg-primary' : 'bg-gray-300'}`} />
                                    <span className="flex-1 truncate">{label}</span>
                                    {isActive && <CheckCircle className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                                </button>
                            );
                        })}

                        <div className="border-t border-gray-100 mt-1 pt-1">
                            <button
                                onClick={() => { setOpen(false); navigate('/company/domains'); }}
                                className="w-full flex items-center gap-3 px-3 py-2.5 text-xs text-gray-400 hover:bg-gray-50 hover:text-gray-600 transition-colors text-left"
                                style={font}
                            >
                                + Manage all domains
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </HeaderShell>
    );
};

// Shared shell so the header layout stays identical in all states
function HeaderShell({ setMobileMenuOpen, children }) {
    const navigate = useNavigate();
    return (
        <div className="bg-white border-b border-gray-200">
            <div className="px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16 sm:h-20">
                    <div className="flex items-center gap-4 sm:gap-6">
                        <img src="/images/Guardian-Gaze-Logo.svg" alt="GuardianGaze Logo"
                             className="h-8 sm:h-10 w-auto cursor-pointer"
                             onClick={() => navigate('/dashboard')} />
                        {/* <div className="hidden md:flex items-center">
                            <div className="relative">
                                <img src="/images/search.svg" alt="Search"
                                     className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
                                <input type="text" placeholder="Search..."
                                       className="pl-10 pr-4 py-2 w-48 lg:w-64 bg-transparent border-0 text-sm text-[#0A0B77] placeholder-[#BCBABA] focus:outline-none focus:border focus:border-gray-300 focus:rounded-lg transition-all"
                                       style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }} />
                            </div>
                        </div> */}
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3">
                        <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors">
                            <svg className="w-6 h-6 text-[#0A0B77]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>

                        {children}

                        <div className="hidden lg:block w-px h-8 bg-gray-300 mx-2" />
                        <Notifications />
                        <UserCard />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Header;

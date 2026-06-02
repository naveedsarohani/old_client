import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Navigations from '../components/app/Navigations';
import Header from '../components/app/Header';
import MobileSidebar from '../components/app/MobileSidebar';
import ImpersonationBanner from '../components/common/ImpersonationBanner';
import useImpersonationCheck from '../hooks/useImpersonationCheck';
import { Outlet } from 'react-router-dom';
import { getDomains, setSelectedDomainId } from '../features/domainSlice';
import { fetchCompanyLicense, fetchLicenseContext } from '../features/licenseSlice';

function MainLayout() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const dispatch = useDispatch();
    const user = useSelector((state) => state.auth.user);
    const hydrated = useSelector((state) => state.domain.hydrated);
    const selectedDomainId = useSelector((state) => state.domain.selectedDomainId);
    const domains = useSelector((state) => state.domain.domains);
    const licenseStatusLoaded     = useSelector((state) => state.license.statusLoaded);
    const licenseStatusCompanyId  = useSelector((state) => state.license.statusCompanyId);

    // Detect admin "view as" sessions and render a persistent banner so
    // the customer never confuses an admin's actions for their own.
    const impersonation = useImpersonationCheck();

    // Global domain hydration — fetch once when protected layout mounts.
    // Auto-selection of the first scanned domain is handled in domainSlice.getDomains.fulfilled.
    useEffect(() => {
        if (user?.company_id != null && !hydrated) {
            dispatch(getDomains());
        }
    }, [dispatch, user?.company_id, hydrated]);

    // License hydration (Pass B / Task 1 FE) — refetch whenever the
    // active company changes, so the OnboardingGuard can flip between
    // license-only and assessment-only modes without a manual refresh.
    useEffect(() => {
        if (user?.company_id && licenseStatusCompanyId !== user.company_id) {
            dispatch(fetchCompanyLicense(user.company_id));
        }
    }, [dispatch, user?.company_id, licenseStatusCompanyId, licenseStatusLoaded]);

    // Pass I / Workstream A — license-context (modules.included + enabled)
    // is THE source of truth for nav / dashboard / module-page visibility.
    // Fetch on company-id change + on window focus so admin-side enablement
    // changes propagate the next time the user's tab regains focus.
    useEffect(() => {
        if (!user?.company_id) return;
        dispatch(fetchLicenseContext());
        const onFocus = () => dispatch(fetchLicenseContext());
        window.addEventListener('focus', onFocus);
        return () => window.removeEventListener('focus', onFocus);
    }, [dispatch, user?.company_id]);

    // If domains are loaded but nothing is selected yet, select the first scanned domain
    useEffect(() => {
        if (hydrated && !selectedDomainId && domains.length > 0) {
            const first = domains.find((d) => d.scanned_at != null) ?? domains[0];
            if (first?.id) dispatch(setSelectedDomainId(first.id));
        }
    }, [dispatch, hydrated, selectedDomainId, domains]);

    return (
        <div className="min-h-screen">
            {/* Admin "view as" banner — visible only when an impersonation
                session is active on this token. Always rendered first so
                it sits above the rest of the chrome. */}
            <ImpersonationBanner {...impersonation} />

            {/* Top Navigation Bar */}
            <Header setMobileMenuOpen={setMobileMenuOpen} />

            {/* Secondary Navigation (Desktop) */}
            <Navigations />

            {/* Mobile Sidebar Component */}
            <MobileSidebar
                isOpen={mobileMenuOpen}
                onClose={() => setMobileMenuOpen(false)}
            />

            {/* Main Content */}
            {/* <div className="main-content min-h-screen max-w-3xl mx-auto"> */}
            <div className="main-content min-h-screen w-full">
                <Outlet />
            </div>
        </div>
    );
}

export default MainLayout;
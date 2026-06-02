import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAccessState from '../../hooks/useAccessState';
import LoadingState from '../common/LoadingState';

// Routes a user with NO company is allowed to reach.
// Everything else redirects to /dashboard.
const NO_COMPANY_ALLOWED = [
    '/dashboard',
    '/add-company',
];

// Routes a user in license-only mode (company exists but no active
// license) is allowed to reach. Everything else redirects to /license.
// (Added in Pass B / Task 1 frontend.)
const LICENSE_ONLY_ALLOWED = [
    '/license',
    '/license/apply',
    '/company-profile',
    '/profile',
];

// Routes a user in assessment-only mode is allowed to reach.
// Everything else redirects to /company/assessment.
//
// NOTE: /company/profile and /company/domains are intentionally
// included so a user who just created a company (and therefore has
// no domains yet) can add domains before running the assessment —
// otherwise Assessment.jsx would deadlock on its "No domains found"
// empty state with no escape hatch.
const ASSESSMENT_ONLY_ALLOWED = [
    '/company/assessment',
    '/company/profile',
    '/company/domains',
    '/company-profile',
    '/profile',
];

// Exact match or `/path/...` prefix match.
const isAllowed = (pathname, allowed) =>
    allowed.some((p) => pathname === p || pathname.startsWith(p + '/'));

/**
 * Renders inside ProtectedGuard → MainLayout and enforces the
 * onboarding state machine described in useAccessState.
 *
 * - Until access state is hydrated, shows a loading placeholder
 *   instead of either rendering forbidden content OR redirecting
 *   prematurely.
 * - Once hydrated, redirects when the current path is outside the
 *   allowlist for the current state.
 * - Falls through to <Outlet /> on full access.
 *
 * Admin routes use their own AdminLayout outside this guard, so admin
 * users keep their existing path-based access independent of company
 * onboarding state.
 */
const OnboardingGuard = () => {
    const { hasCompany, isLicenseOnlyMode, isAssessmentOnlyMode, accessHydrated } = useAccessState();
    const { pathname } = useLocation();

    if (!accessHydrated) {
        return <LoadingState />;
    }

    if (!hasCompany) {
        if (isAllowed(pathname, NO_COMPANY_ALLOWED)) return <Outlet />;
        return <Navigate to="/dashboard" replace />;
    }

    if (isLicenseOnlyMode) {
        if (isAllowed(pathname, LICENSE_ONLY_ALLOWED)) return <Outlet />;
        return <Navigate to="/license" replace />;
    }

    if (isAssessmentOnlyMode) {
        if (isAllowed(pathname, ASSESSMENT_ONLY_ALLOWED)) return <Outlet />;
        return <Navigate to="/company/assessment" replace />;
    }

    // canAccessFullPlatform — no restrictions.
    return <Outlet />;
};

export default OnboardingGuard;

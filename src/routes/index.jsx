import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";

import AuthGuard from "../components/routes/AuthGuard";
import ProtectedGuard from "../components/routes/ProtectedGuard";
import OnboardingGuard from "../components/routes/OnboardingGuard";
import AdminGuard from "../components/routes/AdminGuard";
import AssessmentCompleteGuard from "../components/routes/AssessmentCompleteGuard";
import ModuleEnabledGuard from "../components/routes/ModuleEnabledGuard";

import AuthLayout from "../layouts/AuthLayout";
import MainLayout from "../layouts/MainLayout";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import TwoFactorAuth from "../pages/auth/TwoFactorAuth";
import ForgotPassword from "../pages/auth/ForgotPassword";
import PasswordReset from "../pages/auth/PasswordReset";
import Impersonate from "../pages/auth/Impersonate";

import Dashboard from "../pages/protected/Dashboard";
import Reports from "../pages/protected/Reports";
import Compliance from "../pages/protected/Compliance";

import AddCompany from '../pages/protected/company/AddCompany';
import Assessment from '../pages/protected/company/Assessment';
import AssessmentResults from '../pages/protected/company/AssessmentResults';
import ResultsDashboard from '../pages/protected/company/ResultsDashboard';
import CompanyDomains from '../pages/protected/company/CompanyDomains';
import BrandProtection from "../pages/protected/company/BrandProtection";
import ApplicationSecurity from "../pages/protected/company/ApplicationSecurity";
import CompanyProfile from "../pages/protected/company/CompanyProfile";

import LicensePage from "../pages/protected/license/LicensePage";
import LicenseApplyPage from "../pages/protected/license/LicenseApplyPage";
import ProfilePage from "../pages/protected/profile/ProfilePage";

import DomainSecurity from "../pages/protected/company/DomainSecurity";
import SubdomainDetail from "../pages/protected/company/SubdomainDetail";
import NetworkSecurity from "../pages/protected/company/NetworkSecurity";
import CloudSecurity from "../pages/protected/company/CloudSecurity";
import MitreAttack from "../pages/protected/company/MitreAttack";

import Alerts from '../pages/Alerts';
import Integrations from '../pages/Integrations';
import Portfolio from '../pages/protected/Portfolio';
import Takedowns from '../pages/protected/Takedowns';
import TakedownDetail from '../pages/protected/TakedownDetail';

import AdminLayout from "../layouts/AdminLayout";
import AdminOverview from "../pages/protected/admin/AdminOverview";
import AdminCompanies from "../pages/protected/admin/AdminCompanies";
import AdminUsers from "../pages/protected/admin/AdminUsers";
import AdminIssues from "../pages/protected/admin/AdminIssues";
import AdminAlerts from "../pages/protected/admin/AdminAlerts";
import AdminTickets from "../pages/protected/admin/AdminTickets";
import AdminScanTrends from "../pages/protected/admin/AdminScanTrends";


/*
 * Onboarding flow is enforced by <OnboardingGuard /> which sits between
 * MainLayout and the route Outlet. MainLayout is responsible for
 * triggering domain hydration (getDomains) — keeping it OUTSIDE the
 * guard ensures the hook fires even while the guard is showing a
 * loading state. See hooks/useAccessState.js for the three-state model.
 *
 * The previous <ScanGuard /> is replaced by OnboardingGuard's
 * canAccessFullPlatform requirement, so all module / results / dashboard
 * routes are now siblings under the same guard.
 */
const router = createBrowserRouter([
    /** auth routes */
    {
        element: <AuthGuard />,
        children: [
            {
                element: <AuthLayout />,
                children: [
                    { path: "/login", element: <Login /> },
                    { path: "/register", element: <Register /> },
                    { path: "/2fa", element: <TwoFactorAuth /> },
                    { path: "/forgot-password", element: <ForgotPassword /> },
                    { path: "/reset-password", element: <PasswordReset /> },
                ]
            }
        ]
    },

    /** protected routes */
    {
        element: <ProtectedGuard />,
        children: [
            {
                element: <MainLayout />,
                children: [
                    {
                        element: <OnboardingGuard />,
                        children: [
                            { index: true, element: <Navigate to='/dashboard' replace /> },

                            { path: 'dashboard', element: <Dashboard /> },
                            { path: 'alerts', element: <Alerts /> },
                            { path: 'integrations', element: <Integrations /> },
                            { path: 'portfolio', element: <Portfolio /> },
                            { path: 'reports', element: <Reports /> },
                            { path: 'vendor-matrix', element: <Dashboard /> },
                            { path: 'compliance', element: <Compliance /> },
                            { path: 'takedowns', element: <Takedowns /> },
                            { path: 'takedowns/:caseId', element: <TakedownDetail /> },
                            { path: 'add-company', element: <AddCompany /> },
                            { path: 'company-profile', element: <CompanyProfile /> },

                            // License gating (Pass B / Task 1 frontend).
                            // OnboardingGuard routes any user without an
                            // active license to /license; from there they
                            // pick a plan on /license/apply.
                            { path: 'license', element: <LicensePage /> },
                            { path: 'license/apply', element: <LicenseApplyPage /> },

                            // Pass C / Task 7 — customer profile page.
                            { path: 'profile', element: <ProfilePage /> },
                            { path: 'company/assessment', element: <Assessment /> },
                            { path: 'company/domains', element: <CompanyDomains /> },

                            // Routes previously wrapped in ScanGuard — now gated
                            // by OnboardingGuard's canAccessFullPlatform requirement.
                            { path: 'company/assessment-results', element: <AssessmentResults /> },
                            // Pass C / Task 3 — dashboard guarded by the
                            // assessment-complete gate. If the slice is dirty
                            // (any module failed/running), redirect to assessment.
                            {
                                element: <AssessmentCompleteGuard />,
                                children: [
                                    { path: 'company/results-dashboard', element: <ResultsDashboard /> },
                                ],
                            },
                            // Pass I / Workstream A — direct nav to a module
                            // page redirects to /dashboard + toast when the
                            // module isn't in the customer's plan.
                            { path: 'company/brand-protection',     element: <ModuleEnabledGuard moduleName="brand_protection">{<BrandProtection />}</ModuleEnabledGuard> },
                            { path: 'company/domain-security',      element: <ModuleEnabledGuard moduleName="domain_security">{<DomainSecurity />}</ModuleEnabledGuard> },
                            { path: 'company/application-security', element: <ModuleEnabledGuard moduleName="application_security">{<ApplicationSecurity />}</ModuleEnabledGuard> },
                            { path: 'company/network-security',     element: <ModuleEnabledGuard moduleName="network_security">{<NetworkSecurity />}</ModuleEnabledGuard> },
                            { path: 'company/cloud-security',       element: <ModuleEnabledGuard moduleName="cloud_security">{<CloudSecurity />}</ModuleEnabledGuard> },
                            { path: 'company/mitre-attack', element: <MitreAttack /> },
                            { path: 'company/subdomain/:subdomain', element: <SubdomainDetail /> },
                        ]
                    }
                ]
            },

            /** admin routes — inside ProtectedGuard, NOT inside OnboardingGuard
             *  so admin access stays independent of company-onboarding state. */
            {
                element: <AdminGuard />,
                children: [
                    {
                        element: <AdminLayout />,
                        children: [
                            { path: 'admin', element: <AdminOverview /> },
                            { path: 'admin/companies', element: <AdminCompanies /> },
                            { path: 'admin/users', element: <AdminUsers /> },
                            { path: 'admin/issues', element: <AdminIssues /> },
                            { path: 'admin/alerts', element: <AdminAlerts /> },
                            { path: 'admin/tickets', element: <AdminTickets /> },
                            { path: 'admin/scan-trends', element: <AdminScanTrends /> },
                        ]
                    }
                ]
            },
        ],
    },

    /**
     * Impersonation landing — PUBLIC route (no guards). The admin portal
     * lands here with ?token=<jwt>&session=<imp_id>. The handler clears
     * any existing customer session, installs the impersonation JWT
     * under `access_token`, and forwards to /dashboard so ProtectedGuard
     * and MainLayout pick up the new identity. Banner appears once
     * useImpersonationCheck sees the `imp_session` claim.
     */
    { path: "/impersonate", element: <Impersonate /> },

    /** unknown routes */
    { path: "/unauthorized", element: <h1>401 | Access Denied</h1> },
    { path: "*", element: <h1>404 | Page Not Found</h1> }
]);

function AppRouter() {
    return <RouterProvider router={router} />;
}

export default AppRouter;

import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { selectEnabledModules, selectLicenseContextLoaded } from '../../features/licenseSlice';

/**
 * ModuleEnabledGuard — Pass I / Workstream A.
 *
 * Wrap any module page route with this guard:
 *   <Route element={<ModuleEnabledGuard moduleName="cloud_security" />}>
 *     <Route path="/company/cloud-security" element={<CloudSecurity />} />
 *   </Route>
 *
 * Behaviour:
 *   - While license-context hasn't loaded yet, render the page normally
 *     (avoids a flash of redirect on initial mount; license-context loads
 *     fast via MainLayout's useEffect and the OnboardingGuard handles
 *     the "no license" case separately).
 *   - Once loaded, if the module isn't in the customer's enabled set,
 *     navigate to /dashboard with a themed toast.
 *
 * This is the route-guard half of the visibility contract — sidebar &
 * dashboard cards already hide non-enabled modules, but a direct URL
 * (typed, bookmarked, shared) needs this safety net.
 */
export default function ModuleEnabledGuard({ moduleName, children }) {
    const enabled = useSelector(selectEnabledModules);
    const loaded  = useSelector(selectLicenseContextLoaded);
    const isAllowed = !loaded || (Array.isArray(enabled) && enabled.includes(moduleName));
    const { pathname } = useLocation();

    useEffect(() => {
        if (loaded && !isAllowed) {
            toast.error("This module isn't included in your current plan.");
        }
    }, [loaded, isAllowed, pathname]);

    if (loaded && !isAllowed) {
        return <Navigate to="/dashboard" replace />;
    }

    // Two usage modes — element-wrap or `children` prop.
    return children ?? <Outlet />;
}

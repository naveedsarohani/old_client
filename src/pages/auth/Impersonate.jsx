import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ShieldAlert, Loader2 } from 'lucide-react';
import { setStorageItem, removeStorageItem } from '../../utils/storage';
import { logout } from '../../features/authSlice';

/**
 * /impersonate?token=...&session=...
 *
 * Landing page for admin "sign in as customer" sessions. When an admin
 * starts an impersonation in the portal, AdminImpersonationController
 * mints a JWT for the target user and returns a URL of the form
 *
 *   {CUSTOMER_APP_URL}/impersonate?token=<jwt>&session=<imp_session_id>
 *
 * This page consumes that URL: it clears any existing customer session,
 * installs the impersonation token under the standard `access_token`
 * key (so axiosInstance picks it up automatically), and redirects to
 * the dashboard. ImpersonationBanner (mounted in MainLayout) will then
 * detect the `imp_session` claim on the JWT and render the persistent
 * "Admin viewing as you" banner across the customer UI.
 *
 * The route deliberately sits OUTSIDE AuthGuard and ProtectedGuard —
 * an incoming admin has no customer session yet, and AuthGuard would
 * have nothing to redirect from. We run as a public handler that
 * normalises the state and then defers to ProtectedGuard.
 */
export default function Impersonate() {
    const [searchParams] = useSearchParams();
    const navigate       = useNavigate();
    const dispatch       = useDispatch();
    const [error, setError] = useState(null);

    useEffect(() => {
        const token   = searchParams.get('token');
        const session = searchParams.get('session');

        if (!token) {
            setError('Missing impersonation token. The link the admin shared is incomplete.');
            return;
        }

        // 1. Discard any pre-existing customer session so the impersonated
        //    identity doesn't merge with whoever was previously signed in.
        //    forceLogout in the auth slice clears Redux state; we also
        //    explicitly purge localStorage keys the customer app reads.
        try { dispatch(logout()); } catch { /* slice may not be ready */ }
        removeStorageItem('user', 'access_token', 'company');

        // 2. Install the impersonation token under the standard key
        //    axiosInstance reads ('access_token'). Storing as a JSON
        //    string is required because getStorageItem JSON.parse's
        //    its values.
        setStorageItem('access_token', token);

        // 3. Redirect into the protected app. ProtectedGuard sees the
        //    token, lets the request through, MainLayout mounts,
        //    useImpersonationCheck reads the `imp_session` JWT claim
        //    and renders the banner.
        //
        //    Small delay so the dispatch + storage writes settle before
        //    React Router transitions — otherwise the next render may
        //    still see the old user object briefly.
        const t = setTimeout(() => navigate('/dashboard', { replace: true }), 50);
        return () => clearTimeout(t);
    }, [searchParams, navigate, dispatch]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
            <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-6 text-center shadow-sm">
                {error ? (
                    <>
                        <div className="inline-flex p-3 bg-red-50 rounded-full mb-3">
                            <ShieldAlert size={24} className="text-red-600" />
                        </div>
                        <h1 className="text-lg font-semibold text-slate-900">Impersonation link invalid</h1>
                        <p className="mt-2 text-sm text-slate-600">{error}</p>
                        <button
                            type="button"
                            onClick={() => navigate('/login', { replace: true })}
                            className="mt-4 px-3 py-1.5 text-sm bg-guardian-navy text-white rounded-md hover:bg-guardian-navy-800"
                        >
                            Go to login
                        </button>
                    </>
                ) : (
                    <>
                        <div className="inline-flex p-3 bg-amber-50 rounded-full mb-3">
                            <Loader2 size={24} className="text-amber-600 animate-spin" />
                        </div>
                        <h1 className="text-lg font-semibold text-slate-900">Starting impersonation session…</h1>
                        <p className="mt-2 text-xs text-slate-500">
                            Your actions in this session will be audit-logged under the admin's identity.
                            A persistent banner will appear at the top of every page until the session ends.
                        </p>
                    </>
                )}
            </div>
        </div>
    );
}

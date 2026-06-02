import { useEffect, useState, useCallback } from 'react';
import apiRequest from '../utils/axiosInstance';
import { getStorageItem } from '../utils/storage';

/**
 * Inspects the current customer JWT for impersonation claims and polls
 * the backend every 30s to detect admin-initiated session end (so the
 * banner disappears even if the admin ends the session from the portal).
 *
 * The backend's AdminImpersonationController::start endpoint issues a
 * JWT with these custom claims:
 *
 *   impersonator_id    — the admin user UUID
 *   impersonator_email — display in the banner
 *   exp                — short TTL (15 min default)
 *
 * Returns the props ImpersonationBanner expects.
 */
export default function useImpersonationCheck() {
    const [state, setState] = useState({
        active:      false,
        adminEmail:  null,
        targetEmail: null,
        expiresAt:   null,
    });

    const readToken = useCallback(() => {
        // Customer client stores the JWT under `access_token` (see
        // utils/axiosInstance.js + utils/storage.js).
        const token = getStorageItem('access_token');
        if (!token) return null;
        try {
            const [, payload] = token.split('.');
            return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
        } catch {
            return null;
        }
    }, []);

    const checkOnce = useCallback(async () => {
        const claims = readToken();
        if (!claims || !claims.impersonator_id) {
            setState({ active: false, adminEmail: null, targetEmail: null, expiresAt: null });
            return;
        }

        // Token says impersonation is active. Verify the server-side session
        // is still open — admins can end the session from the portal, in
        // which case the JTI is invalidated but the JWT itself is still
        // physically valid until exp.
        try {
            const res = await apiRequest.get('/impersonation/me', {
                suppressLogout: true,      // 401 here shouldn't bounce the user
                showErrorToast: false,     // silent failure
            });
            if (res.data?.data?.ended_at) {
                setState({ active: false, adminEmail: null, targetEmail: null, expiresAt: null });
                return;
            }
        } catch (e) {
            if (e?.response?.status === 401 || e?.response?.status === 404) {
                setState({ active: false, adminEmail: null, targetEmail: null, expiresAt: null });
                return;
            }
        }

        setState({
            active:      true,
            adminEmail:  claims.impersonator_email ?? '(admin)',
            targetEmail: claims.email ?? claims.sub ?? '(you)',
            expiresAt:   claims.exp ? new Date(claims.exp * 1000).toISOString() : null,
        });
    }, [readToken]);

    useEffect(() => {
        checkOnce();
        const t = setInterval(checkOnce, 30000);
        return () => clearInterval(t);
    }, [checkOnce]);

    const endSession = useCallback(async () => {
        await apiRequest.post('/impersonation/end', {}, { showSuccessToast: false });
    }, []);

    return { ...state, onEndSession: endSession };
}

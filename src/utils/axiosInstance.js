import axios from "axios";
import { getCookie } from "./helpers";
import { getStorageItem, removeStorageItem } from "./storage";
import { API_BASE_URL } from "../configs/environments";
import toast from "react-hot-toast";

const apiRequest = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true,
    showToast: true,
    showSuccessToast: true,
    showErrorToast: true
});

apiRequest.interceptors.request.use(
    (config) => {
        let csrfToken = getCookie('csrfToken');
        if (csrfToken) config.headers['X-CSRF-Token'] = csrfToken.replace(/^"|"$/g, '');

        const token = getStorageItem('access_token');
        if (token) config.headers['Authorization'] = `Bearer ${token}`;

        return config;
    },
    (error) => Promise.reject(error)
);

let isLoggingOut = false;

const logoutUser = () => {
    if (isLoggingOut) return;
    isLoggingOut = true;
    removeStorageItem('user', 'access_token', 'company');
    window.location.href = '/login';
};

apiRequest.interceptors.response.use(
    (response) => {
        const { config } = response;
        const isGetRequest = config.method === 'get';

        if (config.showToast && config.showSuccessToast && !isGetRequest) {
            toast.success(response.data?.message || 'Action completed successfully');
        }

        return response;
    },
    async (error) => {
        const originalRequest = error.config;
        const status = error.response?.status;
        const isAuthPage = ['/login', '/2fa'].includes(window.location.pathname);

        // Allow individual requests to opt-out of the auto-logout (e.g. alerts,
        // integrations — modules whose backend endpoints may not be deployed yet).
        if (status === 401 && !isAuthPage && !originalRequest?.suppressLogout) {
            logoutUser();
            return Promise.reject(error);
        }

        // Pass E/H — centralized 402 handler. The backend emits 402 for two
        // distinct conditions on every module/scan/finding endpoint:
        //
        //   reason: "license_inactive" → no live license. Redirect to
        //     /license so the customer can apply or renew.
        //   reason: "module_disabled"  → license is active but this specific
        //     module isn't included on the plan. Do NOT redirect; let the
        //     calling module page render its own "Not included in your plan"
        //     empty state from the 402 response.
        //
        // Skip-redirect cases:
        //   - already on /license or /license/apply (no redirect loop)
        //   - caller opted out via `suppressLicenseRedirect`
        //   - reason === 'module_disabled' (per-module empty state owns it)
        const onLicensePage = ['/license', '/license/apply'].some(
            (p) => window.location.pathname === p || window.location.pathname.startsWith(p + '/')
        );
        const reason = error.response?.data?.reason;
        if (status === 402 && !onLicensePage && !originalRequest?.suppressLicenseRedirect && reason !== 'module_disabled') {
            try {
                const msg = error.response?.data?.message
                    || 'Your license is not active. Please apply for a license.';
                toast.removeAll();
                toast.error(msg);
            } catch { /* ignore toast failures */ }
            // Use replace so the back button doesn't bounce them to the
            // 402-producing page in a loop.
            window.location.replace('/license');
            return Promise.reject(error);
        }

        if (originalRequest?.showToast && originalRequest?.showErrorToast && status !== 401 && status !== 402) {
            toast.removeAll();
            toast.error(error.response?.data?.message || error.response?.message || 'Something went wrong.');
        }

        return Promise.reject(error);
    }
);

export default apiRequest;
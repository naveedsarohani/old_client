import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useEffect } from "react";

const ScanGuard = () => {
    const { domains, domainsLoading } = useSelector((state) => state.domain);

    // Guard is based on backend-authoritative scanned_at field
    const anyScanned = domains.some(d => d.scanned_at != null);

    useEffect(() => {
        if (!domainsLoading && !anyScanned && domains.length > 0) {
            toast.error("Please scan your domain first.");
        }
    }, [domainsLoading, anyScanned, domains.length]);

    // Only redirect when we are certain no domains are scanned.
    // While loading we ALWAYS render Outlet so child components don't unmount/remount
    // (which would reset useRef guards and trigger infinite API loops).
    if (!domainsLoading && !anyScanned && domains.length > 0) {
        return <Navigate to="/company/assessment" replace />;
    }

    return <Outlet />;
};

export default ScanGuard;
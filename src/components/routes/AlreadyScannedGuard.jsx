import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

const AlreadyScannedGuard = () => {
    const { company } = useSelector((state) => state.company);

    const isScanned = company?.is_scanned;

    if (isScanned) {
        return <Navigate to="/company/results-dashboard" replace />;
    }

    return <Outlet />;
};

export default AlreadyScannedGuard;
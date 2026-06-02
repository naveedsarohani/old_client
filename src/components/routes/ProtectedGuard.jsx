import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

const ProtectedGuard = ({ allowed }) => {
    const { token, type } = useSelector((state) => state.auth);

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (allowed && !allowed.includes(type)) {
        return <Navigate to="/unauthorized" replace />;
    }

    return <Outlet />;
};

export default ProtectedGuard;

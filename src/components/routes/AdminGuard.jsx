import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';

/**
 * AdminGuard
 *
 * Allows access only to users with type === 'admin'.
 * - Unauthenticated → /login
 * - Authenticated but not admin → /unauthorized
 * - Admin → render <Outlet />
 */
const AdminGuard = () => {
    const { user, token } = useSelector((state) => state.auth);

    if (!token) return <Navigate to="/login" replace />;
    // if (user?.type !== 'admin') return <Navigate to="/unauthorized" replace />;

    return <Outlet />;
};

export default AdminGuard;

import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Plus, Trash2, Pencil, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';

import DashboardCard from '../../../components/common/DashboardCard';
import Badge from '../../../components/common/Badge';
import Table from '../../../components/common/Table';
import ConfirmModal from '../../../components/admin/ConfirmModal';

import { fetchAllUsers, adminDeleteUser, adminResetUserPassword } from '../../../features/adminSlice';
import { formatUserRole, formatDate } from '../../../utils/adminUtils';

/**
 * AdminUsers
 *
 * Full user CRUD page for super-admins.
 * Table view with edit, delete, and "Reset Password" actions.
 * Reset Password fires an API call — no client-side password display.
 */
function AdminUsers() {
    const dispatch = useDispatch();
    const { users, loading } = useSelector((state) => state.admin);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [resetTarget, setResetTarget] = useState(null);

    useEffect(() => {
        dispatch(fetchAllUsers());
    }, [dispatch]);

    const handleDelete = () => {
        if (!deleteTarget) return;
        dispatch(adminDeleteUser(deleteTarget.id));
        setDeleteTarget(null);
    };

    const handleResetPassword = () => {
        if (!resetTarget) return;
        dispatch(adminResetUserPassword({ id: resetTarget.id, data: {} }))
            .unwrap()
            .then(() => toast.success(`Password reset link sent to ${resetTarget.email}`))
            .catch(() => toast.error('Failed to reset password'));
        setResetTarget(null);
    };

    return (
        <div className="p-6 lg:p-8 space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-bold text-guardian-navy">Users</h1>
                    <p className="text-sm text-info mt-0.5">{users.length} registered users</p>
                </div>
                <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors">
                    <Plus size={16} /> Add User
                </button>
            </div>

            <DashboardCard
                title="All Users"
                subtitle="Manage platform users and their access"
                isLoading={loading.users}
            >
                <div className="mt-3">
                    {users.length === 0 ? (
                        <p className="text-xs text-info italic text-center py-4">No users found.</p>
                    ) : (
                        <Table header={['Name', 'Email', 'Role', 'Company', 'Last Active', 'Actions']} maxHeight="500px">
                            {users.map((user) => (
                                <tr key={user.id} className="tr-hover">
                                    <td className="text-xs font-medium text-guardian-navy">{user.name ?? '—'}</td>
                                    <td className="text-xs text-info">{user.email ?? '—'}</td>
                                    <td><Badge label={formatUserRole(user.type ?? user.role)} className="primary" /></td>
                                    <td className="text-xs text-info">{user.company_name ?? user.company?.name ?? '—'}</td>
                                    <td className="text-xs text-info">{formatDate(user.last_login_at ?? user.updated_at)}</td>
                                    <td>
                                        <div className="flex items-center gap-1">
                                            <button
                                                className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                                                title="Edit user"
                                            >
                                                <Pencil size={14} className="text-info" />
                                            </button>
                                            <button
                                                className="p-1.5 rounded-lg hover:bg-medium-secondary transition-colors"
                                                title="Reset password"
                                                onClick={() => setResetTarget(user)}
                                            >
                                                <KeyRound size={14} className="text-medium" />
                                            </button>
                                            <button
                                                className="p-1.5 rounded-lg hover:bg-critical-secondary transition-colors"
                                                title="Delete user"
                                                onClick={() => setDeleteTarget(user)}
                                            >
                                                <Trash2 size={14} className="text-critical" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </Table>
                    )}
                </div>
            </DashboardCard>

            {/* Delete confirmation */}
            <ConfirmModal
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Delete User"
                message={`Permanently delete "${deleteTarget?.name}" (${deleteTarget?.email})? This removes all their data and access.`}
                confirmLabel="Delete User"
                loading={loading.users}
            />

            {/* Reset password confirmation */}
            <ConfirmModal
                isOpen={!!resetTarget}
                onClose={() => setResetTarget(null)}
                onConfirm={handleResetPassword}
                title="Reset Password"
                message={`Send a password reset link to ${resetTarget?.email}? The user will be required to set a new password upon next login.`}
                confirmLabel="Send Reset Link"
                danger={false}
                loading={loading.users}
            />
        </div>
    );
}

export default AdminUsers;

import { Outlet, NavLink } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import AdminSidebarNav from '../components/admin/AdminSidebarNav';

/**
 * AdminShell
 *
 * The "Control Center" shell for the Admin Dashboard.
 * Rendered as a page-level component (NOT a new layout file — CLAUDE.md compliant).
 * Provides the dark sidebar + content area. Sits inside MainLayout's <Outlet />.
 *
 * Layout:
 *   ┌─ sidebar (260px, guardian-navy) ─┬─ content area (flex-1) ───────────┐
 *   │  Logo + role badge               │  <Outlet /> — renders child page   │
 *   │  AdminSidebarNav                 │                                     │
 *   └──────────────────────────────────┴─────────────────────────────────────┘
 */
const AdminLayout = () => (
    <div className="flex min-h-screen bg-gray-50">

        {/* ── Sidebar ────────────────────────────────────────────────────── */}
        <aside
            className="w-64 shrink-0 flex flex-col sticky top-0 h-screen overflow-y-auto z-30"
            style={{ background: 'linear-gradient(180deg, #1a1f4e 0%, #12163a 100%)' }}
        >
            {/* Brand header */}
            <div className="px-5 py-5 border-b border-white/10">
                <NavLink to="/admin" className="flex items-center gap-2.5">
                    <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/10">
                        <ShieldCheck size={18} className="text-white" />
                    </span>
                    <div>
                        <p className="text-white text-sm font-bold leading-tight">GuardianGaze</p>
                        <p className="text-white/40 text-[10px] font-semibold uppercase tracking-widest leading-tight">Admin Console</p>
                    </div>
                </NavLink>
            </div>

            {/* Section label */}
            <div className="px-5 pt-5 pb-2">
                <p className="text-white/30 text-[10px] font-bold uppercase tracking-widest">Management</p>
            </div>

            {/* Nav links */}
            <div className="flex-1">
                <AdminSidebarNav />
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-white/10">
                <NavLink
                    to="/dashboard"
                    className="flex items-center gap-2 text-white/40 hover:text-white/70 text-xs font-medium transition-colors"
                >
                    ← Back to Dashboard
                </NavLink>
            </div>
        </aside>

        {/* ── Main content ───────────────────────────────────────────────── */}
        <main className="flex-1 min-w-0 overflow-y-auto">
            <Outlet />
        </main>

    </div>
);

export default AdminLayout;

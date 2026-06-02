import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Plus, Trash2, Pencil, ChevronDown, ChevronUp } from 'lucide-react';

import DashboardCard from '../../../components/common/DashboardCard';
import Badge from '../../../components/common/Badge';
import Table from '../../../components/common/Table';
import ConfirmModal from '../../../components/admin/ConfirmModal';

import { fetchAllCompanies, adminDeleteCompany } from '../../../features/adminSlice';
import { computeCompanyRiskLevel, formatDate } from '../../../utils/adminUtils';

/**
 * AdminCompanies
 *
 * Global company manager — view, audit, and delete companies.
 * Each row expands to show its domain list (audit view).
 */
function AdminCompanies() {
    const dispatch = useDispatch();
    const { companies, loading } = useSelector((state) => state.admin);

    const [expandedId, setExpandedId]   = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    useEffect(() => {
        dispatch(fetchAllCompanies());
    }, [dispatch]);

    const handleDelete = () => {
        if (!deleteTarget) return;
        dispatch(adminDeleteCompany(deleteTarget.id));
        setDeleteTarget(null);
    };

    return (
        <div className="p-6 lg:p-8 space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-bold text-guardian-navy">Companies</h1>
                    <p className="text-sm text-info mt-0.5">{companies.length} registered companies</p>
                </div>
                <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors">
                    <Plus size={16} /> Add Company
                </button>
            </div>

            <DashboardCard
                title="All Companies"
                subtitle="Click a row to audit its domains"
                isLoading={loading.companies}
            >
                <div className="mt-3">
                    {companies.length === 0 ? (
                        <p className="text-xs text-info italic text-center py-4">No companies found.</p>
                    ) : (
                        <Table header={['Company', 'Domain', 'Domains', 'Risk', 'Last Scan', 'Actions']} maxHeight="500px">
                            {companies.map((company) => {
                                const riskLevel = computeCompanyRiskLevel(company);
                                const domains   = company.domains ?? [];
                                const isOpen    = expandedId === company.id;
                                return (
                                    <>
                                        <tr
                                            key={company.id}
                                            className="tr-hover cursor-pointer"
                                            onClick={() => setExpandedId(isOpen ? null : company.id)}
                                        >
                                            <td className="text-xs font-medium text-guardian-navy">{company.name ?? company.company_name ?? '—'}</td>
                                            <td className="text-xs text-info">{company.domain ?? '—'}</td>
                                            <td className="text-xs">{domains.length}</td>
                                            <td><Badge label={riskLevel} /></td>
                                            <td className="text-xs text-info">{formatDate(company.last_scan_at ?? company.updated_at)}</td>
                                            <td>
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                                                        title="Edit"
                                                        onClick={(e) => { e.stopPropagation(); }}
                                                    >
                                                        <Pencil size={14} className="text-info" />
                                                    </button>
                                                    <button
                                                        className="p-1.5 rounded-lg hover:bg-critical-secondary transition-colors"
                                                        title="Delete"
                                                        onClick={(e) => { e.stopPropagation(); setDeleteTarget(company); }}
                                                    >
                                                        <Trash2 size={14} className="text-critical" />
                                                    </button>
                                                    {isOpen ? <ChevronUp size={14} className="text-info" /> : <ChevronDown size={14} className="text-info" />}
                                                </div>
                                            </td>
                                        </tr>
                                        {/* Audit expand row */}
                                        {isOpen && (
                                            <tr key={`${company.id}-audit`}>
                                                <td colSpan={6}>
                                                    <div className="px-4 py-3 bg-info-secondary/50 rounded-lg mx-2 my-1">
                                                        <p className="text-[10px] font-bold text-info uppercase tracking-wider mb-2">Domains ({domains.length})</p>
                                                        {domains.length === 0 ? (
                                                            <p className="text-xs text-info italic">No domains registered.</p>
                                                        ) : (
                                                            <div className="space-y-1">
                                                                {domains.map((d, idx) => (
                                                                    <div key={idx} className="flex items-center justify-between px-2.5 py-1.5 bg-white rounded-lg border border-gray-100">
                                                                        <span className="text-xs font-mono text-guardian-navy">{d.domain ?? d.name ?? d}</span>
                                                                        <Badge label={d.scanned_at != null ? 'Scanned' : 'Pending'} className={d.scanned_at != null ? 'success' : 'info'} />
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </>
                                );
                            })}
                        </Table>
                    )}
                </div>
            </DashboardCard>

            <ConfirmModal
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Delete Company"
                message={`Are you sure you want to permanently delete "${deleteTarget?.name ?? deleteTarget?.company_name}"? All associated domains, scans, and findings will be removed. This action cannot be undone.`}
                confirmLabel="Delete Company"
                loading={loading.companies}
            />
        </div>
    );
}

export default AdminCompanies;

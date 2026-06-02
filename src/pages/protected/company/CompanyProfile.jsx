import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Pencil, Trash2, Plus, Globe, Lock, Save, X, Loader2 } from 'lucide-react';
import MainContent from '../../../components/app/MainContent.jsx';
import ToolTip from '../../../components/common/ToolTip.jsx';
import InputError from '../../../components/common/InputError.jsx';
import CountrySelect from '../../../components/common/CountrySelect.jsx';
import { updateCompany } from '../../../features/companySlice.js';
import { createDomain, updateDomain, deleteDomain } from '../../../features/domainSlice.js';
import { countryByCode, codeToFlagEmoji } from '../../../utils/countries.js';
import toast from 'react-hot-toast';

const FONT = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

// Pass C / Task 6 — LogoUploader removed per brief.

// ── Company Details Section ──────────────────────────────────────────────────

function CompanyDetailsSection({ company, anyScanned, loading }) {
    const dispatch = useDispatch();
    const [editing, setEditing] = useState(false);
    const [form, setForm] = useState({});
    const { errors } = useSelector((state) => state.company);

    useEffect(() => {
        if (company) {
            setForm({
                name: company.name || '',
                industry: company.industry || '',
                size: company.size || '',
                email: company.email || '',
                description: company.description || '',
                country: company.country || '',
            });
        }
    }, [company]);

    const handleSave = async () => {
        const res = await dispatch(updateCompany({ id: company.id, data: form }));
        if (updateCompany.fulfilled.match(res)) setEditing(false);
    };

    const handleCancel = () => {
        setForm({
            name: company?.name || '',
            industry: company?.industry || '',
            size: company?.size || '',
            email: company?.email || '',
            description: company?.description || '',
            country: company?.country || '',
        });
        setEditing(false);
    };

    const FIELDS = [
        { label: 'Organization Name', key: 'name' },
        { label: 'Industry', key: 'industry' },
        { label: 'Company Size', key: 'size' },
        { label: 'Email', key: 'email', type: 'email' },
    ];

    return (
        <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8 mb-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-guardian-navy" style={FONT}>Company Details</h3>
                {!anyScanned && !editing && (
                    <button
                        onClick={() => setEditing(true)}
                        className="flex items-center gap-2 px-4 py-2 text-sm text-primary border border-primary rounded-full hover:bg-primary/5 transition-colors"
                        style={FONT}
                    >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                    </button>
                )}
                {anyScanned && (
                    <span className="flex items-center gap-1.5 text-xs text-gray-400" style={FONT}>
                        <Lock className="w-3.5 h-3.5" />
                        Locked after assessment
                    </span>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {FIELDS.map(({ label, key, type = 'text' }) => (
                    <div key={key}>
                        <label className="block text-xs font-medium text-gray-500 mb-1.5" style={FONT}>{label}</label>
                        {editing ? (
                            <>
                                <input
                                    type={type}
                                    value={form[key] || ''}
                                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                                    style={FONT}
                                />
                                <InputError error={errors?.[key]} />
                            </>
                        ) : (
                            <p className="text-sm text-guardian-navy font-medium" style={FONT}>
                                {company?.[key] || <span className="text-gray-400 font-normal">—</span>}
                            </p>
                        )}
                    </div>
                ))}

                {/* Country (Pass C / Task 6) */}
                <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5" style={FONT}>Country</label>
                    {editing ? (
                        <>
                            <CountrySelect
                                value={form.country || ''}
                                onChange={(code) => setForm({ ...form, country: code })}
                                error={!!errors?.country}
                                placeholder="Select country"
                            />
                            <InputError error={errors?.country} />
                        </>
                    ) : (
                        <p className="text-sm text-guardian-navy font-medium flex items-center gap-2" style={FONT}>
                            {company?.country
                                ? (
                                    <>
                                        <span aria-hidden className="text-lg leading-none">{codeToFlagEmoji(company.country)}</span>
                                        <span>{countryByCode(company.country)?.name || company.country}</span>
                                        <span className="text-gray-400 text-xs font-normal">({company.country})</span>
                                    </>
                                )
                                : <span className="text-gray-400 font-normal">—</span>}
                        </p>
                    )}
                </div>

                <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1.5" style={FONT}>Description</label>
                    {editing ? (
                        <>
                            <textarea
                                rows={3}
                                value={form.description || ''}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                                style={FONT}
                            />
                            <InputError error={errors?.description} />
                        </>
                    ) : (
                        <p className="text-sm text-guardian-navy font-medium" style={FONT}>
                            {company?.description || <span className="text-gray-400 font-normal">—</span>}
                        </p>
                    )}
                </div>
            </div>

            {editing && (
                <div className="flex items-center gap-3 mt-6 pt-5 border-t border-gray-100">
                    <button
                        onClick={handleSave}
                        disabled={loading}
                        className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-full font-medium text-sm hover:opacity-90 disabled:opacity-50 transition-colors"
                        style={FONT}
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save Changes
                    </button>
                    <button
                        onClick={handleCancel}
                        className="flex items-center gap-2 px-6 py-2.5 border border-gray-300 text-gray-600 rounded-full font-medium text-sm hover:bg-gray-50 transition-colors"
                        style={FONT}
                    >
                        <X className="w-4 h-4" />
                        Cancel
                    </button>
                </div>
            )}
        </div>
    );
}

// ── Domain Row ───────────────────────────────────────────────────────────────

function DomainRow({ domain, loading, onUpdate, onDelete }) {
    const [editing, setEditing] = useState(false);
    const [nameVal, setNameVal] = useState(domain.domain);

    const isPrimary = !!domain.is_primary;
    const editLocked = domain.scanned_at != null;   // domain-level lock based on scanned_at
    const lockBtnId = `domain-lock-${domain.id}`;

    const handleSave = () => {
        onUpdate(domain.id, { domain: nameVal });
        setEditing(false);
    };

    return (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-gray-100 hover:border-gray-200 bg-gray-50 hover:bg-white transition-all">
            <Globe className="w-4 h-4 text-primary flex-shrink-0" />

            {editing ? (
                <input
                    autoFocus
                    value={nameVal}
                    onChange={(e) => setNameVal(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setEditing(false); }}
                    className="flex-1 px-3 py-1 border border-primary rounded-lg text-sm focus:outline-none"
                    style={FONT}
                />
            ) : (
                <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-guardian-navy truncate block" style={FONT}>
                        {domain.domain}
                    </span>
                </div>
            )}

            {isPrimary && (
                <span className="text-[10px] px-2 py-0.5 bg-primary/10 text-primary rounded-full flex-shrink-0" style={FONT}>
                    Primary
                </span>
            )}

            <div className="flex items-center gap-1.5 flex-shrink-0">
                {editing ? (
                    <>
                        <button onClick={handleSave} disabled={loading} className="p-1.5 text-success hover:bg-success-secondary rounded-lg transition-colors">
                            <Save className="w-4 h-4" />
                        </button>
                        <button onClick={() => setEditing(false)} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors">
                            <X className="w-4 h-4" />
                        </button>
                    </>
                ) : (
                    <>
                        {editLocked ? (
                            <>
                                <span id={lockBtnId} className="p-1.5 text-gray-300 cursor-default">
                                    <Lock className="w-4 h-4" />
                                </span>
                                <ToolTip targetId={lockBtnId}>
                                    <p className="text-xs text-gray-600" style={FONT}>
                                        {isPrimary
                                            ? 'Primary domain cannot be edited after assessment'
                                            : 'Editing is locked after assessment is complete'}
                                    </p>
                                </ToolTip>
                            </>
                        ) : (
                            <button onClick={() => setEditing(true)} className="p-1.5 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors">
                                <Pencil className="w-4 h-4" />
                            </button>
                        )}
                        {!isPrimary && (
                            <button
                                onClick={() => onDelete(domain.id)}
                                disabled={loading}
                                className="p-1.5 text-gray-400 hover:text-critical hover:bg-critical/5 rounded-lg transition-colors disabled:opacity-50"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

// ── Domain Management Section ────────────────────────────────────────────────

function DomainManagementSection({ company }) {
    const dispatch = useDispatch();
    const { domains, domainsLoading } = useSelector((state) => state.domain);

    const [showAddForm, setShowAddForm] = useState(false);
    const [newDomainName, setNewDomainName] = useState('');

    const displayDomains = domains.length > 0 ? domains : (company?.domains || []);

    const handleAddDomain = async () => {
        if (!newDomainName.trim()) return;
        const res = await dispatch(createDomain({ domain: newDomainName.trim(), company_id: company?.id }));
        if (createDomain.fulfilled.match(res)) {
            setNewDomainName('');
            setShowAddForm(false);
        }
    };

    const handleUpdateDomain = (id, data) => {
        dispatch(updateDomain({ id, data }));
    };

    const handleDeleteDomain = (id) => {
        if (window.confirm('Delete this domain? This cannot be undone.')) {
            dispatch(deleteDomain(id));
        }
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-guardian-navy" style={FONT}>Domain Management</h3>

                <button
                    onClick={() => setShowAddForm(true)}
                    className="flex items-center gap-2 px-4 py-2 text-sm bg-primary text-white rounded-full hover:opacity-90 transition-colors"
                    style={FONT}
                >
                    <Plus className="w-3.5 h-3.5" />
                    Add Domain
                </button>
            </div>

            {displayDomains.length === 0 && !domainsLoading && (
                <p className="text-sm text-gray-400 text-center py-8" style={FONT}>
                    No domains yet. Add your first domain to get started.
                </p>
            )}

            <div className="space-y-2">
                {displayDomains.map((domain) => (
                    <DomainRow
                        key={domain.id}
                        domain={domain}
                        loading={domainsLoading}
                        onUpdate={handleUpdateDomain}
                        onDelete={handleDeleteDomain}
                    />
                ))}
            </div>

            {showAddForm && (
                <div className="mt-4 flex items-center gap-3 p-4 rounded-xl border-2 border-primary/30 bg-primary/5">
                    <Globe className="w-4 h-4 text-primary flex-shrink-0" />
                    <input
                        autoFocus
                        type="text"
                        value={newDomainName}
                        onChange={(e) => setNewDomainName(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleAddDomain();
                            if (e.key === 'Escape') { setShowAddForm(false); setNewDomainName(''); }
                        }}
                        placeholder="e.g. subdomain.example.com"
                        className="flex-1 bg-transparent text-sm text-guardian-navy focus:outline-none placeholder-gray-400"
                        style={FONT}
                    />
                    <button
                        onClick={handleAddDomain}
                        disabled={!newDomainName.trim() || domainsLoading}
                        className="flex items-center gap-1.5 px-4 py-1.5 bg-primary text-white text-sm rounded-full hover:opacity-90 disabled:opacity-50 transition-colors"
                        style={FONT}
                    >
                        {domainsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                        Add
                    </button>
                    <button
                        onClick={() => { setShowAddForm(false); setNewDomainName(''); }}
                        className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}
        </div>
    );
}

// ── Page ─────────────────────────────────────────────────────────────────────

function CompanyProfile() {
    const { company, loading } = useSelector((state) => state.company);
    const { domains } = useSelector((state) => state.domain);
    const user = useSelector((state) => state.auth.user);

    const anyScanned = domains.some(d => d.scanned_at != null);

    return (
        <MainContent
            title="Company Profile"
            description="Manage your organization details and domains"
            isLoading={loading}
        >
            <CompanyDetailsSection company={company} anyScanned={anyScanned} loading={loading} />
            <DomainManagementSection company={company} user={user} />
        </MainContent>
    );
}

export default CompanyProfile;


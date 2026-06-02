import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ShieldCheck, Clock, XCircle, FileWarning, ArrowRight, RefreshCw, ArrowUpRight, Check, X } from 'lucide-react';

import MainContent from '../../../components/app/MainContent.jsx';
import LoadingState from '../../../components/common/LoadingState.jsx';
import {
    fetchCompanyLicense,
    fetchLicenseTypes,
    fetchLicenseContext,
    applyForLicense,
    cancelLicenseApplication,
    selectLicenseStatusLoading,
    selectLicenseStatusLoaded,
    selectHasActiveLicense,
    selectLicense,
    selectLicenseApplication,
    selectLicenseTypes,
    selectApplying,
} from '../../../features/licenseSlice.js';

/**
 * /license — the post-signup destination for any company without an
 * active license. Drives the four-state machine documented in the
 * licenseSlice.
 */
function LicensePage() {
    const navigate   = useNavigate();
    const dispatch   = useDispatch();
    const company    = useSelector((s) => s.company.company);
    const loading    = useSelector(selectLicenseStatusLoading);
    const loaded     = useSelector(selectLicenseStatusLoaded);
    const hasLicense = useSelector(selectHasActiveLicense);
    const license    = useSelector(selectLicense);
    const application = useSelector(selectLicenseApplication);

    useEffect(() => {
        if (company?.id) {
            dispatch(fetchCompanyLicense(company.id));
        }
    }, [dispatch, company?.id]);

    // No company yet → push the user to add-company. OnboardingGuard
    // normally handles this, but defending here keeps the page safe
    // on direct navigation.
    useEffect(() => {
        if (loaded && !company?.id) navigate('/add-company', { replace: true });
    }, [loaded, company?.id, navigate]);

    if (!company?.id) {
        return (
            <MainContent title="License" description="Choose a plan to unlock your security assessment.">
                <LoadingState />
            </MainContent>
        );
    }

    return (
        <MainContent
            title="License"
            description="Your security assessment unlocks once a license is active for this company."
            isLoading={loading && !loaded}
        >
            <div className="w-full">
                {/* Company context strip */}
                <div className="mb-6 px-5 py-4 bg-white border border-gray-100 rounded-2xl flex items-center justify-between">
                    <div>
                        <div className="text-xs text-gray-500 uppercase tracking-wide">Company</div>
                        <div className="text-base font-semibold text-guardian-navy">{company.name}</div>
                    </div>
                    <button
                        onClick={() => dispatch(fetchCompanyLicense(company.id))}
                        className="text-sm text-gray-500 hover:text-guardian-navy inline-flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50"
                        title="Refresh license status"
                    >
                        <RefreshCw size={14} />
                        Refresh
                    </button>
                </div>

                {/* State 1 — active license */}
                {hasLicense && license && (
                    <>
                        <StateCard
                            tone="success"
                            icon={<ShieldCheck size={28} />}
                            title="Your license is active"
                            body={(
                                <>
                                    <p>
                                        You are on the <strong className="capitalize">{license.plan}</strong> plan
                                        {license.expires_at && (
                                            <> · expires <span className="font-medium">{new Date(license.expires_at).toLocaleDateString()}</span></>
                                        )}.
                                    </p>
                                    {license.limits && (
                                        <ul className="mt-3 text-sm text-gray-600 space-y-1">
                                            <li>· {license.limits.seats} user seats</li>
                                            <li>· {license.limits.domains} domain{license.limits.domains === 1 ? '' : 's'}</li>
                                            <li>· {license.limits.scans_per_month} scans / month</li>
                                        </ul>
                                    )}
                                </>
                            )}
                            cta={{
                                label: 'Go to Assessment',
                                onClick: () => navigate('/company/assessment'),
                                icon: <ArrowRight size={16} />,
                            }}
                        />
                        {/* Pass I / Workstream B — upgrade section for active customers */}
                        <UpgradeSection currentPlan={license.plan} pendingApplication={application?.status === 'pending' && application?.kind === 'upgrade' ? application : null} />
                    </>
                )}

                {/* State 2 — pending application */}
                {!hasLicense && application?.status === 'pending' && (
                    <StateCard
                        tone="info"
                        icon={<Clock size={28} />}
                        title="Application under review"
                        body={(
                            <>
                                <p>
                                    Thanks — your request for the
                                    {' '}<strong className="capitalize">{application.requested_type}</strong> plan
                                    has been submitted. An administrator will review it shortly.
                                </p>
                                <dl className="mt-3 text-sm text-gray-600 space-y-1">
                                    {application.applied_at && (
                                        <div className="flex gap-2">
                                            <dt className="text-gray-500 w-28">Applied:</dt>
                                            <dd>{new Date(application.applied_at).toLocaleString()}</dd>
                                        </div>
                                    )}
                                    {application.message && (
                                        <div className="flex gap-2">
                                            <dt className="text-gray-500 w-28">Your note:</dt>
                                            <dd className="italic">{application.message}</dd>
                                        </div>
                                    )}
                                </dl>
                            </>
                        )}
                    />
                )}

                {/* State 3 — rejected application */}
                {!hasLicense && application?.status === 'rejected' && (
                    <StateCard
                        tone="critical"
                        icon={<XCircle size={28} />}
                        title="Application not approved"
                        body={(
                            <>
                                <p>
                                    Your application for the
                                    {' '}<strong className="capitalize">{application.requested_type}</strong> plan
                                    was not approved.
                                </p>
                                {application.admin_note && (
                                    <div className="mt-3 px-3 py-2 bg-critical/10 border border-critical/20 rounded-lg text-sm text-critical/90">
                                        <strong>Reviewer note:</strong> {application.admin_note}
                                    </div>
                                )}
                            </>
                        )}
                        cta={{
                            label: 'Re-apply',
                            onClick: () => navigate('/license/apply'),
                            icon: <ArrowRight size={16} />,
                        }}
                    />
                )}

                {/* State 4 — nothing yet */}
                {!hasLicense && !application && (
                    <StateCard
                        tone="info"
                        icon={<FileWarning size={28} />}
                        title="No license yet"
                        body={(
                            <p>
                                You need an active license before running your first security assessment.
                                Browse our plans and submit an application — an administrator will review and approve it.
                            </p>
                        )}
                        cta={{
                            label: 'Apply now',
                            onClick: () => navigate('/license/apply'),
                            icon: <ArrowRight size={16} />,
                        }}
                    />
                )}
            </div>
        </MainContent>
    );
}

const TONE_MAP = {
    success:  { bg: 'bg-success/5',  ring: 'ring-success/20',  icon: 'text-success'  },
    info:     { bg: 'bg-primary/5',  ring: 'ring-primary/20',  icon: 'text-primary'  },
    critical: { bg: 'bg-critical/5', ring: 'ring-critical/20', icon: 'text-critical' },
};

function StateCard({ tone = 'info', icon, title, body, cta }) {
    const t = TONE_MAP[tone];
    return (
        <div className={`${t.bg} ${t.ring} ring-1 rounded-2xl px-6 py-6 bg-white`}>
            <div className="flex items-start gap-4">
                <div className={`${t.icon} flex-shrink-0 mt-1`}>{icon}</div>
                <div className="flex-1">
                    <h2 className="text-lg font-semibold text-guardian-navy">{title}</h2>
                    <div className="mt-2 text-sm text-gray-700 leading-relaxed">{body}</div>
                    {cta && (
                        <button
                            onClick={cta.onClick}
                            className="mt-5 inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-full text-sm font-medium hover:opacity-90 transition"
                        >
                            {cta.label}
                            {cta.icon}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

/**
 * UpgradeSection — Pass I / Workstream B.
 *
 * Shown to customers with an active license. Lists other plans (filtered
 * to exclude the current plan) and lets the customer request an upgrade.
 * If an upgrade application is already pending, shows the pending banner
 * instead with a Cancel option.
 */
function UpgradeSection({ currentPlan, pendingApplication }) {
    const dispatch = useDispatch();
    const company  = useSelector((s) => s.company.company);
    const types    = useSelector(selectLicenseTypes);
    const applying = useSelector(selectApplying);
    const [picked, setPicked]  = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => { dispatch(fetchLicenseTypes()); }, [dispatch]);

    if (pendingApplication) {
        return (
            <div className="mt-6 px-5 py-4 bg-primary/5 ring-1 ring-primary/20 rounded-2xl">
                <div className="flex items-start gap-3">
                    <Clock size={20} className="text-primary flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                        <h3 className="text-sm font-semibold text-guardian-navy">Upgrade pending admin review</h3>
                        <p className="mt-1 text-xs text-gray-600">
                            Requested plan: <strong className="capitalize">{pendingApplication.requested_type}</strong>
                            {pendingApplication.applied_at && (
                                <> · submitted {new Date(pendingApplication.applied_at).toLocaleString()}</>
                            )}.
                        </p>
                        <button
                            type="button"
                            onClick={async () => {
                                const res = await dispatch(cancelLicenseApplication(pendingApplication.id));
                                if (cancelLicenseApplication.fulfilled.match(res)) {
                                    dispatch(fetchCompanyLicense(company.id));
                                    dispatch(fetchLicenseContext());
                                }
                            }}
                            className="mt-2 text-xs text-gray-600 hover:text-critical underline"
                        >
                            Cancel upgrade request
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const otherPlans = (types || []).filter((t) => t.slug !== currentPlan);
    if (!otherPlans.length) return null;

    const submit = async () => {
        if (!picked || applying || !company?.id) return;
        const res = await dispatch(applyForLicense({
            company_id:        company.id,
            license_type_slug: picked,
            message:           message.trim() || undefined,
            kind:              'upgrade',
        }));
        if (applyForLicense.fulfilled.match(res)) {
            await dispatch(fetchCompanyLicense(company.id));
            await dispatch(fetchLicenseContext());
            setPicked(null);
            setMessage('');
        }
    };

    return (
        <div className="mt-6">
            <div className="flex items-center gap-2 mb-3">
                <ArrowUpRight size={16} className="text-primary" />
                <h3 className="text-sm font-semibold text-guardian-navy">Want more? Upgrade your plan</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {otherPlans.map((t) => {
                    const selected = picked === t.slug;
                    return (
                        <button
                            type="button"
                            key={t.slug}
                            onClick={() => setPicked(t.slug)}
                            className={[
                                'text-left rounded-2xl bg-white p-5 transition ring-1',
                                selected
                                    ? 'ring-2 ring-primary shadow-lg shadow-primary/10'
                                    : 'ring-gray-200 hover:ring-primary/40 hover:shadow-md',
                            ].join(' ')}
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <div className="text-xs uppercase tracking-wider text-gray-500">{t.slug}</div>
                                    <h4 className="text-base font-bold text-guardian-navy mt-1">{t.name}</h4>
                                </div>
                                {selected && (
                                    <div className="text-primary bg-primary/10 rounded-full p-1">
                                        <Check size={14} />
                                    </div>
                                )}
                            </div>
                            {t.description && (
                                <p className="text-xs text-gray-600 mt-2 leading-relaxed">{t.description}</p>
                            )}
                        </button>
                    );
                })}
            </div>
            {picked && (
                <div className="mt-4">
                    <textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        rows={3}
                        maxLength={2000}
                        placeholder="Optional message for the administrator"
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <div className="mt-3 flex items-center gap-3">
                        <button
                            type="button"
                            onClick={submit}
                            disabled={applying}
                            className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-full text-sm font-medium hover:opacity-90 transition disabled:opacity-50"
                        >
                            {applying ? 'Submitting…' : 'Request upgrade'}
                            <ArrowUpRight size={16} />
                        </button>
                        <button type="button" onClick={() => { setPicked(null); setMessage(''); }} className="text-xs text-gray-600 hover:text-guardian-navy">
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default LicensePage;

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Check, ArrowLeft, Loader2 } from 'lucide-react';

import MainContent from '../../../components/app/MainContent.jsx';
import LoadingState from '../../../components/common/LoadingState.jsx';
import InputError from '../../../components/common/InputError.jsx';
import {
    fetchLicenseTypes,
    fetchCompanyLicense,
    applyForLicense,
    selectLicenseTypes,
    selectLicenseTypesLoading,
    selectApplying,
    selectApplyErrors,
    selectApplyError,
    clearApplyError,
} from '../../../features/licenseSlice.js';

/**
 * /license/apply — themed plan-picker.
 *
 * Loads the catalog, lets the customer choose a plan, attach an
 * optional note, and submit. Success → /license (which renders the
 * pending state from the same Redux slice). 409 already-pending is
 * also routed back to /license so the state is reconciled.
 */
function LicenseApplyPage() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const company  = useSelector((s) => s.company.company);
    const types    = useSelector(selectLicenseTypes);
    const typesLoading = useSelector(selectLicenseTypesLoading);
    const applying = useSelector(selectApplying);
    const errors   = useSelector(selectApplyErrors);
    const topError = useSelector(selectApplyError);

    const [selectedSlug, setSelectedSlug] = useState(null);
    const [message, setMessage] = useState('');

    useEffect(() => {
        dispatch(fetchLicenseTypes());
        return () => dispatch(clearApplyError());
    }, [dispatch]);

    useEffect(() => {
        if (!selectedSlug && types?.length > 0) {
            // Pre-select the first non-trial plan as a sensible default
            // (skips trial because it's free-by-default and a poor "default purchase intent").
            const def = types.find((t) => t.slug !== 'trial') || types[0];
            setSelectedSlug(def?.slug || null);
        }
    }, [types, selectedSlug]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!company?.id || !selectedSlug || applying) return;

        const res = await dispatch(applyForLicense({
            company_id: company.id,
            license_type_slug: selectedSlug,
            message: message.trim() || undefined,
        }));

        if (applyForLicense.fulfilled.match(res)) {
            // Refresh status so /license renders the new pending app from cache.
            await dispatch(fetchCompanyLicense(company.id));
            navigate('/license', { replace: true });
            return;
        }
        // 409 cases — server returns either an existing application or an active license.
        // Either way the canonical place to render that state is /license.
        const payload = res.payload || {};
        if (payload.application || payload.license_status) {
            await dispatch(fetchCompanyLicense(company.id));
            navigate('/license', { replace: true });
        }
    };

    return (
        <MainContent
            title="Choose your plan"
            description="Pick a plan that fits how your team operates. An administrator will review and approve your application."
        >
            <div className="mb-5">
                <button
                    onClick={() => navigate('/license')}
                    className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-guardian-navy"
                >
                    <ArrowLeft size={16} />
                    Back to license status
                </button>
            </div>

            {typesLoading && types.length === 0 ? (
                <LoadingState />
            ) : (
                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {types.map((t) => (
                            <PlanCard
                                key={t.slug}
                                type={t}
                                selected={selectedSlug === t.slug}
                                onSelect={() => setSelectedSlug(t.slug)}
                            />
                        ))}
                    </div>

                    {errors?.license_type_slug && (
                        <div className="mt-4"><InputError error={errors.license_type_slug} /></div>
                    )}

                    <div className="mt-8 w-full">
                        <label className="block text-sm font-medium text-guardian-navy mb-2">
                            Note to administrator <span className="text-gray-400 font-normal">(optional)</span>
                        </label>
                        <textarea
                            name="message"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            rows={4}
                            maxLength={2000}
                            placeholder="Anything we should know — team size, use case, urgency, etc."
                            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <InputError error={errors?.message} />
                        <div className="text-right text-xs text-gray-400 mt-1">{message.length} / 2000</div>
                    </div>

                    {topError && !errors?.license_type_slug && (
                        <div className="mt-4 w-full px-4 py-3 bg-critical/5 border border-critical/20 rounded-xl text-sm text-critical/90">
                            {topError}
                        </div>
                    )}

                    <div className="mt-8 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate('/license')}
                            disabled={applying}
                            className="px-8 py-3 border-2 border-gray-300 text-guardian-navy rounded-full font-medium text-sm hover:bg-gray-50 transition-colors disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={applying || !selectedSlug || !company?.id}
                            className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-primary text-white rounded-full text-sm font-medium hover:opacity-90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {applying && <Loader2 size={16} className="animate-spin" />}
                            {applying ? 'Submitting…' : 'Submit application'}
                        </button>
                    </div>
                </form>
            )}
        </MainContent>
    );
}

function PlanCard({ type, selected, onSelect }) {
    const isFree = Number(type.price) === 0;
    return (
        <button
            type="button"
            onClick={onSelect}
            className={[
                'text-left rounded-2xl bg-white p-6 transition',
                'ring-1',
                selected
                    ? 'ring-2 ring-primary shadow-lg shadow-primary/10'
                    : 'ring-gray-200 hover:ring-primary/40 hover:shadow-md',
            ].join(' ')}
        >
            <div className="flex items-start justify-between">
                <div>
                    <div className="text-xs uppercase tracking-wider text-gray-500">{type.slug}</div>
                    <h3 className="text-xl font-bold text-guardian-navy mt-1">{type.name}</h3>
                </div>
                {selected && (
                    <div className="text-primary bg-primary/10 rounded-full p-1">
                        <Check size={16} />
                    </div>
                )}
            </div>

            <div className="mt-4 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-guardian-navy">
                    {isFree ? 'Free' : `${type.currency || 'USD'} ${Number(type.price).toLocaleString()}`}
                </span>
                {!isFree && (
                    <span className="text-xs text-gray-500">
                        / {type.duration_days} day{type.duration_days === 1 ? '' : 's'}
                    </span>
                )}
            </div>

            {type.description && (
                <p className="text-sm text-gray-600 mt-3 leading-relaxed">{type.description}</p>
            )}

            {Array.isArray(type.features) && type.features.length > 0 && (
                <ul className="mt-4 space-y-2">
                    {type.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                            <Check size={14} className="text-success flex-shrink-0 mt-1" />
                            <span>{f}</span>
                        </li>
                    ))}
                </ul>
            )}
        </button>
    );
}

export default LicenseApplyPage;

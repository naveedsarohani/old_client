import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Eye, EyeOff } from 'lucide-react';
import Modal from '../common/Modal';
import { createIntegration, updateIntegration, selectIntegrationsMutating, selectIntegrationsError, clearIntegrationsError } from '../../features/integrationsSlice';
import { IntegrationLabel, IntegrationMeta } from '../../lib/AlertingEnums';

const font = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

export default function ConnectModal({ isOpen, companyId, integrationKey, catalogEntry, connection, onClose, onSaved }) {
    const dispatch   = useDispatch();
    const mutating   = useSelector(selectIntegrationsMutating);
    const sliceError = useSelector(selectIntegrationsError);

    const isEdit = !!connection;
    const label  = IntegrationLabel[integrationKey] ?? integrationKey;
    const brand  = IntegrationMeta[integrationKey]?.brand ?? '#6060A6';
    const initials = label?.split(' ').map((w) => w[0]).slice(0, 2).join('') ?? '??';

    const initialValues = useMemo(() => {
        const obj = { display_name: connection?.display_name ?? '' };
        for (const f of catalogEntry?.config ?? []) {
            obj[`config.${f.key}`] = connection?.config?.[f.key] ?? f.default ?? '';
        }
        for (const f of catalogEntry?.credentials ?? []) {
            obj[`credentials.${f.key}`] = '';
        }
        return obj;
    }, [catalogEntry, connection]);

    const [values, setValues]         = useState(initialValues);
    const [errors, setErrors]         = useState({});
    const [serverError, setServerError] = useState(null);
    const [showSecrets, setShowSecrets] = useState({});

    useEffect(() => {
        if (isOpen) {
            setValues(initialValues);
            setErrors({});
            setServerError(null);
            setShowSecrets({});
            dispatch(clearIntegrationsError());
        }
    }, [isOpen, initialValues, dispatch]);

    if (!isOpen || !catalogEntry) return null;

    function setField(key, value) {
        setValues((v) => ({ ...v, [key]: value }));
        if (errors[key]) setErrors((e) => ({ ...e, [key]: null }));
    }

    function validate() {
        const next = {};
        for (const f of catalogEntry.config ?? []) {
            if (f.required && !values[`config.${f.key}`]?.toString().trim()) next[`config.${f.key}`] = 'Required';
        }
        for (const f of catalogEntry.credentials ?? []) {
            if (f.required && !isEdit && !values[`credentials.${f.key}`]?.toString().trim()) next[`credentials.${f.key}`] = 'Required';
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    }

    function buildPayload() {
        const config = {};
        for (const f of catalogEntry.config ?? []) {
            const v = values[`config.${f.key}`];
            if (v !== '' && v != null) config[f.key] = v;
        }
        const credentials = {};
        for (const f of catalogEntry.credentials ?? []) {
            const v = values[`credentials.${f.key}`];
            if (v !== '' && v != null) credentials[f.key] = v;
        }
        return {
            integration: integrationKey,
            display_name: values.display_name?.toString().trim() || null,
            config,
            ...(Object.keys(credentials).length > 0 ? { credentials } : {}),
            enabled: true,
        };
    }

    async function handleSave() {
        setServerError(null);
        if (!validate()) return;
        const action = isEdit
            ? updateIntegration({ connectionId: connection.id, payload: buildPayload() })
            : createIntegration({ companyId, payload: buildPayload() });
        const result = await dispatch(action);
        if (createIntegration.fulfilled.match(result) || updateIntegration.fulfilled.match(result)) {
            onSaved?.();
            onClose?.();
        } else {
            setServerError(result.payload || 'Save failed');
        }
    }

    return (
        <Modal title={isEdit ? `Configure ${label}` : `Connect ${label}`} onClose={onClose}>
            <div className="space-y-4" style={font}>
                {/* Brand header */}
                <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold"
                         style={{ backgroundColor: brand }}>
                        {initials}
                    </div>
                    <div>
                        <div className="text-sm font-semibold text-gray-800">{label}</div>
                        <div className="text-[11px] text-gray-400">
                            {catalogEntry.kind === 'ticketing' ? 'Creates issues when alerts are dispatched.' : 'Sends notifications when alerts are dispatched.'}
                        </div>
                    </div>
                </div>

                {(serverError || sliceError) && (
                    <div className="rounded-lg border border-critical/20 bg-critical-secondary p-3 text-xs text-critical">
                        {serverError || sliceError}
                    </div>
                )}

                {/* Display name */}
                <Field label="Display name" hint={`Friendly label — e.g. "${label} for SecOps"`}
                       value={values.display_name} onChange={(v) => setField('display_name', v)} />

                {/* Config fields */}
                {(catalogEntry.config ?? []).length > 0 && (
                    <div className="space-y-3">
                        <div className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">Configuration</div>
                        {(catalogEntry.config ?? []).map((f) => (
                            <Field key={f.key} label={f.label + (f.required ? ' *' : '')}
                                   value={values[`config.${f.key}`] ?? ''}
                                   onChange={(v) => setField(`config.${f.key}`, v)}
                                   error={errors[`config.${f.key}`]} />
                        ))}
                    </div>
                )}

                {/* Credentials */}
                {(catalogEntry.credentials ?? []).length > 0 && (
                    <div className="space-y-3">
                        <div className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
                            {isEdit ? 'Credentials (leave blank to keep existing)' : 'Credentials'}
                        </div>
                        {(catalogEntry.credentials ?? []).map((f) => {
                            const reveal = !!showSecrets[f.key];
                            return (
                                <Field key={f.key} label={f.label + (f.required && !isEdit ? ' *' : '')}
                                       value={values[`credentials.${f.key}`] ?? ''}
                                       onChange={(v) => setField(`credentials.${f.key}`, v)}
                                       error={errors[`credentials.${f.key}`]}
                                       type={f.secret && !reveal ? 'password' : 'text'}
                                       suffix={f.secret ? (
                                           <button type="button" onClick={() => setShowSecrets((s) => ({ ...s, [f.key]: !reveal }))}
                                                   className="text-primary hover:text-[#5050A0] px-2">
                                               {reveal ? <EyeOff size={14} /> : <Eye size={14} />}
                                           </button>
                                       ) : null} />
                            );
                        })}
                    </div>
                )}

                {/* Footer actions */}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                    <button type="button" onClick={onClose}
                            className="px-4 py-1.5 text-xs font-semibold text-primary border border-primary/20 rounded-lg hover:bg-primary-secondary">
                        Cancel
                    </button>
                    <button type="button" disabled={mutating} onClick={handleSave}
                            className="px-4 py-1.5 text-xs font-semibold text-white bg-primary rounded-lg hover:bg-[#5050A0] disabled:opacity-50">
                        {mutating ? 'Saving…' : isEdit ? 'Save changes' : 'Connect'}
                    </button>
                </div>
            </div>
        </Modal>
    );
}

function Field({ label, hint, value, onChange, error, type = 'text', placeholder, suffix }) {
    const font = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };
    return (
        <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1" style={font}>{label}</label>
            <div className={`relative flex items-center border rounded-lg focus-within:border-primary transition-colors ${error ? 'border-critical' : 'border-gray-200'}`}>
                <input type={type} value={value ?? ''} onChange={(e) => onChange(e.target.value)}
                       placeholder={placeholder}
                       className="flex-1 px-3 py-2 text-xs text-gray-800 bg-transparent focus:outline-none rounded-lg" style={font} />
                {suffix && <div>{suffix}</div>}
            </div>
            {error && <p className="text-[10px] text-critical mt-1">{error}</p>}
            {!error && hint && <p className="text-[10px] text-gray-400 mt-1">{hint}</p>}
        </div>
    );
}

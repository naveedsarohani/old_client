import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Modal from '../common/Modal';
import {
    ABUSE_KIND_OPTIONS,
    SEVERITY_OPTIONS,
    parseUrlList,
} from '../../utils/takedown';
import {
    createTakedown,
    selectTakedownCreating,
    selectTakedownCreateError,
} from '../../features/takedownSlice';

// Manual case creation. company_id is read from global Redux state —
// the user is never asked which company; their company is the only
// company they can act in.
const CaseCreateModal = ({ onClose, onCreated }) => {
    const dispatch = useDispatch();
    const company = useSelector((s) => s.company.company);
    const submitting = useSelector(selectTakedownCreating);
    const apiError = useSelector(selectTakedownCreateError);

    const [urls, setUrls] = useState('');
    const [brand, setBrand] = useState('');
    const [abuseKind, setAbuseKind] = useState('phishing');
    const [severity, setSeverity] = useState('high');
    const [localError, setLocalError] = useState(null);

    const onSubmit = async () => {
        setLocalError(null);
        const list = parseUrlList(urls);
        if (list.length === 0) {
            setLocalError('Enter at least one URL.');
            return;
        }
        if (!company?.id) {
            setLocalError('No active company in session. Please refresh.');
            return;
        }
        try {
            await dispatch(createTakedown({
                company_id: company.id,
                protected_brand: brand.trim() || undefined,
                abuse_kind: abuseKind,
                severity,
                urls: list,
            })).unwrap();
            onCreated?.();
        } catch {
            /* surfaced via apiError */
        }
    };

    const error = localError || apiError;

    return (
        <Modal title="Open takedown case" onClose={onClose} maxWidth={640}>
            <div className="space-y-4">
                {error && (
                    <div className="p-3 bg-critical-secondary text-critical text-[12px] rounded">
                        {error}
                    </div>
                )}

                <div>
                    <label className="block text-[12px] font-medium text-gray-700 mb-1">
                        Malicious URLs <span className="text-info font-normal">(one per line)</span>
                    </label>
                    <textarea
                        rows={6}
                        className="w-full border border-gray-200 rounded p-2 font-mono text-[12px] focus:outline-none focus:ring-1 focus:ring-primary"
                        placeholder={'https://evil.example.com/login\nhttps://login.brand-secure.example'}
                        value={urls}
                        onChange={(e) => setUrls(e.target.value)}
                    />
                </div>

                <div>
                    <label className="block text-[12px] font-medium text-gray-700 mb-1">
                        Protected brand <span className="text-info font-normal">(optional)</span>
                    </label>
                    <input
                        className="w-full border border-gray-200 rounded p-2 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        placeholder="Acme Bank"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-[12px] font-medium text-gray-700 mb-1">Abuse kind</label>
                        <select
                            className="w-full border border-gray-200 rounded p-2 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                            value={abuseKind}
                            onChange={(e) => setAbuseKind(e.target.value)}
                        >
                            {ABUSE_KIND_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-[12px] font-medium text-gray-700 mb-1">Severity</label>
                        <select
                            className="w-full border border-gray-200 rounded p-2 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary"
                            value={severity}
                            onChange={(e) => setSeverity(e.target.value)}
                        >
                            {SEVERITY_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            <Modal.Footer>
                <button
                    onClick={onClose}
                    className="px-4 py-2 rounded text-[13px] text-gray-700 hover:bg-gray-100"
                >
                    Cancel
                </button>
                <button
                    onClick={onSubmit}
                    disabled={submitting}
                    className="px-4 py-2 rounded bg-guardian-navy text-white text-[13px] font-medium disabled:opacity-60 hover:opacity-90"
                >
                    {submitting ? 'Opening…' : 'Open case'}
                </button>
            </Modal.Footer>
        </Modal>
    );
};

export default CaseCreateModal;

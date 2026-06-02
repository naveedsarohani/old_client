import { useState } from "react";
import Modal from "../common/Modal";
import { AlertCircleIcon, CheckIcon } from "../common/Icons";
import { useSelector } from "react-redux";

const RecommendedActionsModal = ({ row, onClose }) => {
    const [checked, setChecked] = useState({});
    const toggleCheck = (key) => setChecked(prev => ({ ...prev, [key]: !prev[key] }));

    const { whoisData } = useSelector((state) => state.brand);

    const domain = row?.domain || 'unknown-domain';
    const registrar = row?.registrar || whoisData?.registrar || '—';
    const abuseEmail = whoisData?.abuseEmail || '—';
    const isImpersonation = row?.type === 'impersonation';
    const isRegistered = row?.status === 'registered';

    const threatItems = [
        isImpersonation ? 'Domain flagged as impersonation' : 'Domain flagged as fake/phishing',
        row?.score && row.score !== '—' ? `Similarity score: ${row.score}` : 'High similarity to your brand',
        isRegistered ? 'Active registration detected' : 'Domain registration status unknown',
    ];

    const nextBestActions = [
        isRegistered ? 'Submit takedown to registrar abuse team' : 'Monitor for registration activity',
        row?.risk === 'Critical' ? 'Add to SIEM watchlist immediately' : 'Add to SIEM watchlist for monitoring',
    ];

    const actions = [
        { key: 'contact', label: 'Contact registrar abuse team' },
        { key: 'block', label: 'Block domain in email/web gateway' },
        { key: 'submit', label: 'Submit takedown request manually' },
        { key: 'monitor', label: 'Monitor for additional similar domains' },
    ];

    return (
        <Modal title='Recommended Action' onClose={onClose}>
            <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>

                {/* Alert banner */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6 }}>
                    <AlertCircleIcon />
                    <span style={{ fontSize: 12, fontWeight: 500, color: '#991b1b' }}>
                        {row?.risk === 'Critical'
                            ? 'High-risk phishing domain detected. Immediate action recommended.'
                            : 'Suspicious domain detected. Review and take appropriate action.'}
                    </span>
                </div>

                {/* Threat Assessment + Next Best Action */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12 }}>
                    <div>
                        <h3 style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', margin: '0 0 8px' }}>Threat Assessment</h3>
                        {threatItems.map((item, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#374151', marginBottom: 4 }}>
                                <span style={{ color: '#16a34a', display: 'flex' }}><CheckIcon /></span>
                                {item}
                            </div>
                        ))}
                    </div>
                    <div style={{ minWidth: 160, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: '8px 10px' }}>
                        <h3 style={{ fontSize: 12, fontWeight: 700, color: '#1e293b', margin: '0 0 6px' }}>Next Best Action</h3>
                        <div style={{ fontSize: 11, color: '#475569', lineHeight: 1.7 }}>
                            {nextBestActions.map((action, i) => (
                                <div key={i}>{action}</div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Domain Ownership */}
                <div>
                    <h3 style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', margin: '0 0 8px' }}>Domain Ownership Details</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                        {[
                            { label: 'Domain name', value: domain, blue: true },
                            { label: 'Registrar', value: registrar, blue: false },
                            { label: 'Abuse contact email', value: abuseEmail, blue: true },
                        ].map((f, i) => (
                            <div key={i}>
                                <label style={{ fontSize: 10, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 3 }}>{f.label}</label>
                                <div style={{
                                    padding: '5px 8px', fontSize: 11, borderRadius: 4, border: '1px solid #cbd5e1',
                                    background: f.blue ? '#dbeafe' : '#fff', color: f.blue ? '#1e40af' : '#374151',
                                }}>
                                    {f.value}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Recommended Actions */}
                <div>
                    <h3 style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', margin: '0 0 8px' }}>Recommended Actions</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 16px' }}>
                        {actions.map((a) => (
                            <label key={a.key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: '#374151', cursor: 'pointer', padding: '2px 0' }}>
                                <div
                                    onClick={() => toggleCheck(a.key)}
                                    style={{
                                        width: 14, height: 14, border: '1.5px solid #94a3b8', borderRadius: 3, flexShrink: 0,
                                        background: checked[a.key] ? '#6060A6' : '#fff',
                                        borderColor: checked[a.key] ? '#6060A6' : '#94a3b8',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                                    }}
                                >
                                    {checked[a.key] && <CheckIcon />}
                                </div>
                                {a.label}
                            </label>
                        ))}
                    </div>
                </div>

                {/* Guidance Panel */}
                <div>
                    <h3 style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', margin: '0 0 4px' }}>Guidance Panel</h3>
                    <p style={{ fontSize: 11, color: '#6b7280', margin: '0 0 6px', lineHeight: 1.5 }}>
                        Use the provided complaint template to report the domain to the registrar. Include screenshots and WHOIS data.
                    </p>
                    <div style={{
                        background: '#f8fafc', border: '1.5px solid #1e40af', borderRadius: 6, padding: '10px 12px',
                        fontSize: 11, color: '#374151', lineHeight: 1.7,
                    }}>
                        <strong>Subject: Urgent Abuse Report - Phishing Domain - {domain}</strong><br />
                        Dear Registrar Abuse Team,<br />
                        This is a formal report concerning a phishing domain: {domain}<br />
                        Our analysis shows this domain is used for {isImpersonation ? 'brand impersonation' : 'phishing'} attacks. Immediate suspension requested.<br />
                        Sincerely,<br />
                        [Your Name] - [Your Company] Security Operations
                    </div>
                </div>
            </div>

            <Modal.Footer>
                <button className="px-[14px] py-[7px] bg-primary text-white border-none rounded-[6px] text-[11px] font-semibold cursor-pointer hover:opacity-90 transition-opacity">
                    Copy Template
                </button>
                <button onClick={onClose} className="p-[9px_18px] bg-gray-100 text-gray-700 rounded-lg text-[12px] font-bold hover:bg-gray-200 transition-colors">
                    Close
                </button>
            </Modal.Footer>
        </Modal>
    );
}


export default RecommendedActionsModal;

import SidePanel from "../common/SidePanel";
import { ShieldIcon, InfoIcon, GlobeIcon, AlertTriIcon } from "../common/Icons";
import InfoRow from "../common/InfoRow";
import Badge from "../common/Badge";

const ExposedCredentialsSidePanel = ({ row, onClose }) => {
    if (!row) return null;

    const isHighRisk = row.risk === 'High';

    return (
        <SidePanel
            title="Credential Leak Details"
            subtitle={row.email}
            onClose={onClose}
        >
            <div className="p-4 space-y-6">
                <div className="bg-slate-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-3 mb-4">
                        <div className={`p-2 rounded-lg ${isHighRisk ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                            <AlertTriIcon size={20} />
                        </div>
                        <div>
                            <div className="text-[14px] font-bold text-gray-900">Exposure Detected</div>
                            <div className="text-[11px] text-gray-500 font-medium">Source: {row.source}</div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                            <span className="text-[12px] text-gray-500">Risk Severity</span>
                            <Badge label={row.risk} />
                        </div>
                    </div>
                </div>

                <div>
                    <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <InfoIcon size={14} /> Identity Information
                    </h3>
                    <div className="space-y-1 bg-white border border-gray-100 rounded-lg p-3">
                        <InfoRow label="Associated Emails" value={row.allEmails.join(', ')} />
                        <InfoRow label="Usernames" value={row.usernames.join(', ')} />
                        <InfoRow label="Full Name" value={row.names.join(', ')} />
                        <InfoRow label="Phone Numbers" value={row.phones.join(', ')} />
                    </div>
                </div>

                <div>
                    <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <GlobeIcon size={14} /> Technical Exposure
                    </h3>
                    <div className="space-y-1 bg-white border border-gray-100 rounded-lg p-3">
                        <InfoRow label="Database Source" value={row.database} />
                        <InfoRow label="IP Addresses" value={row.ips.join(', ')} />
                        <InfoRow label="Physical Address" value={row.addresses.join(', ')} />
                    </div>
                </div>

                <div>
                    <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <ShieldIcon size={14} /> Security Status
                    </h3>
                    <div className="space-y-3 bg-white border border-gray-100 rounded-lg p-3">
                        <div className="flex flex-col gap-1">
                            <span className="text-[12px] text-gray-500">Password Status:</span>
                            {row.passwords.length > 0 ? (
                                <span className="text-[11px] text-red-600 font-bold bg-red-50 px-2 py-1 rounded w-fit">Plaintext Password Leaked!</span>
                            ) : row.hashedPasswords.length > 0 ? (
                                <span className="text-[11px] text-amber-600 font-bold bg-amber-50 px-2 py-1 rounded w-fit">Hashed Password Found</span>
                            ) : (
                                <span className="text-[11px] text-blue-600 font-bold bg-blue-50 px-2 py-1 rounded w-fit">No Password Leaked</span>
                            )}
                        </div>
                        {/* {row.hashedPasswords.length > 0 && (
                            <div className="flex flex-col gap-1">
                                <span className="text-[11px] text-gray-400">Hash Data:</span>
                                <div className="text-[10px] bg-gray-50 p-2 rounded font-mono text-gray-600 break-all">
                                    {row.hashedPasswords[0]}
                                </div>
                            </div>
                        )} */}
                    </div>
                </div>
            </div>

            <SidePanel.Footer>
                <button className="flex-1 p-[9px_6px] bg-primary text-white rounded-lg text-[12px] font-bold shadow-sm cursor-pointer hover:opacity-90 transition-opacity">
                    Generate Alert
                </button>
                <button className="flex-1 p-[9px_6px] bg-gray-100 text-gray-700 rounded-lg text-[12px] font-bold hover:bg-gray-200 transition-colors" onClick={onClose}>
                    Close
                </button>
            </SidePanel.Footer>
        </SidePanel>
    );
};

export default ExposedCredentialsSidePanel;
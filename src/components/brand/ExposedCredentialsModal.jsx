import { useState } from "react";
import Modal from "../common/Modal";
import Table from "../common/Table";
import Badge from "../common/Badge";
import ExposedCredentialsSidePanel from "./ExposedCredentialsSidePanel";
import { maskEmail } from "../../utils/helpers";

function ExposedCredentialsModal({ onClose, credentials, total }) {
    const [selectedCredential, setSelectedCredential] = useState(null);

    return (
        <Modal title="Exposed Credentials" onClose={onClose} maxWidth={1050}>
            {selectedCredential && (
                <ExposedCredentialsSidePanel
                    row={selectedCredential}
                    onClose={() => setSelectedCredential(null)}
                />
            )}

            {total > 0 && (
                <div className="mb-4 px-1 text-[11px] text-[#6b7280]">
                    <span className="font-semibold text-[#EF3737]">{total.toLocaleString()}</span> total records found in dark web databases.
                    Showing <span className="font-semibold">{credentials.length}</span> results.
                </div>
            )}

            {credentials.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-sm">
                    No exposed credentials found for this company.
                </div>
            ) : (
                <div className="max-h-[60vh] overflow-y-auto custom-scrollbar">
                    <Table header={["Email (Masked)", "Breach Source", "Risk Level"]}>
                        {credentials.map((cred, i) => (
                            <tr
                                key={cred.id || i}
                                className="tr-hover cursor-pointer"
                                onClick={() => setSelectedCredential(cred)}
                            >
                                <td className="text-[12px]">
                                    {cred.allEmails?.[0] ? maskEmail(cred.allEmails[0]) : (cred.email ? maskEmail(cred.email) : '—')}
                                </td>
                                <td className="text-gray-700">
                                    {cred.database_name || cred.source || '—'}
                                </td>
                                {/* <td className="text-gray-500">
                                    {cred.date || '—'}
                                </td> */}
                                <td>
                                    <Badge label={cred.risk} />
                                </td>
                            </tr>
                        ))}
                    </Table>
                </div>
            )}

            <Modal.Footer>
                <div className="flex justify-between w-full items-center">
                    <p className="text-[10px] text-gray-400 italic">
                        Click on any row to view full leak details and hashed passwords.
                    </p>
                    <div className="flex gap-2">
                        <button className="p-[9px_16px] bg-gray-100 text-gray-700 rounded-lg text-[12px] font-bold hover:bg-gray-200 transition-colors" onClick={onClose}>
                            Close
                        </button>
                    </div>
                </div>
            </Modal.Footer>
        </Modal>
    );
}

export default ExposedCredentialsModal;
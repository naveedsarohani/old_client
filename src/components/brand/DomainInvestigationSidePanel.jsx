import { useSelector } from "react-redux";
import { AlertTriIcon, CloudIcon, SearchIcon, ServerIcon } from "../common/Icons";
import SidePanel from "../common/SidePanel";
import InfoRow from "../common/InfoRow";

const DomainInvestigationSidePanel = ({ row, onClose, onRecommendations }) => {
    const { whoisData: wid } = useSelector((state) => state.brand);

    if (!row) return null;

    const getInvestigationStatus = () => {
        const reasons = [];
        const regDateStr = row.registrationDateRaw || row.firstSeenRaw;

        if (!regDateStr || regDateStr === '—' || regDateStr === null) {
            reasons.push("Registration date unavailable (Potential hidden WHOIS)");
            return { reasons, riskLevel: "High", statusLabel: "Unknown Data" };
        }

        const regDate = new Date(regDateStr);
        const now = new Date();
        const diffDays = Math.floor((now - regDate) / (1000 * 60 * 60 * 24));
        const diffYears = diffDays / 365;

        if (diffDays < 30) {
            reasons.push("Registered very recently (< 30 days)");
        }

        const originalOwner = String(wid?.organization || "").toLowerCase();
        const currentOwner = String(row?.registrants || "").toLowerCase();

        if (originalOwner && currentOwner && originalOwner !== "—" && currentOwner !== "—" && currentOwner !== "null") {
            if (!currentOwner.includes(originalOwner) && !originalOwner.includes(currentOwner)) {
                reasons.push("Mismatch between company name & domain owner");
            }
        }

        if (diffYears >= 2) {
            reasons.push("Domain is aged (> 2 years)");
        }

        const hasRisk = reasons.length > 0 && diffDays < 30;
        const riskLevel = hasRisk ? "High" : "Low";
        const statusLabel = hasRisk ? "Under Review" : diffYears >= 2 ? "Aged/Trusted" : "Trusted";
        return { reasons, riskLevel, statusLabel };
    };

    const investigation = getInvestigationStatus();
    const isImpersonation = row.type === 'impersonation';
    const phishingLikelihood = investigation.riskLevel;

    return (
        <SidePanel title='Domain Investigation' subtitle={row.domain} onClose={onClose}>
            <div className="p-4 space-y-6 overflow-y-auto flex-1">
                
                <div className={`p-4 rounded-xl border ${
                    investigation.riskLevel === 'Low' ? 'bg-green-50 border-green-100' :
                    investigation.statusLabel.includes("Unknown") ? 'bg-gray-50 border-gray-200' : 'bg-red-50 border-red-100'
                }`}>
                    <div className="flex items-center justify-between mb-2">
                        <span className={`text-[13px] font-bold ${
                            investigation.riskLevel === 'Low' ? 'text-success' :
                            investigation.statusLabel.includes("Unknown") ? 'text-gray-700' : 'text-high'
                        }`}>
                            {investigation.statusLabel}
                        </span>
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                            investigation.riskLevel === 'Low' ? 'bg-green-100 text-green-700' :
                            investigation.statusLabel.includes("Unknown") ? 'bg-gray-200 text-gray-800' : 'bg-red-100 text-red-700'
                        }`}>
                            {investigation.riskLevel}
                        </span>
                    </div>
                    {investigation.reasons.map((r, i) => (
                        <div key={i} className="text-[11px] opacity-80 font-medium flex gap-2">
                            <span>•</span>
                            <span>{r}</span>
                        </div>
                    ))}
                </div>

                <div>
                    <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <SearchIcon size={14} /> WHOIS Information
                    </h3>
                    <div className="bg-white border border-gray-100 rounded-xl p-3 space-y-1">
                        <InfoRow label="Registrar" value={row.registrar} />
                        <InfoRow label="Registration" value={row.registrationDate || row.firstSeen} />
                        <InfoRow label="Expiry Date" value={row.expiryDate} />
                        <InfoRow label="Registrants" value={row.registrants} />
                        <InfoRow label="Country" value={row.country} />
                    </div>
                </div>

                <div>
                    <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <ServerIcon size={14} /> DNS Details
                    </h3>
                    <div className="bg-white border border-gray-100 rounded-xl p-3 space-y-1">
                        <InfoRow label="A Record" value={row.aRecord} />
                        <InfoRow label="Nameservers" value={row.nameservers} />
                    </div>
                </div>

                <div>
                    <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <CloudIcon size={14} /> Hosting Info
                    </h3>
                    <div className="bg-white border border-gray-100 rounded-xl p-3 space-y-1">
                        <InfoRow label="IP Address" value={row.ip || row.aRecord} />
                        <InfoRow label="Provider" value={row.hostingProvider || row.registrar} />
                        <InfoRow label="Location" value={row.hostingLocation || row.country} />
                    </div>
                </div>

                <div>
                    <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <AlertTriIcon size={14} /> Risk Indicators
                    </h3>
                    <div className="bg-white border border-gray-100 rounded-xl p-3 space-y-3">
                        <div className="flex justify-between items-center py-1">
                            <span className="text-[12px] text-gray-500">Threat Type:</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${investigation.score >= 10 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                                {isImpersonation ? 'Impersonation' : 'Phishing'}
                            </span>
                        </div>
                        <InfoRow label="Similarity Score" value={row.score || '—'} />
                        <div className="grid grid-cols-[130px_1fr] gap-[6px] text-[12px] pt-1">
                            <span className="text-gray-500">Likelihood:</span>
                            <span className={`px-2 py-[1px] rounded-[5px] text-[11px] font-bold inline-block w-fit ${phishingLikelihood === 'High' ? 'bg-red-100 text-[#EF3737]' : 'bg-blue-100 text-blue-600'}`}>
                                {phishingLikelihood}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <SidePanel.Footer>
                <button className="flex-1 p-[9px_6px] bg-[#EF3737] text-white rounded-lg text-[12px] font-bold shadow-sm hover:opacity-90 transition-opacity">Mark Malicious</button>
                <button onClick={onRecommendations} className="flex-1 p-[9px_6px] bg-primary text-white rounded-lg text-[12px] font-bold shadow-sm cursor-pointer hover:opacity-90 transition-opacity">Recommendations</button>
                {/* <button onClick={onClose} className="flex-1 p-[9px_6px] bg-white text-[#374151] border border-[#d1d5db] rounded-lg text-[12px] font-semibold">Ignore</button> */}
            </SidePanel.Footer>
        </SidePanel>
    );
}

export default DomainInvestigationSidePanel;
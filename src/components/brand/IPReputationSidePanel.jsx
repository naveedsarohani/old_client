import { AlertTriIcon, GlobeIcon, InfoIcon, SearchIcon, ShieldIcon } from "../common/Icons";
import SidePanel from "../common/SidePanel";
import InfoRow from "../common/InfoRow";
import { formatDate } from "../../utils/helpers";

const IPReputationSidePanel = ({ row, onClose }) => {
    if (!row) return null;

    const getRiskData = () => {
        // Mapping your abuseConfidenceScore from the API
        const score = row.abuseConfidenceScore || 0;
        if (score >= 50) return { label: "High Risk", status: "Suspicious", color: "red" };
        if (score >= 20) return { label: "Moderate Risk", status: "Under Review", color: "amber" };
        return { label: "Low Risk", status: "Clean", color: "green" };
    };

    const risk = getRiskData();
    // Your API returns the reasons in row.REASON based on the JSON provided
    const reasons = row.REASON || row.reasons || [];

    return (
        <SidePanel title='IP Reputation Detail' subtitle={row.ip} onClose={onClose}>
            <div className="p-4 space-y-6 overflow-y-auto flex-1">
                <div className={`p-4 rounded-xl border ${risk.color === 'green' ? 'bg-green-50 border-green-100' :
                    risk.color === 'amber' ? 'bg-amber-50 border-amber-100' : 'bg-red-50 border-red-100'
                    }`}>
                    <div className="flex items-center justify-between mb-2">
                        <span className={`text-[13px] font-bold ${risk.color === 'green' ? 'text-success' :
                            risk.color === 'amber' ? 'text-medium' : 'text-high'
                            }`}>
                            {/* Displaying the exact score from API */}
                            Abuse Confidence: {row.abuseConfidenceScore}%
                        </span>
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${risk.color === 'green' ? 'bg-green-100 text-green-700' :
                            risk.color === 'amber' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                            }`}>
                            {risk.status}
                        </span>
                    </div>

                    {reasons.length > 0 ? (
                        reasons.map((r, i) => (
                            <div key={i} className="text-[11px] opacity-80 font-medium flex gap-2">
                                <span>•</span>
                                <span>{r}</span>
                            </div>
                        ))
                    ) : (
                        <p className="text-[11px] opacity-60">No specific abuse reasons reported for this IP.</p>
                    )}
                </div>

                <div>
                    <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <GlobeIcon size={14} /> Connection Context
                    </h3>
                    <div className="bg-white border border-gray-100 rounded-xl p-3 space-y-1">
                        <InfoRow label="Target Domain" value={row.domain} />
                        <InfoRow label="Reported IP" value={row.ip} />
                        <InfoRow label="Last Reported" value={formatDate(row.lastReported)} />
                    </div>
                </div>

                <div>
                    <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <AlertTriIcon size={14} /> Risk Indicators
                    </h3>
                    <div className="bg-white border border-gray-100 rounded-xl p-3 space-y-3">
                        <div className="flex justify-between items-center py-1">
                            <span className="text-[12px] text-gray-500">Threat Assessment:</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${risk.color === 'red' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                                }`}>
                                {risk.label}
                            </span>
                        </div>

                        <div className="grid grid-cols-[130px_1fr] gap-[6px] text-[12px] pt-1">
                            <span className="text-gray-500">Likelihood:</span>
                            <span className={`px-2 py-[1px] rounded-[5px] text-[11px] font-bold inline-block w-fit ${risk.color === 'red' ? 'bg-red-100 text-[#EF3737]' : 'bg-blue-100 text-primary'
                                }`}>
                                {risk.color === 'red' ? 'High' : risk.color === 'amber' ? 'Moderate' : 'Low'}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="p-4 bg-[#f8f8ff] rounded-xl border border-[#e6e6f5] flex gap-3">
                    <InfoIcon size={16} className="text-primary shrink-0 mt-0.5" />
                    <p className="text-[12px] text-[#4a4a7d] leading-relaxed">
                        <strong className="text-primary">Security Recommendation:</strong>{' '}
                        {row.abuseScore >= 50
                            ? `This IP (${row.ip}) has a high abuse confidence score${row.reasons.length > 0 ? ` and is reported for: ${row.reasons.slice(0, 2).join(', ')}` : ''}. Immediate blocking and log audit recommended.`
                            : row.abuseScore >= 20
                                ? `This IP (${row.ip}) shows moderate abuse signals. Monitor server logs for any suspicious activity originating from this address.`
                                : `This IP (${row.ip}) has a low abuse score. No immediate action required, but continue monitoring.`}
                    </p>
                </div>
            </div>

            <SidePanel.Footer>
                <button className="flex-1 p-[9px_6px] bg-[#EF3737] text-white rounded-lg text-[12px] font-bold shadow-sm hover:opacity-90 transition-opacity">
                    Block IP
                </button>
                <button className="flex-1 p-[9px_6px] bg-gray-100 text-gray-700 rounded-lg text-[12px] font-bold hover:bg-gray-200 transition-colors" onClick={onClose}>
                    Close
                </button>
            </SidePanel.Footer>
        </SidePanel>
    );
};

export default IPReputationSidePanel;
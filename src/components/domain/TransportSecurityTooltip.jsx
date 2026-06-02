import Tooltip from "../common/ToolTip";

const Row = ({ label, value, ok, warn }) => (
    <div className="flex justify-between items-center text-[11px]">
        <span className="text-gray-500">{label}</span>
        <span className={`font-bold ${ok ? 'text-success' : warn ? 'text-medium' : 'text-critical'}`}>
            {value}
        </span>
    </div>
);

const TransportSecurityTooltip = ({
    targetId,
    mtaStatus, tlsRptStatus,
    sslStatus, sslSeverity,
    sslWeakCount, secureProtocolCount,
}) => (
    <Tooltip targetId={targetId}>
        <div className="space-y-2.5 w-max" style={{ minWidth: '220px' }}>
            <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-1">
                <span className="text-[12px] font-bold text-gray-700">Transport Security</span>
            </div>

            <Row
                label="MTA-STS"
                value={mtaStatus?.replace(/_/g, ' ') ?? '—'}
                ok={mtaStatus !== 'missing' && mtaStatus !== '—'}
            />
            <Row
                label="TLS-RPT"
                value={tlsRptStatus?.replace(/_/g, ' ') ?? '—'}
                ok={tlsRptStatus !== 'missing' && tlsRptStatus !== '—'}
            />
            <Row
                label="SSL / TLS"
                value={sslStatus?.replace(/_/g, ' ') ?? '—'}
                ok={sslStatus === 'healthy'}
                warn={sslStatus === 'legacy_protocols_enabled'}
            />

            <div className="border-t border-gray-100 pt-2 mt-1 space-y-1.5">
                <Row
                    label="Secure protocols"
                    value={`${secureProtocolCount} enabled`}
                    ok={secureProtocolCount > 0}
                />
                <Row
                    label="Weak ciphers"
                    value={sslWeakCount === 0 ? 'None detected' : `${sslWeakCount} detected`}
                    ok={sslWeakCount === 0}
                    warn={sslWeakCount <= 2}
                />
            </div>
        </div>
    </Tooltip>
);

export default TransportSecurityTooltip;

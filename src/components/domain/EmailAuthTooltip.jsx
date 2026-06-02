import Tooltip from "../common/ToolTip";

const SEV_COLOR = {
    critical: 'text-critical',
    high:     'text-high',
    medium:   'text-medium',
    low:      'text-low',
    info:     'text-info',
    healthy:  'text-success',
    enforced: 'text-success',
    hardfail: 'text-success',
    detected: 'text-success',
    likely_configured: 'text-success',
    confirmed: 'text-success',
    missing:  'text-critical',
    policy_none: 'text-medium',
};

const statusColor = (status) =>
    SEV_COLOR[status?.toLowerCase()] ?? 'text-info';

const EmailAuthTooltip = ({
    targetId,
    spfStatus, spfSeverity, spfMechanism,
    dkimStatus, dkimSeverity,
    dmarcStatus, dmarcSeverity, dmarcPolicy,
}) => (
    <Tooltip targetId={targetId}>
        <div className="space-y-2.5">
            <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-1">
                <span className="text-[12px] font-bold text-gray-700">Email Authentication</span>
            </div>

            {[
                {
                    label: 'SPF',
                    status: spfStatus,
                    detail: spfMechanism ? `mechanism: ${spfMechanism}` : null,
                    severity: spfSeverity,
                },
                {
                    label: 'DKIM',
                    status: dkimStatus,
                    detail: null,
                    severity: dkimSeverity,
                },
                {
                    label: 'DMARC',
                    status: dmarcStatus,
                    detail: dmarcPolicy && dmarcPolicy !== '—' ? `policy: ${dmarcPolicy}` : null,
                    severity: dmarcSeverity,
                },
            ].map(({ label, status, detail, severity }) => (
                <div key={label}>
                    <div className="flex justify-between items-center text-[11px]">
                        <span className="text-gray-600 font-semibold">{label}</span>
                        <span className={`font-bold capitalize ${statusColor(status)}`}>
                            {status?.replace(/_/g, ' ') ?? '—'}
                        </span>
                    </div>
                    {detail && (
                        <div className="text-[10px] text-gray-400 text-right mt-0.5">{detail}</div>
                    )}
                </div>
            ))}
        </div>
    </Tooltip>
);

export default EmailAuthTooltip;

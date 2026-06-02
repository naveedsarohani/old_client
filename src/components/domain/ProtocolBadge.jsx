import { Fragment } from "react";
import Badge from "../common/Badge";

const ProtocolBadge = ({ protocol, status, preferred_cipher, withDescription=false }) => {
    const enabled = status === 'enabled';
    const isLegacy = ['TLSv1.0', 'TLSv1.1'].includes(protocol);
    const wrapCls = enabled ? (isLegacy ? 'bg-critical-secondary border border-critical/20' : 'bg-success-secondary border border-success/20') : 'bg-info-secondary border border-info/20';
    const textCls = enabled ? (isLegacy ? 'critical' : 'success') : 'info';

    return (
        <div className={`px-3 py-1.5 rounded-md mb-1 ${wrapCls}`}>
            <div className={`flex items-center justify-between`}>
                <span className={`text-xs font-bold text-${textCls}`}>{protocol}{ }</span>
                <Badge className={textCls} label={enabled ? (isLegacy ? '⚠ ENABLED' : '✓ ENABLED') : '○ DISABLED'} />
            </div>
            {preferred_cipher && withDescription && (
                <div className="text-xs mt-0.5"><span className="font-[500]">Preferred:</span> {preferred_cipher}</div>
            )}
        </div>
    );
};

export default ProtocolBadge;
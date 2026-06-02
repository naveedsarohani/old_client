import DashboardCard from '../common/DashboardCard';
import DashboardCardSectionCounterBox from '../common/DashboardCardSectionCounterBox';
import DashboardCardSection from '../common/DashboardCardSection';
import CollapsibleTechDetail from '../common/CollapsibleTechDetail';
import StatusExplainer from '../common/StatusExplainer';
import StatusRow from '../common/StatusRow';
import Badge from '../common/Badge';
import { HIGH_SEVERITY_HEADERS } from '../../utils/webScanUtils';

/**
 * SecurityHeadersCard
 *
 * Column 1 — Security Headers
 * Renders the HTTP security header audit: a status explainer at the top,
 * a quick StatusRow per header, then a CollapsibleTechDetail with full advice.
 *
 * Props
 * ─────
 * headers         {Array}  — from transformHeaders() in webScanUtils.js
 * headersMissing  {number}
 * headersOk       {number}
 * securityHeaders {object|null} — raw API 05 response
 * isLoading {boolean}      — drives DashboardCard overlay
 * errorMsg   {string|null}  — error message if fetch failed
 */
const SecurityHeadersCard = ({
    headers,
    headersMissing,
    headersOk,
    securityHeaders,
    isLoading,
    errorMsg,
    className = '',
}) => (
    <DashboardCard
        title="Security Headers"
        subtitle={securityHeaders
            ? `${securityHeaders.missing_count || 0} missing · scanned on ${securityHeaders.domain}`
            : 'HTTP response header audit'}
        label={
            headers.filter((h) => !h.ok && HIGH_SEVERITY_HEADERS.includes(h.name)).length > 0 ? 'High'
            : headersMissing > 0 ? 'Medium'
            : headers.length > 0 ? 'Safe'
            : 'Pending'
        }
        infoText="HTTP security headers are directives sent by your server to the browser. Missing headers expose users to XSS, clickjacking, and MIME-sniffing attacks."
        className={`target-headers-card ${className}`}
        isLoading={isLoading}
    >
        {errorMsg ? (
            <p className="text-xs text-critical py-2">{errorMsg}</p>
        ) : headers.length === 0 ? (
            <p className="text-xs text-success py-2">All scanned headers are present.</p>
        ) : (
            <>
                <StatusExplainer
                    status={`${headersMissing} of ${headers.length} scanned security headers are missing`}
                    impact={
                        headers.filter((h) => !h.ok).map((h) => h.name).join(', ')
                        + ' — configure these to block common web attacks.'
                    }
                    nextStep="Add the missing headers at the server/CDN level (Nginx, Cloudflare, etc.)."
                    urgent={headers.some((h) => !h.ok && HIGH_SEVERITY_HEADERS.includes(h.name))}
                />
                <div className="mt-2 space-y-0.5">
                    {headers.map((h, i) => (
                        <StatusRow key={i} label={h.name} ok={h.ok} warn={h.warn} />
                    ))}
                </div>
            </>
        )}

        <CollapsibleTechDetail label="Header Details">
            {headers.length > 0 && (
                <>
                    <DashboardCardSectionCounterBox boxes={{ 'Present': headersOk, 'Missing': headersMissing }} />
                    <DashboardCardSection title="Header Breakdown">
                        {headers.map((h, i) => (
                            <div key={i} className="flex justify-between items-start py-1.5 border-b border-gray-100 last:border-0 gap-2">
                                <div>
                                    <p className="text-xs font-semibold text-gray-700 m-0">{h.name}</p>
                                    <p className="text-[11px] text-gray-400 m-0 leading-relaxed">{h.description}</p>
                                </div>
                                <Badge label={h.ok ? 'Present' : 'Missing'} className={h.ok ? 'safe' : 'critical'} />
                            </div>
                        ))}
                    </DashboardCardSection>
                </>
            )}
        </CollapsibleTechDetail>
    </DashboardCard>
);

export default SecurityHeadersCard;

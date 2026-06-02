import { useState } from 'react';
import SidePanel from '../common/SidePanel';
import Badge from '../common/Badge';
import { AlertTriIcon, ShieldIcon, InfoIcon, LockIcon, ServerIcon } from '../common/Icons';

const CRIT_BADGE = {
    critical: 'critical',
    high:     'high',
    medium:   'medium',
    low:      'safe',
};

const CRIT_ICON_STYLES = {
    critical: 'bg-critical-secondary text-critical',
    high:     'bg-high-secondary text-high',
    medium:   'bg-medium-secondary text-medium',
    low:      'bg-low-secondary text-low',
};

const TYPE_INFO = {
    authentication: {
        description: 'Authentication endpoints control user identity and access to the application. These paths handle login, logout, password resets, and session management — making them prime targets for credential stuffing, brute-force, and session hijacking attacks.',
        risk: 'Ensure brute-force protection, MFA enforcement, account lockout policies, and secure cookie attributes (HttpOnly, Secure, SameSite) are configured.',
    },
    administrative: {
        description: 'Administrative interfaces grant privileged access to system configuration, user management, and internal operations. Exposed admin panels are among the most exploited attack surfaces, enabling full system compromise if breached.',
        risk: 'Restrict access to trusted IP ranges. Enforce MFA for all admin accounts and audit every privileged action via logging.',
    },
    financial_transactions: {
        description: 'Payment and billing endpoints handle sensitive financial data and transaction flows. Vulnerabilities here can lead to financial fraud, data theft (PCI-DSS scope), and regulatory penalties.',
        risk: 'Verify PCI-DSS compliance, enforce HTTPS everywhere, validate all transaction parameters server-side, and monitor for unusual payment activity.',
    },
    api_exposure: {
        description: 'API endpoints are the backbone of application functionality and data exchange. Exposed or undocumented APIs (shadow APIs) can leak sensitive data and bypass frontend security controls.',
        risk: 'Enforce API authentication and rate limiting, disable API documentation in production, and inventory all active endpoints.',
    },
    file_handling: {
        description: 'File upload and download endpoints can be vectors for malicious file injection, path traversal, and unauthorized data exfiltration if not properly secured.',
        risk: 'Validate file types and sizes server-side, scan uploaded files for malware, and store files outside the web root with restricted access.',
    },
    development_debug: {
        description: 'Debug and development endpoints expose internal application state, stack traces, and diagnostic information. These should never be accessible in production environments.',
        risk: 'Disable all debug endpoints in production. Review server configuration to ensure no staging or dev routes are publicly reachable.',
    },
    ci_cd: {
        description: 'CI/CD and deployment endpoints provide control over the software build and release pipeline. Access to these can enable supply chain attacks, backdoor injection, or unauthorized code deployments.',
        risk: 'Restrict CI/CD access behind VPN or IP allowlists. Enforce pipeline security policies and audit all deployment triggers.',
    },
    cms: {
        description: 'Content Management System endpoints (WordPress, Drupal, etc.) have well-known attack patterns due to widespread use. Default paths and known vulnerabilities are frequently scanned by automated attackers.',
        risk: 'Keep CMS and plugins up to date, rename or restrict default admin paths, and enforce strong authentication for CMS access.',
    },
    remote_access: {
        description: 'Remote access endpoints (VPN, SSH, RDP, bastion hosts) provide direct network-level access. Exposure of these services significantly increases the attack surface for lateral movement.',
        risk: 'Restrict remote access ports to specific IP ranges. Enforce certificate-based authentication and disable password authentication where possible.',
    },
    database: {
        description: 'Exposed database management endpoints (phpMyAdmin, MongoDB Express, etc.) allow direct database access. These are critical targets that can lead to complete data exfiltration or destruction.',
        risk: 'Database management interfaces must never be publicly accessible. Enforce firewall rules to restrict to internal networks only.',
    },
    user_management: {
        description: 'User management endpoints handle account creation, role assignment, and profile data. Insufficient access controls here can allow privilege escalation or mass data harvesting.',
        risk: 'Enforce authorization checks on every user management action. Validate all input and log all account modifications.',
    },
    reporting: {
        description: 'Reporting and analytics endpoints often expose aggregated business data and user information. Poorly secured reports can leak confidential metrics and PII.',
        risk: 'Enforce role-based access control on all reports. Avoid including raw PII in report exports and audit report access logs.',
    },
    monitoring: {
        description: 'Monitoring and observability endpoints (health checks, metrics, APM dashboards) can expose internal system architecture and performance data useful for reconnaissance.',
        risk: 'Restrict monitoring endpoints to internal network access only. Avoid exposing detailed system metrics publicly.',
    },
    cloud_storage: {
        description: 'Cloud storage endpoints manage file and object storage (S3, GCS, Azure Blob). Misconfigured permissions can result in large-scale data exposure or unauthorized writes.',
        risk: 'Audit bucket/container permissions regularly. Enforce least-privilege IAM policies and enable access logging.',
    },
    notifications: {
        description: 'Notification service endpoints can be abused for phishing distribution, spam, or triggering unauthorized communications if improperly authenticated.',
        risk: 'Authenticate all notification trigger requests. Implement rate limiting and monitor for unusual send volumes.',
    },
    search: {
        description: 'Search endpoints can be exploited for information disclosure if they index sensitive data, or used for injection attacks (LDAP, NoSQL, full-text search injection).',
        risk: 'Sanitize all search inputs, restrict indexed content to non-sensitive data, and enforce authentication for internal search features.',
    },
    social_login: {
        description: 'OAuth and social login endpoints handle third-party identity federation. Misimplementation of OAuth flows can allow account takeover or token leakage.',
        risk: 'Validate redirect URIs strictly, use PKCE for OAuth flows, and verify tokens server-side with the identity provider.',
    },
    session_management: {
        description: 'Session management endpoints handle token issuance, refresh, and revocation. Flaws here can enable session hijacking, token theft, or persistent unauthorized access.',
        risk: 'Enforce short token lifetimes, implement token rotation on refresh, and provide a secure session revocation mechanism.',
    },
};

const DEFAULT_TYPE_INFO = {
    description: 'This endpoint was detected as a high-value application path based on its URL pattern. It may handle sensitive operations or expose critical functionality.',
    risk: 'Review this endpoint for proper authentication, authorization, input validation, and transport security (HTTPS).',
};

function CriticalFunctionalitySidePanel({ item, onClose }) {
    const [copied, setCopied] = useState(false);

    if (!item) return null;

    const { label, type, criticality, url, keyword } = item;
    const critKey = criticality?.toLowerCase();
    const iconStyle = CRIT_ICON_STYLES[critKey] ?? CRIT_ICON_STYLES.medium;
    const isSevere = ['critical', 'high'].includes(critKey);
    const typeInfo = TYPE_INFO[type] ?? DEFAULT_TYPE_INFO;
    const typeLabel = type?.replace(/_/g, ' ');

    const handleCopy = () => {
        navigator.clipboard.writeText(url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    return (
        <SidePanel
            title="Critical Functionality"
            subtitle={label}
            onClose={onClose}
        >
            <div className="p-4 space-y-5">

                {/* Header card */}
                <div className="bg-slate-50 rounded-xl p-4 border border-gray-100">
                    <div className="flex items-center gap-3 mb-4">
                        <div className={`p-2 rounded-lg ${iconStyle}`}>
                            {isSevere ? <AlertTriIcon /> : <ShieldIcon />}
                        </div>
                        <div>
                            <div className="text-[14px] font-bold text-gray-900">{label}</div>
                            <div className="text-[11px] text-gray-500 font-medium capitalize mt-0.5">{typeLabel}</div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                            <span className="text-[12px] text-gray-500">Criticality</span>
                            <Badge label={criticality} className={CRIT_BADGE[critKey] ?? 'info'} />
                        </div>
                        <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                            <span className="text-[12px] text-gray-500">Category</span>
                            <span className="text-[11px] font-semibold text-gray-700 capitalize">{typeLabel}</span>
                        </div>
                        <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-gray-100">
                            <span className="text-[12px] text-gray-500">Matched Keyword</span>
                            <span className="text-[11px] font-mono font-semibold text-primary">{keyword}</span>
                        </div>
                    </div>
                </div>

                {/* Endpoint URL */}
                <div>
                    <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                        <ServerIcon /> Detected Endpoint
                    </h3>
                    <div className="bg-gray-900 rounded-lg p-3 flex items-start justify-between gap-2">
                        <span className="text-[11px] font-mono text-green-400 break-all leading-relaxed flex-1">
                            {url}
                        </span>
                        <button
                            onClick={handleCopy}
                            className="flex-shrink-0 text-[10px] font-semibold px-2 py-1 rounded bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors mt-0.5"
                        >
                            {copied ? 'Copied!' : 'Copy'}
                        </button>
                    </div>
                </div>

                {/* Description */}
                <div>
                    <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                        <InfoIcon size={14} /> Why This Matters
                    </h3>
                    <div className="bg-white border border-gray-100 rounded-lg p-3">
                        <p className="text-[13px] text-gray-700 leading-relaxed m-0">{typeInfo.description}</p>
                    </div>
                </div>

                {/* Risk / Recommendation */}
                <div>
                    <h3 className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                        <LockIcon /> Security Recommendation
                    </h3>
                    <div className="bg-success-secondary border border-success/20 rounded-lg p-3">
                        <p className="text-[12px] text-success leading-relaxed m-0">{typeInfo.risk}</p>
                    </div>
                </div>

            </div>

            <SidePanel.Footer>
                <button
                    className="flex-1 p-[9px_6px] bg-gray-100 text-gray-700 rounded-lg text-[12px] font-bold hover:bg-gray-200 transition-colors"
                    onClick={onClose}
                >
                    Close
                </button>
            </SidePanel.Footer>
        </SidePanel>
    );
}

export default CriticalFunctionalitySidePanel;

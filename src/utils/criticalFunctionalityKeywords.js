/**
 * criticalFunctionalityKeywords.js
 *
 * Curated keyword map for detecting critical application functionality from
 * passively-discovered URLs. Each entry defines a URL path keyword, its
 * functional type, criticality level, and a human-readable label.
 *
 * Detection strategy: case-insensitive substring match on the full URL.
 * Multiple matches per URL are allowed; deduplication is by label.
 */

export const CRITICAL_FUNCTIONALITY_KEYWORDS = [
    // ── Authentication ──────────────────────────────────────────────────────
    { keyword: '/login',           type: 'authentication',     criticality: 'high',     label: 'Login Page' },
    { keyword: '/signin',          type: 'authentication',     criticality: 'high',     label: 'Sign In' },
    { keyword: '/sign-in',         type: 'authentication',     criticality: 'high',     label: 'Sign In' },
    { keyword: '/auth',            type: 'authentication',     criticality: 'high',     label: 'Authentication' },
    { keyword: '/authenticate',    type: 'authentication',     criticality: 'high',     label: 'Authentication Endpoint' },
    { keyword: '/sso',             type: 'authentication',     criticality: 'high',     label: 'Single Sign-On' },
    { keyword: '/oauth',           type: 'authentication',     criticality: 'high',     label: 'OAuth Endpoint' },
    { keyword: '/oauth2',          type: 'authentication',     criticality: 'high',     label: 'OAuth2 Endpoint' },
    { keyword: '/token',           type: 'authentication',     criticality: 'high',     label: 'Token Endpoint' },
    { keyword: '/refresh-token',   type: 'authentication',     criticality: 'high',     label: 'Refresh Token' },
    { keyword: '/callback',        type: 'authentication',     criticality: 'medium',   label: 'Auth Callback' },
    { keyword: '/mfa',             type: 'authentication',     criticality: 'high',     label: 'Multi-Factor Authentication' },
    { keyword: '/2fa',             type: 'authentication',     criticality: 'high',     label: 'Two-Factor Authentication' },
    { keyword: '/otp',             type: 'authentication',     criticality: 'high',     label: 'OTP Flow' },
    { keyword: '/verify',          type: 'authentication',     criticality: 'medium',   label: 'Verification' },
    { keyword: '/verification',    type: 'authentication',     criticality: 'medium',   label: 'Verification Flow' },
    { keyword: '/password',        type: 'authentication',     criticality: 'high',     label: 'Password Functionality' },
    { keyword: '/reset-password',  type: 'authentication',     criticality: 'high',     label: 'Password Reset' },
    { keyword: '/forgot-password', type: 'authentication',     criticality: 'high',     label: 'Forgot Password' },
    { keyword: '/change-password', type: 'authentication',     criticality: 'high',     label: 'Change Password' },
    { keyword: '/logout',          type: 'authentication',     criticality: 'medium',   label: 'Logout' },

    // ── Administrative ──────────────────────────────────────────────────────
    { keyword: '/admin',           type: 'administrative',     criticality: 'critical', label: 'Admin Portal' },
    { keyword: '/administrator',   type: 'administrative',     criticality: 'critical', label: 'Administrator Portal' },
    { keyword: '/admin-panel',     type: 'administrative',     criticality: 'critical', label: 'Admin Panel' },
    { keyword: '/adminportal',     type: 'administrative',     criticality: 'critical', label: 'Admin Portal' },
    { keyword: '/dashboard',       type: 'administrative',     criticality: 'high',     label: 'Dashboard' },
    { keyword: '/controlpanel',    type: 'administrative',     criticality: 'critical', label: 'Control Panel' },
    { keyword: '/cpanel',          type: 'administrative',     criticality: 'critical', label: 'cPanel' },
    { keyword: '/manage',          type: 'administrative',     criticality: 'high',     label: 'Management Interface' },
    { keyword: '/management',      type: 'administrative',     criticality: 'high',     label: 'Management Interface' },
    { keyword: '/console',         type: 'administrative',     criticality: 'high',     label: 'Console' },
    { keyword: '/superadmin',      type: 'administrative',     criticality: 'critical', label: 'Super Admin' },
    { keyword: '/root',            type: 'administrative',     criticality: 'critical', label: 'Root/Admin Functionality' },
    { keyword: '/settings',        type: 'administrative',     criticality: 'medium',   label: 'Settings' },
    { keyword: '/config',          type: 'administrative',     criticality: 'high',     label: 'Configuration' },
    { keyword: '/configuration',   type: 'administrative',     criticality: 'high',     label: 'Configuration' },
    { keyword: '/system',          type: 'administrative',     criticality: 'high',     label: 'System Management' },
    { keyword: '/backend',         type: 'administrative',     criticality: 'high',     label: 'Backend Portal' },
    { keyword: '/staff',           type: 'administrative',     criticality: 'high',     label: 'Staff Portal' },
    { keyword: '/employee',        type: 'administrative',     criticality: 'medium',   label: 'Employee Portal' },
    { keyword: '/internal',        type: 'administrative',     criticality: 'high',     label: 'Internal Functionality' },

    // ── Portal / Account ────────────────────────────────────────────────────
    { keyword: '/portal',          type: 'portal',             criticality: 'high',     label: 'Portal' },
    { keyword: '/customer',        type: 'portal',             criticality: 'high',     label: 'Customer Portal' },
    { keyword: '/client',          type: 'portal',             criticality: 'high',     label: 'Client Portal' },
    { keyword: '/member',          type: 'portal',             criticality: 'high',     label: 'Member Portal' },
    { keyword: '/user',            type: 'portal',             criticality: 'medium',   label: 'User Area' },
    { keyword: '/account',         type: 'account',            criticality: 'high',     label: 'Account Area' },
    { keyword: '/my-account',      type: 'account',            criticality: 'high',     label: 'My Account' },
    { keyword: '/profile',         type: 'account',            criticality: 'medium',   label: 'Profile Management' },
    { keyword: '/preferences',     type: 'account',            criticality: 'medium',   label: 'User Preferences' },
    { keyword: '/subscription',    type: 'account',            criticality: 'high',     label: 'Subscription Management' },

    // ── Billing / Payment ───────────────────────────────────────────────────
    { keyword: '/billing',         type: 'billing',            criticality: 'critical', label: 'Billing' },
    { keyword: '/invoice',         type: 'billing',            criticality: 'high',     label: 'Invoices' },
    { keyword: '/payment',         type: 'payment',            criticality: 'critical', label: 'Payment' },
    { keyword: '/payments',        type: 'payment',            criticality: 'critical', label: 'Payments' },
    { keyword: '/checkout',        type: 'payment',            criticality: 'critical', label: 'Checkout' },
    { keyword: '/cart',            type: 'payment',            criticality: 'high',     label: 'Shopping Cart' },
    { keyword: '/order',           type: 'payment',            criticality: 'high',     label: 'Order Functionality' },
    { keyword: '/orders',          type: 'payment',            criticality: 'high',     label: 'Orders' },
    { keyword: '/transaction',     type: 'payment',            criticality: 'critical', label: 'Transaction Functionality' },
    { keyword: '/transactions',    type: 'payment',            criticality: 'critical', label: 'Transactions' },
    { keyword: '/pay',             type: 'payment',            criticality: 'critical', label: 'Payment Endpoint' },
    { keyword: '/wallet',          type: 'payment',            criticality: 'high',     label: 'Wallet' },
    { keyword: '/refund',          type: 'payment',            criticality: 'high',     label: 'Refund Functionality' },
    { keyword: '/donate',          type: 'payment',            criticality: 'critical', label: 'Donation Functionality' },
    { keyword: '/donation',        type: 'payment',            criticality: 'critical', label: 'Donation Functionality' },

    // ── Financial ───────────────────────────────────────────────────────────
    { keyword: '/bank',            type: 'financial',          criticality: 'critical', label: 'Banking Functionality' },
    { keyword: '/statement',       type: 'financial',          criticality: 'high',     label: 'Statements' },
    { keyword: '/payout',          type: 'financial',          criticality: 'critical', label: 'Payout Functionality' },
    { keyword: '/withdraw',        type: 'financial',          criticality: 'critical', label: 'Withdrawal Functionality' },
    { keyword: '/deposit',         type: 'financial',          criticality: 'critical', label: 'Deposit Functionality' },
    { keyword: '/remit',           type: 'financial',          criticality: 'critical', label: 'Remittance Functionality' },
    { keyword: '/transfer',        type: 'financial',          criticality: 'critical', label: 'Transfer Functionality' },
    { keyword: '/beneficiary',     type: 'financial',          criticality: 'high',     label: 'Beneficiary Management' },
    { keyword: '/card',            type: 'financial',          criticality: 'critical', label: 'Card Functionality' },
    { keyword: '/cards',           type: 'financial',          criticality: 'critical', label: 'Card Management' },
    { keyword: '/credit-card',     type: 'financial',          criticality: 'critical', label: 'Credit Card Functionality' },
    { keyword: '/debit-card',      type: 'financial',          criticality: 'critical', label: 'Debit Card Functionality' },

    // ── API ─────────────────────────────────────────────────────────────────
    { keyword: '/api',             type: 'api',                criticality: 'high',     label: 'API' },
    { keyword: '/v1/',             type: 'api',                criticality: 'medium',   label: 'API Version 1' },
    { keyword: '/v2/',             type: 'api',                criticality: 'medium',   label: 'API Version 2' },
    { keyword: '/graphql',         type: 'api',                criticality: 'high',     label: 'GraphQL Endpoint' },
    { keyword: '/swagger',         type: 'api',                criticality: 'high',     label: 'Swagger UI' },
    { keyword: '/openapi',         type: 'api',                criticality: 'high',     label: 'OpenAPI Endpoint' },
    { keyword: '/docs',            type: 'api',                criticality: 'medium',   label: 'Documentation' },
    { keyword: '/api-docs',        type: 'api',                criticality: 'high',     label: 'API Documentation' },
    { keyword: '/redoc',           type: 'api',                criticality: 'medium',   label: 'ReDoc Documentation' },
    { keyword: '/webhook',         type: 'api',                criticality: 'high',     label: 'Webhook Endpoint' },
    { keyword: '/webhooks',        type: 'api',                criticality: 'high',     label: 'Webhook Endpoints' },

    // ── File Handling ───────────────────────────────────────────────────────
    { keyword: '/upload',          type: 'file_handling',      criticality: 'high',     label: 'File Upload' },
    { keyword: '/uploads',         type: 'file_handling',      criticality: 'high',     label: 'Uploads Directory' },
    { keyword: '/download',        type: 'file_handling',      criticality: 'high',     label: 'File Download' },
    { keyword: '/downloads',       type: 'file_handling',      criticality: 'medium',   label: 'Downloads Area' },
    { keyword: '/export',          type: 'data_export',        criticality: 'high',     label: 'Data Export' },
    { keyword: '/export-data',     type: 'data_export',        criticality: 'high',     label: 'Data Export' },
    { keyword: '/import',          type: 'file_handling',      criticality: 'high',     label: 'Data Import' },
    { keyword: '/attachment',      type: 'file_handling',      criticality: 'medium',   label: 'Attachment Functionality' },
    { keyword: '/attachments',     type: 'file_handling',      criticality: 'medium',   label: 'Attachments' },
    { keyword: '/media',           type: 'file_handling',      criticality: 'medium',   label: 'Media Management' },
    { keyword: '/files',           type: 'file_handling',      criticality: 'medium',   label: 'File Management' },

    // ── Registration ────────────────────────────────────────────────────────
    { keyword: '/register',        type: 'registration',       criticality: 'high',     label: 'User Registration' },
    { keyword: '/signup',          type: 'registration',       criticality: 'high',     label: 'Sign Up' },
    { keyword: '/sign-up',         type: 'registration',       criticality: 'high',     label: 'Sign Up' },
    { keyword: '/create-account',  type: 'registration',       criticality: 'high',     label: 'Create Account' },
    { keyword: '/invite',          type: 'registration',       criticality: 'medium',   label: 'Invitation Flow' },
    { keyword: '/invitation',      type: 'registration',       criticality: 'medium',   label: 'Invitation Flow' },
    { keyword: '/onboarding',      type: 'registration',       criticality: 'medium',   label: 'Onboarding' },

    // ── Support ─────────────────────────────────────────────────────────────
    { keyword: '/support',         type: 'support',            criticality: 'medium',   label: 'Support Portal' },
    { keyword: '/helpdesk',        type: 'support',            criticality: 'medium',   label: 'Helpdesk' },
    { keyword: '/ticket',          type: 'support',            criticality: 'medium',   label: 'Ticketing Functionality' },
    { keyword: '/tickets',         type: 'support',            criticality: 'medium',   label: 'Ticketing Area' },
    { keyword: '/chat',            type: 'support',            criticality: 'medium',   label: 'Chat Functionality' },
    { keyword: '/livechat',        type: 'support',            criticality: 'medium',   label: 'Live Chat' },
    { keyword: '/contact',         type: 'support',            criticality: 'low',      label: 'Contact Form' },
    { keyword: '/feedback',        type: 'support',            criticality: 'low',      label: 'Feedback Functionality' },

    // ── Business Systems ────────────────────────────────────────────────────
    { keyword: '/crm',             type: 'business_system',    criticality: 'high',     label: 'CRM' },
    { keyword: '/sales',           type: 'business_system',    criticality: 'medium',   label: 'Sales System' },
    { keyword: '/marketing',       type: 'business_system',    criticality: 'medium',   label: 'Marketing System' },
    { keyword: '/hr',              type: 'business_system',    criticality: 'high',     label: 'HR System' },
    { keyword: '/payroll',         type: 'business_system',    criticality: 'critical', label: 'Payroll Functionality' },
    { keyword: '/recruit',         type: 'business_system',    criticality: 'medium',   label: 'Recruitment Functionality' },
    { keyword: '/employee-portal', type: 'business_system',    criticality: 'high',     label: 'Employee Portal' },

    // ── Observability / Health ──────────────────────────────────────────────
    { keyword: '/health',          type: 'health_check',       criticality: 'low',      label: 'Health Check Endpoint' },
    { keyword: '/status',          type: 'health_check',       criticality: 'low',      label: 'Status Endpoint' },
    { keyword: '/ping',            type: 'health_check',       criticality: 'low',      label: 'Ping Endpoint' },
    { keyword: '/metrics',         type: 'observability',      criticality: 'medium',   label: 'Metrics Endpoint' },
    { keyword: '/prometheus',      type: 'observability',      criticality: 'medium',   label: 'Prometheus Endpoint' },
    { keyword: '/grafana',         type: 'observability',      criticality: 'high',     label: 'Grafana' },
    { keyword: '/kibana',          type: 'observability',      criticality: 'high',     label: 'Kibana' },
    { keyword: '/elasticsearch',   type: 'observability',      criticality: 'critical', label: 'Elasticsearch' },
    { keyword: '/monitor',         type: 'observability',      criticality: 'medium',   label: 'Monitoring Interface' },

    // ── Development / Debug ─────────────────────────────────────────────────
    { keyword: '/debug',           type: 'development',        criticality: 'high',     label: 'Debug Functionality' },
    { keyword: '/test',            type: 'development',        criticality: 'medium',   label: 'Test Functionality' },
    { keyword: '/staging',         type: 'development',        criticality: 'high',     label: 'Staging Environment' },
    { keyword: '/dev',             type: 'development',        criticality: 'high',     label: 'Development Environment' },
    { keyword: '/sandbox',         type: 'development',        criticality: 'medium',   label: 'Sandbox Environment' },
    { keyword: '/beta',            type: 'development',        criticality: 'medium',   label: 'Beta Environment' },
    { keyword: '/uat',             type: 'development',        criticality: 'high',     label: 'UAT Environment' },
    { keyword: '/qa',              type: 'development',        criticality: 'medium',   label: 'QA Environment' },
    { keyword: '/phpinfo',         type: 'development',        criticality: 'critical', label: 'PHP Info Exposure' },
    { keyword: '/actuator',        type: 'development',        criticality: 'high',     label: 'Actuator Endpoint' },

    // ── CI/CD ───────────────────────────────────────────────────────────────
    { keyword: '/jenkins',         type: 'ci_cd',              criticality: 'critical', label: 'Jenkins' },
    { keyword: '/gitlab',          type: 'ci_cd',              criticality: 'high',     label: 'GitLab' },
    { keyword: '/github',          type: 'ci_cd',              criticality: 'medium',   label: 'GitHub-Related Functionality' },
    { keyword: '/build',           type: 'ci_cd',              criticality: 'medium',   label: 'Build Functionality' },
    { keyword: '/deploy',          type: 'ci_cd',              criticality: 'high',     label: 'Deployment Functionality' },
    { keyword: '/pipeline',        type: 'ci_cd',              criticality: 'high',     label: 'Pipeline Functionality' },

    // ── Backup / Restore ────────────────────────────────────────────────────
    { keyword: '/backup',          type: 'backup',             criticality: 'critical', label: 'Backup Functionality' },
    { keyword: '/backups',         type: 'backup',             criticality: 'critical', label: 'Backups' },
    { keyword: '/restore',         type: 'backup',             criticality: 'critical', label: 'Restore Functionality' },
    { keyword: '/archive',         type: 'backup',             criticality: 'medium',   label: 'Archive' },

    // ── Cloud Storage ───────────────────────────────────────────────────────
    { keyword: '/s3',              type: 'cloud_storage',      criticality: 'high',     label: 'S3-Related Path' },
    { keyword: '/bucket',          type: 'cloud_storage',      criticality: 'high',     label: 'Bucket Access' },
    { keyword: '/storage',         type: 'cloud_storage',      criticality: 'high',     label: 'Storage Functionality' },
    { keyword: '/blob',            type: 'cloud_storage',      criticality: 'high',     label: 'Blob Storage' },
    { keyword: '/container',       type: 'cloud_storage',      criticality: 'medium',   label: 'Container Functionality' },

    // ── Search / Query ──────────────────────────────────────────────────────
    { keyword: '/search',          type: 'search',             criticality: 'low',      label: 'Search Functionality' },
    { keyword: '/query',           type: 'search',             criticality: 'medium',   label: 'Query Functionality' },

    // ── Session / Identity ──────────────────────────────────────────────────
    { keyword: '/session',         type: 'session_management', criticality: 'high',     label: 'Session Management' },
    { keyword: '/sessions',        type: 'session_management', criticality: 'high',     label: 'Sessions' },
    { keyword: '/consent',         type: 'identity',           criticality: 'medium',   label: 'Consent Functionality' },
    { keyword: '/identity',        type: 'identity',           criticality: 'high',     label: 'Identity Functionality' },
    { keyword: '/access',          type: 'identity',           criticality: 'medium',   label: 'Access Functionality' },
    { keyword: '/permissions',     type: 'identity',           criticality: 'high',     label: 'Permissions Management' },
    { keyword: '/roles',           type: 'identity',           criticality: 'high',     label: 'Role Management' },

    // ── Reporting / Analytics ───────────────────────────────────────────────
    { keyword: '/reports',         type: 'reporting',          criticality: 'medium',   label: 'Reporting' },
    { keyword: '/report',          type: 'reporting',          criticality: 'medium',   label: 'Report' },
    { keyword: '/analytics',       type: 'analytics',          criticality: 'medium',   label: 'Analytics' },
    { keyword: '/insights',        type: 'analytics',          criticality: 'medium',   label: 'Insights' },

    // ── Email ───────────────────────────────────────────────────────────────
    { keyword: '/webmail',         type: 'email',              criticality: 'high',     label: 'Webmail' },
    { keyword: '/mail',            type: 'email',              criticality: 'medium',   label: 'Mail Functionality' },
    { keyword: '/inbox',           type: 'email',              criticality: 'high',     label: 'Inbox' },
    { keyword: '/compose',         type: 'email',              criticality: 'medium',   label: 'Compose Mail' },

    // ── Remote Access / Infrastructure ─────────────────────────────────────
    { keyword: '/dns',             type: 'infrastructure',     criticality: 'medium',   label: 'DNS Management' },
    { keyword: '/vpn',             type: 'remote_access',      criticality: 'critical', label: 'VPN Portal' },
    { keyword: '/rdp',             type: 'remote_access',      criticality: 'critical', label: 'RDP Functionality' },
    { keyword: '/ssh',             type: 'remote_access',      criticality: 'critical', label: 'SSH Functionality' },
    { keyword: '/remote',          type: 'remote_access',      criticality: 'high',     label: 'Remote Access' },
    { keyword: '/bastion',         type: 'remote_access',      criticality: 'critical', label: 'Bastion Access' },

    // ── Database ────────────────────────────────────────────────────────────
    { keyword: '/db',              type: 'database',           criticality: 'high',     label: 'Database Functionality' },
    { keyword: '/database',        type: 'database',           criticality: 'high',     label: 'Database Functionality' },
    { keyword: '/sql',             type: 'database',           criticality: 'high',     label: 'SQL Functionality' },
    { keyword: '/mongo',           type: 'database',           criticality: 'high',     label: 'MongoDB-Related Functionality' },
    { keyword: '/redis',           type: 'database',           criticality: 'high',     label: 'Redis-Related Functionality' },

    // ── Content Management ──────────────────────────────────────────────────
    { keyword: '/cms',             type: 'content_management', criticality: 'medium',   label: 'CMS' },
    { keyword: '/wp-admin',        type: 'content_management', criticality: 'critical', label: 'WordPress Admin' },
    { keyword: '/wp-login',        type: 'content_management', criticality: 'critical', label: 'WordPress Login' },
    { keyword: '/xmlrpc',          type: 'content_management', criticality: 'critical', label: 'WordPress XML-RPC' },
    { keyword: '/wp-json',         type: 'content_management', criticality: 'high',     label: 'WordPress REST API' },
    { keyword: '/typo3',           type: 'content_management', criticality: 'high',     label: 'TYPO3 CMS' },
    { keyword: '/joomla',          type: 'content_management', criticality: 'high',     label: 'Joomla CMS' },
    { keyword: '/drupal',          type: 'content_management', criticality: 'high',     label: 'Drupal CMS' },
    { keyword: '/ghost',           type: 'content_management', criticality: 'medium',   label: 'Ghost CMS' },
    { keyword: '/magento',         type: 'content_management', criticality: 'high',     label: 'Magento Admin' },
];

// Criticality sort weight
const CRIT_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

/**
 * Scan both active and passive discovered URLs for critical functionality keywords.
 * Returns a deduplicated array sorted by criticality (critical → low).
 *
 * @param {object|null} contentActive  - Redux state.webScan.contentActive
 * @param {object|null} contentPassive - Redux state.webScan.contentPassive
 * @returns {Array} Matched functionality objects: { label, type, criticality, url, keyword }
 */
export const detectCriticalFunctionality = (contentActive, contentPassive, realDomain = '') => {
    const raw = [
        ...(contentActive?.urls  || []),
        ...(contentPassive?.urls || []),
    ];

    // Replace any placeholder 'example.com' hostname with the actual scanned domain
    const urls = realDomain
        ? raw.map(u => {
            try {
                const parsed = new URL(u);
                if (parsed.hostname === 'example.com') {
                    parsed.hostname = realDomain.replace(/^https?:\/\//, '').split('/')[0];
                    return parsed.toString();
                }
            } catch { /* relative path — use as-is */ }
            return u;
        })
        : raw;

    const found = [];
    const seen = new Set();

    for (const url of urls) {
        const urlLower = url.toLowerCase();
        for (const { keyword, type, criticality, label } of CRITICAL_FUNCTIONALITY_KEYWORDS) {
            if (urlLower.includes(keyword) && !seen.has(label)) {
                seen.add(label);
                found.push({ label, type, criticality, url, keyword });
            }
        }
    }

    return found.sort(
        (a, b) => (CRIT_ORDER[a.criticality] ?? 4) - (CRIT_ORDER[b.criticality] ?? 4)
    );
};

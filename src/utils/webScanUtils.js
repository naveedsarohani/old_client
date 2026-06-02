/**
 * webScanUtils.js
 *
 * All constants, helper functions, data-transformation utilities
 * and the GuardianGaze Web Risk Scorer for the Application Security module.
 *
 * Components must NEVER contain business logic — they import from here.
 */

// ─── Severity sort order ──────────────────────────────────────────────────────

export const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

// ─── Security Header Classification ──────────────────────────────────────────

export const HIGH_SEVERITY_HEADERS = [
    'Content-Security-Policy',
    'Strict-Transport-Security',
    'X-Frame-Options',
];

export const MEDIUM_SEVERITY_HEADERS = [
    'X-Content-Type-Options',
    'Referrer-Policy',
    'X-Permitted-Cross-Domain-Policies',
    'Permissions-Policy',
];

// ─── GuardianGaze Web Scorer — constants ──────────────────────────────────────

export const GG_WEIGHTS = {
    attack_surface:         20,
    security_hardening:     25,
    dependency_integrity:   10,
    technology_exposure:    10,
    vulnerability_exposure: 35,
};

export const GG_HEADER_WEIGHTS = {
    'Strict-Transport-Security': 8,
    'X-Content-Type-Options':    6,
    'X-Frame-Options':           6,
    'Permissions-Policy':        5,
};

export const GG_CVE_WEIGHTS = { CRITICAL: 8, HIGH: 5, MEDIUM: 2, LOW: 0.5 };

export const GG_CMS    = ['wordpress','joomla','drupal','ghost','magento','shopify','woocommerce','opencart','prestashop'];
export const GG_SERVER = ['php','apache','apache tomcat','tomcat','nginx','iis','laravel','django','flask','express','node.js','ruby on rails','spring','asp.net','java','wordpress'];
export const GG_ADMIN  = ['cpanel','phpmyadmin','plesk','webmin','directadmin'];

// ─── Sensitive Path patterns ──────────────────────────────────────────────────

export const SENSITIVE_PATH_PATTERNS = [
    { regex: /\.env($|\?)/i,         type: 'Sensitive File',  risk: 'Critical', description: 'Environment configuration file publicly accessible — may expose API keys and credentials.' },
    { regex: /\.git(\/|$|\?)/i,      type: 'Version Control', risk: 'Critical', description: 'Git repository accessible — source code may be reconstructable.' },
    { regex: /\/wp-admin\//i,        type: 'Admin Panel',     risk: 'High',     description: 'WordPress admin panel exposed to the public internet.' },
    { regex: /\/phpmyadmin/i,        type: 'DB Admin',        risk: 'High',     description: 'Database administration tool exposed to the public internet.' },
    { regex: /\/(swagger|api-docs)/i,type: 'API Docs',        risk: 'Medium',   description: 'Full API documentation exposed publicly.' },
    { regex: /\.(bak|backup|old|sql)$/i, type: 'Backup File', risk: 'High',    description: 'Backup file exposed in web root.' },
    { regex: /robots\.txt$/i,        type: 'Disclosure',      risk: 'Low',      description: 'robots.txt reveals site structure and restricted paths.' },
    { regex: /sitemap\.xml$/i,       type: 'Disclosure',      risk: 'Low',      description: 'Sitemap reveals the full page structure of the domain.' },
    { regex: /security\.txt$/i,      type: 'Security Policy', risk: 'Low',      description: 'security.txt discloses contact information for vulnerability reporting.' },
];

// ─── API Interface patterns ───────────────────────────────────────────────────

export const API_INTERFACE_PATTERNS = [
    { regex: /\/graphql/i,                     name: 'GraphQL API',        risk: 'Medium', status: 'Discovered' },
    { regex: /\/(swagger|api-docs)/i,          name: 'API Documentation',  risk: 'Medium', status: 'Exposed'    },
    { regex: /\/api\//i,                       name: 'REST API Endpoints', risk: 'Medium', status: 'Discovered' },
    { regex: /openid-configuration/i,          name: 'OpenID Connect',     risk: 'Low',    status: 'Present'    },
    { regex: /security\.txt$/i,               name: 'Security.txt',       risk: 'Low',    status: 'Present'    },
    { regex: /feed\.(xml|rss|atom)|feeds\//i, name: 'RSS / Atom Feed',    risk: 'Low',    status: 'Present'    },
    { regex: /\.well-known\/ai-plugin/i,      name: 'AI Plugin Manifest', risk: 'Low',    status: 'Present'    },
    { regex: /\.well-known\/assetlinks/i,     name: 'Asset Links',        risk: 'Low',    status: 'Present'    },
];

// Posture header names (used for the Security Posture card)
export const POSTURE_HEADER_NAMES = [
    'Content-Security-Policy',
    'Strict-Transport-Security',
    'X-Frame-Options',
    'X-Content-Type-Options',
    'X-Permitted-Cross-Domain-Policies',
];

// ─── Pure helper functions ────────────────────────────────────────────────────

/**
 * Map a risk level label to a Tailwind severity key.
 * Used for InsightBanner severity prop.
 */
export const ggRiskToSev = (riskLevel) =>
    ({ Low: 'low', Moderate: 'medium', Elevated: 'high', High: 'high', Critical: 'critical' }[riskLevel] ?? 'medium');

/**
 * Map a numeric score (0–100) to a GuardianGaze risk level label.
 */
export const ggRiskLevel = (score) =>
    score <= 20 ? 'Low' : score <= 40 ? 'Moderate' : score <= 60 ? 'Elevated' : score <= 80 ? 'High' : 'Critical';

/**
 * Determine header severity given its name and status string from API.
 */
export const getHeaderSeverity = (name, status) => {
    if (status === 'present') return 'safe';
    if (HIGH_SEVERITY_HEADERS.includes(name)) return 'high';
    if (MEDIUM_SEVERITY_HEADERS.includes(name)) return 'medium';
    return 'low';
};

/**
 * Infer a risk level from an HTTP status code returned during liveness probing.
 */
export const computeSubdomainRisk = (httpStatus) => {
    if (!httpStatus) return 'Unknown';
    if (httpStatus >= 500) return 'High';
    if ([401, 403].includes(httpStatus)) return 'Medium';
    if (httpStatus === 404) return 'Low';
    if (httpStatus === 200) return 'Low';
    if ([301, 302, 307, 308].includes(httpStatus)) return 'Low';
    return 'Low';
};

/**
 * Guess a human-readable service type from a subdomain hostname.
 */
export const guessSubdomainType = (subdomain) => {
    if (/mail\.|email\./i.test(subdomain))       return 'Mail Server';
    if (/blog\./i.test(subdomain))               return 'Blog';
    if (/api\./i.test(subdomain))                return 'API Gateway';
    if (/www\./i.test(subdomain))                return 'Main Website';
    if (/portal\./i.test(subdomain))             return 'Customer Portal';
    if (/dev\.|staging\.|test\./i.test(subdomain)) return 'Development';
    if (/admin\./i.test(subdomain))              return 'Admin Portal';
    if (/cdn\./i.test(subdomain))                return 'CDN';
    if (/xss\.|test\./i.test(subdomain))         return 'Test Environment';
    return 'Subdomain';
};

/**
 * Build a plain-language description for a subdomain row based on its liveness status.
 */
export const buildSubdomainDescription = (domain, httpStatus, ip) => {
    if (!httpStatus) return `Subdomain ${domain} was discovered during enumeration. Liveness was not verified in this scan.`;
    const ipStr = ip && ip !== '—' ? ` from IP ${ip}` : '';
    if (httpStatus === 403) return `Subdomain ${domain} returns HTTP 403 (Forbidden)${ipStr}. The service is live but access is restricted — review if this asset should be publicly reachable.`;
    if (httpStatus === 404) return `Subdomain ${domain} returns HTTP 404 (Not Found)${ipStr}. The subdomain resolves in DNS but no active content was found.`;
    if (httpStatus === 200) return `Subdomain ${domain} is live and publicly accessible${ipStr}. Review exposed services and ensure security headers are configured.`;
    return `Subdomain ${domain} responds with HTTP ${httpStatus}${ipStr}.`;
};

/**
 * Build a remediation recommendation string based on subdomain risk level.
 */
export const buildSubdomainRecommendation = (risk) => {
    if (risk === 'High')   return 'Investigate immediately. Restrict public access or remove if no longer needed.';
    if (risk === 'Medium') return "Review this subdomain's purpose and access controls. Ensure proper security headers are configured.";
    return 'Monitor for unexpected changes. Include in your regular security scanning schedule.';
};

// ─── Data-transformation functions ───────────────────────────────────────────

/**
 * Merge API 01 (enumeration) + API 02 (liveness) into a unified subdomain array.
 * @param {object|null} subdomainEnum  - Redux state.webScan.subdomainEnum
 * @param {object|null} subdomainLiveness - Redux state.webScan.subdomainLiveness
 * @returns {Array}
 */
export const mergeSubdomains = (subdomainEnum, subdomainLiveness) => {
    const enumList    = subdomainEnum?.subdomains || [];
    const liveResults = subdomainLiveness?.results || [];

    return enumList.map((sub) => {
        const live       = liveResults.find((r) => r.url.includes(sub));
        const httpStatus = live?.status ?? null;
        const ip         = live?.ip || '—';
        const risk       = computeSubdomainRisk(httpStatus);
        return {
            domain:         sub,
            ip,
            title:          live?.title || '—',
            httpStatus,
            status:         httpStatus ? `HTTP ${httpStatus}` : 'Not checked',
            risk,
            type:           guessSubdomainType(sub),
            tech:           '—',
            openPorts:      [],
            headers:        [],
            description:    buildSubdomainDescription(sub, httpStatus, ip),
            recommendation: buildSubdomainRecommendation(risk),
        };
    });
};

/**
 * Transform API 05 headers object → array suitable for rendering.
 * @param {object|null} securityHeaders - Redux state.webScan.securityHeaders
 * @returns {Array}
 */
export const transformHeaders = (securityHeaders) => {
    const raw = securityHeaders?.headers || {};
    return Object.entries(raw).map(([name, data]) => ({
        name,
        status:      data.status === 'present' ? 'Present' : 'Missing',
        ok:          data.status === 'present',
        warn:        data.status === 'warning',
        severity:    getHeaderSeverity(name, data.status),
        description: data.advice || `Configure the ${name} header to improve security.`,
    }));
};

/**
 * Merge API 07 (tech-discovery) + API 08 (cve-detection) into a rich tech array.
 * @param {object|null} techDiscovery
 * @param {object|null} cveDetection
 * @returns {Array}
 */
export const mergeTechWithCves = (techDiscovery, cveDetection) => {
    const techs      = techDiscovery?.technologies || [];
    const cveResults = cveDetection?.cve_results || [];

    return techs.map((t) => {
        const cveData  = cveResults.find((c) =>
            c.service?.toLowerCase()         === t.name?.toLowerCase() ||
            c.matched_product?.toLowerCase() === t.name?.toLowerCase()
        );
        const totalCves = cveData?.total_cves || 0;
        const risk      = totalCves > 5 ? 'Critical' : totalCves > 0 ? 'High' : 'Safe';
        return {
            name:       t.name,
            version:    t.version || 'Unknown',
            website:    t.website,
            cpe:        t.cpe,
            cveCount:   totalCves,
            risk,
            confidence: 'High',
            summary:    cveData?.summary || null,
            cves:       cveData?.cves || [],
        };
    });
};

/**
 * Flatten CVEs from all cve_results entries into a single sortable array.
 * @param {object|null} cveDetection
 * @returns {Array}
 */
export const flattenCves = (cveDetection) => {
    if (!cveDetection) return [];
    return (cveDetection.cve_results || []).flatMap((result) =>
        (result.cves || []).map((cve) => ({
            ...cve,
            component: `${result.service}${result.version ? ' ' + result.version : ''}`,
            module:    'Technologies',
        }))
    );
};

/**
 * Scan passive URLs for sensitive paths matching known patterns.
 * Returns an array sorted by severity order.
 * @param {object|null} contentPassive
 * @returns {Array}
 */
export const detectSensitivePaths = (contentPassive) => {
    const passiveUrls = contentPassive?.urls || [];
    const found       = [];
    const seen        = new Set();

    for (const url of passiveUrls) {
        try {
            const path = new URL(url).pathname;
            for (const { regex, type, risk, description } of SENSITIVE_PATH_PATTERNS) {
                const key = `${path}::${type}`;
                if (regex.test(path) && !seen.has(key)) {
                    seen.add(key);
                    found.push({ path, url, type, risk, description });
                    break;
                }
            }
        } catch { /* skip invalid URLs */ }
    }

    return found.sort((a, b) =>
        (SEV_ORDER[a.risk.toLowerCase()] ?? 5) - (SEV_ORDER[b.risk.toLowerCase()] ?? 5)
    );
};

/**
 * Detect API interfaces from passive URL patterns.
 * @param {object|null} contentPassive
 * @returns {Array}
 */
export const detectApiInterfaces = (contentPassive) => {
    const passiveUrls = contentPassive?.urls || [];
    const found       = [];
    const seen        = new Set();

    for (const url of passiveUrls) {
        for (const { regex, name, risk, status } of API_INTERFACE_PATTERNS) {
            if (regex.test(url) && !seen.has(name)) {
                seen.add(name);
                found.push({ name, url, risk, status, detected: 'Yes', description: `Detected at: ${url}` });
                break;
            }
        }
    }

    return found;
};

/**
 * Compute URL category breakdown from active + passive content discovery.
 * @param {object|null} contentActive
 * @param {object|null} contentPassive
 * @returns {object}
 */
export const computeContentStats = (contentActive, contentPassive) => {
    const passiveUrls = contentPassive?.urls || [];
    const activeUrls  = contentActive?.urls  || [];
    const stats = {
        total:     passiveUrls.length + activeUrls.length,
        active:    activeUrls.length,
        passive:   passiveUrls.length,
        css:       0,
        js:        0,
        images:    0,
        fonts:     0,
        documents: 0,
        endpoints: 0,
    };

    passiveUrls.forEach((url) => {
        if      (/\.(css|scss)(\?|$)/i.test(url))                                          stats.css++;
        else if (/\.(js|ts)(\?|$)/i.test(url))                                             stats.js++;
        else if (/\.(png|jpg|jpeg|gif|svg|webp|ico|avif)(\?|$)/i.test(url))                stats.images++;
        else if (/\.(woff|woff2|ttf|otf|eot)(\?|$)/i.test(url))                           stats.fonts++;
        else if (/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv|odt|ods)(\?|$)/i.test(url))   stats.documents++;
        else                                                                                stats.endpoints++;
    });

    return stats;
};

/**
 * GuardianGaze 5-dimension Web Risk Scorer (JS port of PHP GuardianGazeWebScorer).
 * Returns { riskScore, riskLevel, riskBreakdown }.
 */
export const computeWebRiskScore = ({
    subdomainLiveness,
    contentActive,
    contentPassive,
    exposedPaths = [],
    securityHeaders,
    sriCheck,
    techDiscovery,
    cveDetection,
} = {}) => {
    // 1. Attack Surface (0-20)
    const liveCount  = subdomainLiveness?.live_count ?? 0;
    const totalUrls  = (contentActive?.urls_count || 0) + (contentPassive?.urls_count || 0);
    let attackSurface = 0;
    attackSurface += Math.min(Math.max(liveCount - 2, 0), 8);
    attackSurface += Math.min(Math.floor(totalUrls / 10), 6);
    attackSurface += Math.min(exposedPaths.length * 2, 6);
    attackSurface   = Math.min(GG_WEIGHTS.attack_surface, attackSurface);

    // 2. Security Hardening (0-25)
    const rawHeaders = securityHeaders?.headers || {};
    let secHardening = 0;
    for (const [hName, weight] of Object.entries(GG_HEADER_WEIGHTS)) {
        if (rawHeaders[hName]?.status === 'missing') secHardening += weight;
    }
    secHardening = Math.min(GG_WEIGHTS.security_hardening, secHardening);

    // 3. Dependency Integrity (0-10)
    let depIntegrity = 0;
    for (const item of (sriCheck?.items || [])) {
        if (item.status?.toLowerCase() !== 'missing') continue;
        const t = item.type?.toLowerCase();
        depIntegrity += t === 'script' ? 3 : t === 'stylesheet' ? 2 : 1;
    }
    depIntegrity = Math.min(GG_WEIGHTS.dependency_integrity, depIntegrity);

    // 4. Technology Exposure (0-10)
    let techExposure = 0;
    for (const tech of (techDiscovery?.technologies || [])) {
        const name = (tech.name || '').toLowerCase();
        techExposure += tech.version ? 2 : 1;
        if (GG_CMS.includes(name))    techExposure += 2;
        if (GG_SERVER.includes(name)) techExposure += 2;
        if (GG_ADMIN.includes(name))  techExposure += 2;
    }
    techExposure = Math.min(GG_WEIGHTS.technology_exposure, techExposure);

    // 5. Vulnerability Exposure (0-35)
    let vulnExposure = 0;
    for (const result of (cveDetection?.cve_results || [])) {
        const cveList = result.cves || [];
        if (cveList.length === 0) continue;
        const conf    = (result.version_confidence || 'high').toLowerCase();
        const factor  = conf === 'medium' ? 0.75 : conf === 'low' ? 0.5 : 1.0;
        let productScore = 0;
        for (const cve of cveList) {
            const sev = (cve.severity || 'LOW').toUpperCase();
            productScore += GG_CVE_WEIGHTS[sev] ?? 0.5;
            if (cve.actively_exploited) productScore += 10;
        }
        if (result.eol || result.unsupported) productScore += 8;
        productScore  = Math.min(35, productScore);
        vulnExposure += productScore * factor;
    }
    vulnExposure = Math.min(GG_WEIGHTS.vulnerability_exposure, vulnExposure);

    const finalScore = Math.min(100, Math.round(
        attackSurface + secHardening + depIntegrity + techExposure + vulnExposure
    ));

    const riskBreakdown = [
        { label: 'Attack Surface',        subLabel: 'Live hosts, discovered URLs, exposed paths',      points: Math.round(attackSurface), max: GG_WEIGHTS.attack_surface },
        { label: 'Security Hardening',    subLabel: 'Missing HTTP security headers',                   points: Math.round(secHardening),  max: GG_WEIGHTS.security_hardening },
        { label: 'Dependency Integrity',  subLabel: 'SRI violations on external resources',            points: Math.round(depIntegrity),  max: GG_WEIGHTS.dependency_integrity },
        { label: 'Technology Exposure',   subLabel: 'Fingerprinted components & known attack surface', points: Math.round(techExposure),  max: GG_WEIGHTS.technology_exposure },
        { label: 'Vulnerability Exposure',subLabel: 'CVEs weighted by severity & exploitability',      points: Math.round(vulnExposure),  max: GG_WEIGHTS.vulnerability_exposure },
    ];

    return {
        riskScore:     finalScore,
        riskLevel:     ggRiskLevel(finalScore),
        riskBreakdown,
    };
};

/**
 * Aggregate all findings across all web scan modules into one sorted array.
 */
export const buildAllFindings = ({ cves, headers, exposedPaths, sriCheck }) => {
    const findings = [];

    // CVEs from tech detection
    cves.forEach((cve) => findings.push({
        title:          cve.id || cve.cve_id || 'CVE',
        check:          cve.id || cve.cve_id,
        status:         'vulnerable',
        severity:       (cve.severity || 'medium').toLowerCase(),
        module:         'Technologies',
        description:    cve.description || '',
        recommendation: cve.fix || cve.recommendation || 'Patch or upgrade the affected component.',
        cvss:           cve.cvss,
        component:      cve.component,
        cweId:          cve.cwe_id,
        references:     cve.references || [],
    }));

    // Missing security headers
    headers.filter((h) => !h.ok).forEach((h) => findings.push({
        title:          h.name,
        check:          'http_header',
        status:         'missing',
        severity:       h.severity,
        module:         'Headers',
        description:    h.description,
        recommendation: h.description,
    }));

    // Sensitive paths from content discovery
    exposedPaths.forEach((p) => findings.push({
        title:          p.path,
        check:          'exposed_path',
        status:         'exposed',
        severity:       p.risk.toLowerCase(),
        module:         'Endpoints',
        description:    p.description,
        recommendation: `Restrict access to ${p.path} or remove it from the public web root.`,
    }));

    // SRI violations
    (sriCheck?.items || []).forEach((item) => findings.push({
        title:          item.url || 'SRI Violation',
        check:          'sri_violation',
        status:         'missing_sri',
        severity:       'medium',
        module:         'SRI',
        description:    `Resource loaded without Subresource Integrity check: ${item.url}`,
        recommendation: 'Add integrity and crossorigin attributes to the script/link tag.',
    }));

    return findings.sort(
        (a, b) => (SEV_ORDER[a.severity] ?? 5) - (SEV_ORDER[b.severity] ?? 5)
    );
};

/**
 * Build the insight banner message string from scan state.
 * Returns null if nothing actionable is found.
 */
export const generateWebInsightMessage = ({ cveDetection, headers, sriCheck, allFindings }) => {
    const parts = [];
    const critCves  = cveDetection?.critical_count || 0;
    const highCves  = cveDetection?.high_count || 0;
    const missingCrit = headers.filter((h) => !h.ok && HIGH_SEVERITY_HEADERS.includes(h.name));

    if (critCves > 0)           parts.push(`${critCves} critical CVE(s) in detected technologies`);
    if (highCves > 0)           parts.push(`${highCves} high-severity CVE(s)`);
    if (missingCrit.length > 0) parts.push(`${missingCrit.length} critical security header(s) missing (${missingCrit.map(h => h.name).join(', ')})`);
    if ((sriCheck?.total_issues || 0) > 0) parts.push(`${sriCheck.total_issues} SRI integrity violation(s)`);
    if (parts.length === 0 && allFindings.length > 0) parts.push(`${allFindings.length} security finding(s) detected across web scan modules`);
    if (parts.length === 0) return null;

    return `Action Required: ${parts.join('; ')}. Immediate remediation recommended.`;
};

/**
 * Build the three-bucket priority action item list: fixNow, fixNext, monitor.
 */
export const generateWebPriorityItems = ({
    cveDetection, headers, exposedPaths, sriCheck, subdomainEnum, domain,
}) => {
    const fixNow  = [];
    const fixNext = [];
    const monitor = [];

    if ((cveDetection?.critical_count || 0) > 0)
        fixNow.push({ title: `Patch ${cveDetection.critical_count} critical CVE(s) in detected technologies`, module: 'CVE', scrollTarget: 'target-tech-card' });

    headers.filter((h) => !h.ok && HIGH_SEVERITY_HEADERS.includes(h.name)).forEach((h) =>
        fixNow.push({ title: `Add ${h.name} header to all responses`, module: 'Headers', scrollTarget: 'target-headers-card' })
    );

    exposedPaths.filter((p) => p.risk === 'Critical').forEach((p) =>
        fixNow.push({ title: `Restrict access to ${p.path} (${p.type})`, module: 'Endpoints', scrollTarget: 'target-endpoints-card' })
    );

    headers.filter((h) => !h.ok && !HIGH_SEVERITY_HEADERS.includes(h.name)).forEach((h) =>
        fixNext.push({ title: `Configure ${h.name} header`, module: 'Headers', scrollTarget: 'target-headers-card' })
    );

    if ((cveDetection?.high_count || 0) > 0 && !(cveDetection?.critical_count > 0))
        fixNext.push({ title: `Patch ${cveDetection.high_count} high-severity CVE(s)`, module: 'CVE', scrollTarget: 'target-tech-card' });

    exposedPaths.filter((p) => p.risk === 'High').forEach((p) =>
        fixNext.push({ title: `Secure ${p.path} (${p.type})`, module: 'Endpoints', scrollTarget: 'target-endpoints-card' })
    );

    if ((sriCheck?.total_issues || 0) > 0)
        fixNext.push({ title: `Fix ${sriCheck.total_issues} SRI integrity violation(s)`, module: 'SRI', scrollTarget: 'target-findings-card' });

    monitor.push({ title: 'Monitor for new CVEs against the detected technology stack', module: 'Vulnerabilities', scrollTarget: 'target-tech-card' });
    if (subdomainEnum?.subdomains_count > 0)
        monitor.push({ title: `Track ${subdomainEnum.subdomains_count} discovered subdomains for changes`, module: 'Detection', scrollTarget: 'target-subdomains-card' });
    if (domain && domain !== 'your domain')
        monitor.push({ title: `Revalidate security headers on ${domain} after each deployment`, module: 'Headers', scrollTarget: 'target-headers-card' });

    return { fixNow, fixNext, monitor };
};

/**
 * Build the security posture check rows for the posture card.
 */
export const buildPostureChecks = (headers, sriCheck) => {
    const checks = [];

    POSTURE_HEADER_NAMES.forEach((name) => {
        const h = headers.find((hdr) => hdr.name === name);
        if (h) checks.push({ label: name, value: h.ok ? 'Present' : 'Missing', ok: h.ok, warn: h.warn });
    });

    if (sriCheck !== null) {
        checks.push({
            label: 'SRI Integrity Check',
            value: (sriCheck?.total_issues || 0) === 0 ? 'No violations' : `${sriCheck.total_issues} violation(s)`,
            ok:   (sriCheck?.total_issues || 0) === 0,
            warn: false,
        });
    }

    return checks;
};

/**
 * Build a human-readable list of evidence source strings from all API responses.
 */
export const buildEvidenceSources = ({
    subdomainEnum, subdomainLiveness, contentActive, contentPassive,
    securityHeaders, sriCheck, techDiscovery, cveDetection, technologies,
}) => {
    const src = [];
    if (subdomainEnum)    src.push(`Enumerated ${subdomainEnum.subdomains_count || 0} subdomains via passive DNS and certificate transparency logs [${subdomainEnum.id}]`);
    if (subdomainLiveness) src.push(`Verified liveness of ${subdomainLiveness.total_count || 0} subdomains — ${subdomainLiveness.live_count || 0} confirmed live [${subdomainLiveness.id}]`);
    if (contentActive)    src.push(`Active content discovery identified ${contentActive.urls_count || 0} URL(s) on the main domain [${contentActive.id}]`);
    if (contentPassive)   src.push(`Passive content discovery collected ${contentPassive.urls_count || 0} URLs via historical crawl and archival sources [${contentPassive.id}]`);
    if (securityHeaders)  src.push(`Audited ${Object.keys(securityHeaders.headers || {}).length} HTTP security headers on ${securityHeaders.domain} — ${securityHeaders.missing_count || 0} missing [${securityHeaders.id}]`);
    if (sriCheck)         src.push(`Subresource Integrity (SRI) check completed — ${sriCheck.total_issues || 0} violation(s) detected [${sriCheck.id}]`);
    if (techDiscovery)    src.push(`Fingerprinted ${techDiscovery.total || 0} technologies from HTTP response headers and page analysis [${techDiscovery.id}]`);
    if (cveDetection)     src.push(`Cross-referenced ${technologies.length} detected technologies against CVE databases — ${cveDetection.total_cves || 0} CVE(s) found [${cveDetection.id}]`);
    return src;
};

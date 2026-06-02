// ─── Plain-Language Insight Generator ──────────────────────────────────────────
// Pure functions that transform raw API data into non-technical summaries.
// Used by InsightBanner, StatusExplainer, and PriorityActions components.

const STATUS_MAP = {
    healthy: 'configured',
    detected: 'configured',
    likely_configured: 'configured',
    confirmed: 'configured',
    enforced: 'configured',
    hardfail: 'configured',
    missing: 'missing',
    policy_none: 'weak',
};

function isConfigured(status) {
    return ['healthy', 'detected', 'likely_configured', 'confirmed', 'enforced', 'hardfail'].includes(status?.toLowerCase());
}

// ─── Domain Security Insight ─────────────────────────────────────────────────

export function generateDomainInsight({ spf, dkim, dmarc, ssl, mts, mxRecords }) {
    const parts = [];

    const spfOk = isConfigured(spf?.result?.status);
    const dkimOk = isConfigured(dkim?.result?.status);
    const dmarcOk = isConfigured(dmarc?.result?.status);
    const dmarcPolicy = dmarc?.result?.policy?.toLowerCase();
    const mtaOk = mts?.result?.posture?.mta_sts_status !== 'missing';
    const tlsOk = mts?.result?.posture?.tls_rpt_status !== 'missing';
    const sslOk = ssl?.result?.status === 'healthy';
    const mxOk = (mxRecords?.result?.mx_records ?? []).length > 0;

    // DMARC enforcement
    if (dmarcOk && dmarcPolicy === 'reject') {
        parts.push('Your domain has strong DMARC enforcement');
    } else if (dmarcOk && dmarcPolicy === 'quarantine') {
        parts.push('Your domain has partial DMARC enforcement');
    } else if (dmarcOk && dmarcPolicy === 'none') {
        parts.push('DMARC is configured but set to monitor-only mode');
    } else {
        parts.push('DMARC is not configured');
    }

    // Email auth
    const missingAuth = [];
    if (!spfOk) missingAuth.push('SPF');
    if (!dkimOk) missingAuth.push('DKIM');
    if (missingAuth.length > 0) {
        parts.push(`but email authentication is incomplete because ${missingAuth.join(' and ')} ${missingAuth.length > 1 ? 'are' : 'is'} missing`);
    }

    // Transport
    const missingTransport = [];
    if (!mtaOk) missingTransport.push('MTA-STS');
    if (!tlsOk) missingTransport.push('TLS-RPT');
    if (missingTransport.length > 0) {
        parts.push(`Mail transport protections are also incomplete due to absent ${missingTransport.join(' and ')} records`);
    }

    // SSL
    if (!sslOk && ssl?.result?.status) {
        parts.push('SSL/TLS configuration needs attention');
    }

    // MX
    if (!mxOk) {
        parts.push('No mail exchange records were found for this domain');
    }

    if (parts.length === 0) {
        return 'All domain security checks are passing. Your domain is well-configured.';
    }

    // Join with periods
    let result = parts[0];
    if (parts.length > 1) {
        result += ', ' + parts[1] + '.';
        for (let i = 2; i < parts.length; i++) {
            result += ' ' + parts[i].charAt(0).toUpperCase() + parts[i].slice(1) + '.';
        }
    } else {
        result += '.';
    }

    return result;
}

// ─── Brand Protection Insight ────────────────────────────────────────────────

export function generateBrandInsight({ riskScore, darkWeb = [], impersonations = [], fakeDomains = [], summary }) {
    const parts = [];

    if (darkWeb.length > 0) {
        const sources = [...new Set(darkWeb.map(d => d.source))].length;
        parts.push(`${darkWeb.length} leaked credential${darkWeb.length !== 1 ? 's' : ''} found across ${sources} breach source${sources !== 1 ? 's' : ''}`);
    }

    const highRiskImps = impersonations.filter(i => ['high', 'critical'].includes(i.risk?.toLowerCase()));
    if (impersonations.length > 0) {
        const desc = highRiskImps.length > 0
            ? `${impersonations.length} lookalike domains detected, ${highRiskImps.length} flagged as high risk`
            : `${impersonations.length} lookalike domains detected`;
        parts.push(desc);
    }

    const highRiskFakes = fakeDomains.filter(f => ['high', 'critical', 'medium'].includes(f.risk?.toLowerCase()));
    if (fakeDomains.length > 0) {
        parts.push(`${fakeDomains.length} fake domain${fakeDomains.length !== 1 ? 's' : ''} found${highRiskFakes.length > 0 ? `, ${highRiskFakes.length} need review` : ''}`);
    }

    if (summary?.daysLeft != null && summary.daysLeft < 90) {
        parts.push(`Domain expires in ${summary.daysLeft} days — renewal recommended`);
    }

    if (parts.length === 0) {
        return 'No significant brand threats detected. Your brand appears to be well-protected.';
    }

    return parts.join('. ') + '. Review recommended.';
}

// Maps a module name to its detail card scroll target class
const MODULE_SCROLL_TARGETS = {
    'SPF':     'target-spf-card',
    'DKIM':    'target-dkim-card',
    'DMARC':   'target-dmarc-card',
    'MTA-STS': 'target-mts-card',
    'TLS-RPT': 'target-mts-card',
    'SSL/TLS': 'target-ssl-card',
    'MX':      'target-mx-card',
};

// ─── Domain Security Priority Items (derived from posture, zero data loss) ───
// Phase 1: synthesises items from posture status (guaranteed to match top cards).
// Phase 2: appends granular findings from allFindings that are not already covered,
//          so "Security Posture & Actions" action items are never missed.

export function generateDomainPriorityItems({ spf, dkim, dmarc, ssl, mts, mxRecords, allFindings = [] }) {
    const fixNow = [];
    const fixNext = [];
    const monitor = [];

    // ── SPF ──────────────────────────────────────────────────────────────────
    const spfStatus = spf?.result?.status?.toLowerCase();
    const spfMechanism = spf?.result?.posture?.all_mechanism;
    const spfOk = ['healthy', 'detected', 'hardfail', 'confirmed', 'enforced'].includes(spfStatus);
    const spfWarn = spfMechanism === '~all';

    if (!spfOk && spfStatus && spfStatus !== '—') {
        fixNow.push({
            title: 'SPF not configured',
            plainLabel: 'No SPF record exists. Anyone can send emails pretending to be from your company — a common trick used in phishing attacks targeting your customers.',
            module: 'SPF',
            scrollTarget: 'target-spf-card',
        });
    } else if (spfWarn) {
        fixNext.push({
            title: 'SPF enforcement is weak',
            plainLabel: 'Your SPF uses "soft fail" (~all) — fake emails may still reach inboxes instead of being blocked. Switch to hard fail (-all) for real protection.',
            module: 'SPF',
            scrollTarget: 'target-spf-card',
        });
    } else if (spfOk) {
        monitor.push({
            title: 'SPF is configured',
            plainLabel: 'SPF is correctly set up. Periodically verify all mail-sending services are still listed in the record.',
            module: 'SPF',
            scrollTarget: 'target-spf-card',
        });
    }

    // ── DKIM ─────────────────────────────────────────────────────────────────
    const dkimStatus = dkim?.result?.status?.toLowerCase();
    const dkimOk = ['likely_configured', 'confirmed'].includes(dkimStatus);

    if (!dkimOk && dkimStatus && dkimStatus !== '—') {
        fixNow.push({
            title: 'DKIM signing not detected',
            plainLabel: 'Email servers cannot verify your emails are genuine. Attackers can forge messages that look exactly like they came from your domain.',
            module: 'DKIM',
            scrollTarget: 'target-dkim-card',
        });
    } else if (dkimOk) {
        monitor.push({
            title: 'DKIM signing is active',
            plainLabel: 'Email authenticity verification is working. Rotate your DKIM keys periodically and confirm all sending services are signed.',
            module: 'DKIM',
            scrollTarget: 'target-dkim-card',
        });
    }

    // ── DMARC ────────────────────────────────────────────────────────────────
    const dmarcPolicy = dmarc?.result?.policy?.toLowerCase();
    const dmarcOk = ['quarantine', 'reject'].includes(dmarcPolicy);
    const dmarcWarn = dmarcPolicy === 'none';
    const dmarcMissing = !dmarcPolicy || dmarcPolicy === '—';

    if (dmarcMissing) {
        fixNow.push({
            title: 'DMARC not configured',
            plainLabel: 'No DMARC policy exists. Email providers have no instruction on what to do with fake emails using your domain name — they will deliver them.',
            module: 'DMARC',
            scrollTarget: 'target-dmarc-card',
        });
    } else if (dmarcWarn) {
        fixNext.push({
            title: 'DMARC in monitor-only mode',
            plainLabel: 'DMARC is configured but not blocking anything yet (p=none). Fake emails are only being logged, not stopped. Upgrade to "quarantine" or "reject".',
            module: 'DMARC',
            scrollTarget: 'target-dmarc-card',
        });
    } else if (dmarcOk) {
        monitor.push({
            title: `DMARC enforced (${dmarcPolicy})`,
            plainLabel: `DMARC is set to "${dmarcPolicy}" — ${dmarcPolicy === 'reject' ? 'unauthorized emails are rejected outright' : 'unauthorized emails are moved to spam'}. Keep aggregate reporting enabled.`,
            module: 'DMARC',
            scrollTarget: 'target-dmarc-card',
        });
    }

    // ── MTA-STS ──────────────────────────────────────────────────────────────
    const mtaStatus = mts?.result?.posture?.mta_sts_status;
    const tlsRptStatus = mts?.result?.posture?.tls_rpt_status;

    if (mtaStatus === 'missing') {
        fixNow.push({
            title: 'MTA-STS not configured',
            plainLabel: 'Encrypted email delivery to your domain cannot be enforced. Emails in transit could be intercepted or downgraded to an unencrypted connection.',
            module: 'MTA-STS',
            scrollTarget: 'target-mts-card',
        });
    } else if (mtaStatus && mtaStatus !== '—') {
        monitor.push({
            title: 'MTA-STS is active',
            plainLabel: 'Encrypted mail delivery is enforced for your domain. Keep the MTA-STS policy file up to date as your certificate renews.',
            module: 'MTA-STS',
            scrollTarget: 'target-mts-card',
        });
    }

    if (tlsRptStatus === 'missing') {
        fixNext.push({
            title: 'TLS reporting not configured',
            plainLabel: "You won't receive alerts when email encryption failures occur. Publish a TLS-RPT record to start receiving delivery failure reports.",
            module: 'TLS-RPT',
            scrollTarget: 'target-mts-card',
        });
    } else if (tlsRptStatus && tlsRptStatus !== '—') {
        monitor.push({
            title: 'TLS-RPT reporting active',
            plainLabel: 'You will receive reports when mail encryption issues are detected. Review them periodically for delivery problems.',
            module: 'TLS-RPT',
            scrollTarget: 'target-mts-card',
        });
    }

    // ── SSL / TLS ────────────────────────────────────────────────────────────
    const sslStatus = ssl?.result?.status?.toLowerCase();
    const sslWeakCount = ssl?.result?.posture?.weak_cipher_count ?? 0;

    if (sslStatus === 'healthy') {
        monitor.push({
            title: 'SSL/TLS is healthy',
            plainLabel: 'Your website uses secure, up-to-date encryption. Monitor certificate expiry and watch for new protocol vulnerabilities.',
            module: 'SSL/TLS',
            scrollTarget: 'target-ssl-card',
        });
    } else if (sslStatus === 'legacy_protocols_enabled') {
        fixNext.push({
            title: 'Legacy SSL/TLS protocols enabled',
            plainLabel: `Older encryption versions (TLS 1.0/1.1) are still active on your server${sslWeakCount > 0 ? ` along with ${sslWeakCount} weak cipher${sslWeakCount !== 1 ? 's' : ''}` : ''}. These have known weaknesses that attackers can exploit.`,
            module: 'SSL/TLS',
            scrollTarget: 'target-ssl-card',
        });
    } else if (sslStatus && sslStatus !== '—') {
        fixNow.push({
            title: 'SSL/TLS configuration has issues',
            plainLabel: 'Your website encryption has problems that could expose visitors to security risks. Review your SSL configuration immediately.',
            module: 'SSL/TLS',
            scrollTarget: 'target-ssl-card',
        });
    }

    // ── MX Records ───────────────────────────────────────────────────────────
    const mxList = mxRecords?.result?.mx_records ?? [];
    const mxStatus = mxRecords?.result?.status?.toLowerCase();

    if (mxList.length === 0 && mxStatus && mxStatus !== '—') {
        fixNow.push({
            title: 'No mail exchange records found',
            plainLabel: 'Your domain has no MX records. If this domain is supposed to receive email, all incoming mail is currently being rejected or lost.',
            module: 'MX',
            scrollTarget: 'target-mx-card',
        });
    } else if (mxList.length > 0) {
        monitor.push({
            title: 'Mail routing configured',
            plainLabel: `${mxList.length} MX record${mxList.length !== 1 ? 's' : ''} found. Ensure all records resolve correctly and point to active mail servers.`,
            module: 'MX',
            scrollTarget: 'target-mx-card',
        });
    }

    // ── Phase 2: append granular API findings not already covered ────────────
    // Dedup key = "module:targetBucket" so a module can still contribute a
    // finding at a *different* severity level than its Phase 1 posture item.
    // Example: DMARC posture item is in fixNext (p=none) but a DMARC critical
    // finding can still land in fixNow — they won't collide.
    const coveredBuckets = new Set();
    for (const item of fixNow)  coveredBuckets.add(`${item.module}:fixNow`);
    for (const item of fixNext) coveredBuckets.add(`${item.module}:fixNext`);
    for (const item of monitor) coveredBuckets.add(`${item.module}:monitor`);

    for (const f of allFindings) {
        const sev = f.severity?.toLowerCase();
        if (!['critical', 'high', 'medium'].includes(sev)) continue;
        if (!f.recommendation && !f.title) continue;

        const targetBucket = ['critical', 'high'].includes(sev) ? 'fixNow' : 'fixNext';
        const key = `${f.module}:${targetBucket}`;
        if (coveredBuckets.has(key)) continue;
        coveredBuckets.add(key);

        const item = {
            title: f.title || f.check || f.module,
            plainLabel: f.recommendation?.split('.')[0] ?? f.title ?? f.description ?? 'Review this finding',
            module: f.module,
            scrollTarget: MODULE_SCROLL_TARGETS[f.module] ?? null,
        };

        if (targetBucket === 'fixNow') {
            fixNow.push(item);
        } else {
            fixNext.push(item);
        }
    }

    return {
        fixNow: fixNow.slice(0, 6),
        fixNext: fixNext.slice(0, 6),
        monitor: monitor.slice(0, 6),
    };
}

// ─── Priority Items Generator (generic, for findings arrays) ─────────────────

export function generatePriorityItems(findings = [], type = 'domain') {
    const fixNow = [];
    const fixNext = [];
    const monitor = [];

    const sorted = [...findings].sort((a, b) => {
        const order = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
        return (order[a.severity?.toLowerCase()] ?? 5) - (order[b.severity?.toLowerCase()] ?? 5);
    });

    for (const f of sorted) {
        const sev = f.severity?.toLowerCase();
        const item = {
            ...f,
            plainLabel: f.recommendation?.split('.')[0] || f.title || f.description || 'Review this finding',
        };

        if (['critical', 'high'].includes(sev)) {
            fixNow.push(item);
        } else if (sev === 'medium') {
            fixNext.push(item);
        } else {
            monitor.push(item);
        }
    }

    return { fixNow: fixNow.slice(0, 4), fixNext: fixNext.slice(0, 4), monitor: monitor.slice(0, 4) };
}

// ─── Status Explanations ─────────────────────────────────────────────────────

const EXPLANATIONS = {
    spf: {
        missing: {
            status: 'SPF not found',
            impact: 'Unauthorized senders can send emails pretending to be from your domain.',
            nextStep: 'Publish an SPF record for your authorized mail platform.',
        },
        configured: {
            status: 'SPF is configured',
            impact: 'Your domain specifies which mail servers are allowed to send email on its behalf.',
            nextStep: 'Ensure all legitimate sending services are included in the record.',
        },
        weak: {
            status: 'SPF has weak enforcement',
            impact: 'Your SPF uses soft-fail (~all), which means unauthorized emails may still be delivered.',
            nextStep: 'Consider switching to hard-fail (-all) for stronger protection.',
        },
    },
    dkim: {
        missing: {
            status: 'DKIM not detected',
            impact: 'Receiving systems cannot verify that emails were actually sent by your domain.',
            nextStep: 'Enable DKIM signing on your mail platform and publish the required selector records.',
        },
        configured: {
            status: 'DKIM signing detected',
            impact: 'Emails from your domain can be verified as authentic by receiving mail servers.',
            nextStep: 'Monitor DKIM key strength and rotate keys periodically.',
        },
    },
    dmarc: {
        missing: {
            status: 'DMARC not configured',
            impact: 'No policy exists to tell receiving servers what to do with unauthorized emails from your domain.',
            nextStep: 'Publish a DMARC record starting with p=none to begin monitoring.',
        },
        none: {
            status: 'DMARC is in monitor-only mode',
            impact: 'Unauthorized emails are not being blocked — only reported.',
            nextStep: 'Move to p=quarantine or p=reject once you have confirmed all legitimate senders.',
        },
        quarantine: {
            status: 'DMARC partially enforced',
            impact: 'Unauthorized emails are moved to spam, but not fully rejected.',
            nextStep: 'Consider upgrading to p=reject for maximum protection.',
        },
        reject: {
            status: 'Strong DMARC enforcement active',
            impact: 'Unauthorized email claiming to be from your domain will be rejected by compliant receivers.',
            nextStep: 'Keep DMARC reporting active and monitor for legitimate sender issues.',
        },
    },
    mta_sts: {
        missing: {
            status: 'MTA-STS not configured',
            impact: 'Encrypted mail delivery cannot be enforced. Emails could be intercepted in transit.',
            nextStep: 'Publish an MTA-STS DNS record and policy file.',
        },
        configured: {
            status: 'MTA-STS is active',
            impact: 'Mail servers are required to use encrypted connections when delivering to your domain.',
            nextStep: 'Ensure the MTA-STS policy is kept up to date.',
        },
    },
    tls_rpt: {
        missing: {
            status: 'TLS reporting not configured',
            impact: 'You cannot receive reports about mail delivery encryption failures.',
            nextStep: 'Publish a TLS-RPT DNS record with a reporting email address.',
        },
        configured: {
            status: 'TLS reporting is active',
            impact: 'You receive reports when mail delivery encryption issues occur.',
            nextStep: 'Review TLS reports periodically for delivery problems.',
        },
    },
    ssl: {
        healthy: {
            status: 'SSL/TLS configuration is healthy',
            impact: 'Your website and services use secure, up-to-date encryption.',
            nextStep: 'Continue monitoring for certificate expiry and protocol updates.',
        },
        legacy_protocols_enabled: {
            status: 'Legacy protocols detected',
            impact: 'Older, less secure protocols are still enabled, which could be exploited.',
            nextStep: 'Disable TLSv1.0 and TLSv1.1 if not needed for backward compatibility.',
        },
        issues: {
            status: 'SSL/TLS issues detected',
            impact: 'Your encryption configuration has weaknesses that could be exploited.',
            nextStep: 'Review and address weak ciphers and protocol support.',
        },
    },
    mx: {
        healthy: {
            status: 'Mail routing is configured',
            impact: 'Your domain can receive email through properly configured mail servers.',
            nextStep: 'Ensure all MX records resolve correctly and point to valid servers.',
        },
        missing: {
            status: 'No mail exchange records found',
            impact: 'If this domain should receive email, missing MX records will prevent delivery. If the domain is not used for email, this may be expected.',
            nextStep: 'Add MX records if email reception is needed for this domain.',
        },
    },
};

export function getStatusExplanation(module, status) {
    const mod = EXPLANATIONS[module];
    if (!mod) return null;

    // Try exact match first, then fallback
    if (mod[status?.toLowerCase()]) return mod[status.toLowerCase()];

    // Fallback logic
    if (isConfigured(status)) return mod.configured || mod.healthy;
    if (status === 'missing' || !status || status === '—') return mod.missing;
    return mod[Object.keys(mod)[0]] || null;
}

// ─── Domain Security Overall Severity ────────────────────────────────────────

export function getDomainOverallSeverity({ spf, dkim, dmarc, ssl, mts, mxRecords }) {
    const severities = [
        spf?.result?.severity,
        dkim?.result?.severity,
        dmarc?.result?.severity,
        ssl?.result?.severity,
        mts?.result?.severity,
        mxRecords?.result?.severity,
    ].filter(Boolean).map(s => s.toLowerCase());

    if (severities.includes('critical')) return 'critical';
    if (severities.includes('high')) return 'high';
    if (severities.includes('medium')) return 'medium';
    if (severities.includes('low')) return 'low';
    return 'safe';
}

// ─── Brand Protection Priority Items ─────────────────────────────────────────

export function generateBrandPriorityItems({ riskScore = 0, darkWeb = [], impersonations = [], fakeDomains = [], summary, ipList = [] }) {
    const fixNow = [];
    const fixNext = [];
    const monitor = [];

    // Domain expiry
    const daysLeft = summary?.daysLeft ?? Infinity;
    if (daysLeft < 30) {
        fixNow.push({
            title: 'Domain expiry critical',
            plainLabel: `Your domain expires in ${daysLeft} days — renew immediately or your website and email will stop working for everyone.`,
            module: 'Domain',
            scrollTarget: null,
        });
    } else if (daysLeft < 90) {
        fixNext.push({
            title: 'Domain expiry approaching',
            plainLabel: `Your domain expires in ${daysLeft} days — renew soon to avoid service disruption and brand hijacking risk.`,
            module: 'Domain',
            scrollTarget: null,
        });
    } else if (daysLeft < 365) {
        monitor.push({
            title: 'Domain expiry watch',
            plainLabel: `Domain expires in ${daysLeft} days. No urgent action needed — just keep renewal on your radar.`,
            module: 'Domain',
            scrollTarget: null,
        });
    }

    // Dark web credentials
    const criticalCredentials = darkWeb.filter(d => ['critical', 'high'].includes(d.risk?.toLowerCase()));
    const mediumCredentials = darkWeb.filter(d => d.risk?.toLowerCase() === 'medium');
    const lowCredentials = darkWeb.filter(d => ['low', 'info'].includes(d.risk?.toLowerCase()));

    if (criticalCredentials.length > 0) {
        fixNow.push({
            title: 'Leaked credentials — high risk',
            plainLabel: `${criticalCredentials.length} high-risk employee password${criticalCredentials.length !== 1 ? 's' : ''} found in data breaches. Force password resets for affected accounts immediately to prevent account takeover.`,
            module: 'Dark Web',
            scrollTarget: 'target-credentials-card',
        });
    }
    if (mediumCredentials.length > 0) {
        fixNext.push({
            title: 'Exposed credentials — medium risk',
            plainLabel: `${mediumCredentials.length} employee account${mediumCredentials.length !== 1 ? 's' : ''} found in breach databases. Notify affected users and require password changes within the next few days.`,
            module: 'Dark Web',
            scrollTarget: 'target-credentials-card',
        });
    }
    if (lowCredentials.length > 0) {
        monitor.push({
            title: 'Low-risk credential exposure',
            plainLabel: `${lowCredentials.length} email address${lowCredentials.length !== 1 ? 'es' : ''} found in older breaches with low severity. Monitor for new appearances in future breach data.`,
            module: 'Dark Web',
            scrollTarget: 'target-credentials-card',
        });
    }

    // Impersonation domains
    const criticalImps = impersonations.filter(r => ['critical', 'high'].includes(r.risk?.toLowerCase()) && r.status === 'registered');
    const mediumImps = impersonations.filter(r => r.risk?.toLowerCase() === 'medium' && r.status === 'registered');
    const lowImps = impersonations.filter(r => ['low', 'safe'].includes(r.risk?.toLowerCase()));

    if (criticalImps.length > 0) {
        fixNow.push({
            title: 'High-risk lookalike domains registered',
            plainLabel: `${criticalImps.length} domain${criticalImps.length !== 1 ? 's' : ''} closely copying your brand are live. These can be used to trick customers into handing over passwords or payment details — investigate and initiate a domain takedown.`,
            module: 'Lookalikes',
            scrollTarget: 'target-domain-threats-card',
        });
    }
    if (mediumImps.length > 0) {
        fixNext.push({
            title: 'Suspicious lookalike domains',
            plainLabel: `${mediumImps.length} registered domain${mediumImps.length !== 1 ? 's' : ''} resemble your brand name. Review each one to determine if it poses a phishing risk.`,
            module: 'Lookalikes',
            scrollTarget: 'target-domain-threats-card',
        });
    }

    // Fake TLD domains
    const criticalFakes = fakeDomains.filter(r => ['critical', 'high'].includes(r.risk?.toLowerCase()) && r.status === 'registered');
    const mediumFakes = fakeDomains.filter(r => r.risk?.toLowerCase() === 'medium' && r.status === 'registered');
    const lowFakes = fakeDomains.filter(r => ['low', 'safe'].includes(r.risk?.toLowerCase()));

    if (criticalFakes.length > 0) {
        fixNow.push({
            title: 'Active fake brand domains',
            plainLabel: `${criticalFakes.length} domain${criticalFakes.length !== 1 ? 's' : ''} using your brand name with a different extension are registered and active. These are commonly used to host phishing pages — report to your legal/security team now.`,
            module: 'Fake TLDs',
            scrollTarget: 'target-domain-threats-card',
        });
    }
    if (mediumFakes.length > 0) {
        fixNext.push({
            title: 'Fake domains to review',
            plainLabel: `${mediumFakes.length} domain variant${mediumFakes.length !== 1 ? 's' : ''} detected with moderate risk. Assess each one and decide whether to pursue a takedown or monitoring.`,
            module: 'Fake TLDs',
            scrollTarget: 'target-domain-threats-card',
        });
    }
    if (lowImps.length + lowFakes.length > 0) {
        monitor.push({
            title: 'Low-risk domain variants',
            plainLabel: `${lowImps.length + lowFakes.length} low-risk domain variant${lowImps.length + lowFakes.length !== 1 ? 's' : ''} detected. Currently no immediate threat — check back periodically for status changes.`,
            module: 'Domains',
            scrollTarget: 'target-domain-threats-card',
        });
    }

    // IP Reputation
 const criticalIPs = ipList.filter(ip => (ip.abuseConfidenceScore ?? 0) > 50);
    const riskyIPs = ipList.filter(ip => (ip.abuseConfidenceScore ?? 0) > 20 && (ip.abuseConfidenceScore ?? 0) <= 50);

    if (criticalIPs.length > 0) {
        fixNow.push({
            title: 'Critical IP abuse scores detected',
            plainLabel: `${criticalIPs.length} IP address(es) have confidence scores above 50%. Potential brand infrastructure abuse detected.`,
            module: 'IP Rep.',
            scrollTarget: 'target-ip-card',
        });
    }else if (riskyIPs.length > 0) {
        fixNext.push({
            title: 'Elevated IP abuse scores',
            plainLabel: `${riskyIPs.length} IP address${riskyIPs.length !== 1 ? 'es' : ''} linked to your domain have above-average abuse scores. Review whether these are legitimately associated with your services or being used for spam.`,
            module: 'IP Rep.',
            scrollTarget: 'target-ip-card',
        });
    } else if (ipList.length > 0) {
        monitor.push({
            title: 'IP reputation clean',
            plainLabel: `All ${ipList.length} IP address${ipList.length !== 1 ? 'es' : ''} linked to your domain have low abuse scores. No action needed — monitor periodically.`,
            module: 'IP Rep.',
            scrollTarget: 'target-ip-card',
        });
    }

    return {
        fixNow: fixNow.slice(0, 5),
        fixNext: fixNext.slice(0, 5),
        monitor: monitor.slice(0, 5),
    };
}

// ─── Brand Protection Overall Severity ───────────────────────────────────────

export function getBrandOverallSeverity({ riskScore = 0, darkWeb = [] }) {
    if (riskScore > 50 || darkWeb.length > 10) return 'critical';
    if (riskScore > 30 || darkWeb.length > 5) return 'high';
    if (riskScore > 15 || darkWeb.length > 0) return 'medium';
    return 'safe';
}

// ─── Network Security Insight ──────────────────────────────────────────────

export function generateNetworkInsight({ riskScore, exposedHosts = [], cves = [], openPorts = [] }) {
    const parts = [];

    const criticalCves = cves.filter(c => ['critical', 'high'].includes(c.severity?.toLowerCase()));
    if (criticalCves.length > 0) {
        parts.push(`Action Required: Several internet-facing hosts expose risky services and protocols associated with known vulnerabilities (${criticalCves.length} critical/high CVEs). Immediate remediation is recommended`);
    } else if (exposedHosts.length > 0) {
        parts.push(`Action Required: Internet-facing hosts expose services to the public internet. Review open ports and ensure no management interfaces are exposed`);
    } else {
        parts.push(`Your network perimeter appears secure with no highly critical exposed services or vulnerabilities detected`);
    }

    return parts.join('. ') + '.';
}

export function generateNetworkPriorityItems({ exposedHosts = [], cves = [], services = [], legacyProtocols = [], misconfigurations = [], openPorts = [], allFindings = [] }) {
    const fixNow = [];
    const fixNext = [];
    const monitor = [];

    // Critical/High CVEs
    const criticalCves = cves.filter(c => ['critical', 'high'].includes(c.severity?.toLowerCase()));
    if (criticalCves.length > 0) {
        fixNow.push({
            title: `Patch ${criticalCves.length} Critical/High CVEs`,
            plainLabel: `Identified ${criticalCves.length} high-severity vulnerabilities in exposed services. Attackers could exploit these to compromise your infrastructure.`,
            module: 'CVE',
            scrollTarget: null,
        });
    }

    // Risky management ports
    const riskyHosts = exposedHosts.filter(h => (h.highRiskServices || 0) > 0);
    if (riskyHosts.length > 0) {
        fixNow.push({
            title: `Close management ports on ${riskyHosts.length} hosts`,
            plainLabel: `Services like RDP, SSH, or SMB are exposed to the internet on ${riskyHosts.length} hosts. Restrict access using a VPN or IP whitelist.`,
            module: 'Exposure',
            scrollTarget: null,
        });
    }

    // Legacy Protocols
    const highRiskProtos = legacyProtocols.filter(p => ['critical', 'high'].includes(p.severity?.toLowerCase()));
    if (highRiskProtos.length > 0) {
        fixNow.push({
            title: `Disable ${highRiskProtos.length} legacy protocols`,
            plainLabel: `Outdated or unencrypted protocols like Telnet, FTP, or SMBv1 are exposed. Disable them to prevent interception and relay attacks.`,
            module: 'Configuration',
            scrollTarget: null,
        });
    }

    // Outdated Services
    const outdatedServices = services.filter(s => s.outdated);
    if (outdatedServices.length > 0) {
        fixNext.push({
            title: `Update ${outdatedServices.length} outdated services`,
            plainLabel: `Found ${outdatedServices.length} exposed services running old versions. Update them to the latest stable versions to prevent exploitation.`,
            module: 'Service',
            scrollTarget: null,
        });
    }

    // Misconfigurations
    if (misconfigurations.length > 0) {
        fixNext.push({
            title: `Resolve ${misconfigurations.length} network misconfigurations`,
            plainLabel: `Issues like banner information disclosure or weak default settings were detected. Harden your configurations.`,
            module: 'Configuration',
            scrollTarget: null,
        });
    }

    // Open Ports Monitor
    if (openPorts.length > 0) {
        monitor.push({
            title: `Track ${openPorts.length} open ports`,
            plainLabel: `Monitor newly opened ports on your external attack surface to ensure no unauthorized services are exposed.`,
            module: 'Ports',
            scrollTarget: null,
        });
    }

    return {
        fixNow: fixNow.slice(0, 5),
        fixNext: fixNext.slice(0, 5),
        monitor: monitor.slice(0, 5),
    };
}

export function getNetworkOverallSeverity({ riskScore = 0, cves = [], exposedHosts = [] }) {
    if (riskScore > 75) return 'critical';
    if (riskScore > 50) return 'high';
    if (riskScore > 25) return 'medium';
    return 'low';
}


/**
 * Domain Security Risk Score Calculator
 *
 * Scoring logic sourced from the Guardian Gaze Enterprise Risk Calculation spreadsheet.
 * Each module has a maximum weight and specific point values per condition.
 *
 * ── Module Weights ──────────────────────────────────────────────────────────────
 *   DMARC:      22 pts max
 *   SSL:        18 pts max
 *   SPF:        15 pts max
 *   DKIM:       15 pts max
 *   Transport:  12 pts max
 *   MX Records: 10 pts max
 *   Mail Provider: 8 pts max
 * ────────────────────────────────────────────────────────────────────────────────
 */

// ── DMARC (Weight: 22) ─────────────────────────────────────────────────────────
// Missing DMARC record            → 22   (Critical)
// p=none — not enforced           → 11   (Medium)
// p=quarantine — partial          → 5.5  (Low)
// p=reject — fully enforced       → 0    (Safe)
function dmarcPoints(data) {
    if (!data?.result) return { points: 22, label: 'DMARC record missing', level: 'Critical' };

    const hasDmarc = data.result.has_dmarc;
    if (!hasDmarc) return { points: 22, label: 'DMARC record missing', level: 'Critical' };

    const policy = data.result.policy?.toLowerCase();
    if (policy === 'none')        return { points: 11, label: 'DMARC not enforced (p=none)', level: 'Medium' };
    if (policy === 'quarantine')  return { points: 5.5, label: 'DMARC partially enforced (quarantine)', level: 'Low' };
    // p=reject — fully enforced
    return { points: 0, label: null, level: 'Safe' };
}

// ── SSL (Weight: 18) ────────────────────────────────────────────────────────────
// Expired certificate                      → 18    (Critical)
// Expiring ≤ 30 days / Weak protocol       → 13.5  (High)
// Minor misconfiguration / weak cipher     → 9     (Medium)
// Valid & strong                           → 0     (Safe)
function sslPoints(data) {
    if (!data?.result) return { points: 18, label: 'SSL certificate not detected', level: 'Critical' };

    const sev = data.result.severity?.toLowerCase();
    if (sev === 'critical') return { points: 18, label: data.result.title || 'SSL certificate expired', level: 'Critical' };
    if (sev === 'high')     return { points: 13.5, label: data.result.title || 'SSL expiring soon or weak protocol', level: 'High' };
    if (sev === 'medium')   return { points: 9, label: data.result.title || 'SSL minor misconfiguration', level: 'Medium' };
    return { points: 0, label: null, level: 'Safe' };
}

// ── SPF (Weight: 15) ────────────────────────────────────────────────────────────
// Missing SPF record                    → 15    (Critical)
// Soft fail (~all) / permissive policy  → 11.3  (High)
// Neutral / overly broad                → 7.5   (Medium)
// Hard fail (-all) configured           → 0     (Safe)
function spfPoints(data) {
    if (!data?.result) return { points: 15, label: 'SPF record missing', level: 'Critical' };

    const sev = data.result.severity?.toLowerCase();
    if (sev === 'critical') return { points: 15, label: data.result.title || 'SPF record missing', level: 'Critical' };
    if (sev === 'high')     return { points: 11.3, label: data.result.title || 'SPF soft fail (~all)', level: 'High' };
    if (sev === 'medium')   return { points: 7.5, label: data.result.title || 'SPF neutral / overly broad', level: 'Medium' };
    return { points: 0, label: null, level: 'Safe' };
}

// ── DKIM (Weight: 15) ───────────────────────────────────────────────────────────
// Missing / not configured     → 15    (Critical)
// Weak key (< 1024-bit)        → 11.3  (High)
// Misconfigured selector       → 7.5   (Medium)
// Valid & strong                → 0     (Safe)
function dkimPoints(data) {
    if (!data?.result) return { points: 15, label: 'DKIM not configured', level: 'Critical' };

    const sev = data.result.severity?.toLowerCase();
    if (sev === 'critical') return { points: 15, label: data.result.title || 'DKIM missing / not configured', level: 'Critical' };
    if (sev === 'high')     return { points: 11.3, label: data.result.title || 'DKIM weak key detected', level: 'High' };
    if (sev === 'medium')   return { points: 7.5, label: data.result.title || 'DKIM misconfigured selector', level: 'Medium' };
    return { points: 0, label: null, level: 'Safe' };
}

// ── Transport / MTA-STS (Weight: 12) ────────────────────────────────────────────
// No MTA-STS / transport security absent  → 12  (Critical)
// Partial / degraded configuration        → 9   (High)
// Minor transport issues                  → 6   (Medium)
// Fully secure transport                  → 0   (Safe)
function transportPoints(data) {
    if (!data?.result) return { points: 12, label: 'MTA-STS / transport security absent', level: 'Critical' };

    const sev = data.result.severity?.toLowerCase();
    if (sev === 'critical') return { points: 12, label: data.result.title || 'Transport security absent', level: 'Critical' };
    if (sev === 'high')     return { points: 9, label: data.result.title || 'Partial / degraded transport config', level: 'High' };
    if (sev === 'medium')   return { points: 6, label: data.result.title || 'Minor transport issues', level: 'Medium' };
    return { points: 0, label: null, level: 'Safe' };
}

// ── MX Records (Weight: 10) ─────────────────────────────────────────────────────
// No MX records found               → 10   (Critical)
// Misconfigured MX records           → 7.5  (High)
// Non-standard / low priority issues → 5    (Medium)
// Valid MX configuration             → 0    (Safe)
function mxPoints(data) {
    if (!data?.result) return { points: 10, label: 'No MX records found', level: 'Critical' };

    const sev = data.result.severity?.toLowerCase();
    if (sev === 'critical') return { points: 10, label: data.result.title || 'No MX records found', level: 'Critical' };
    if (sev === 'high')     return { points: 7.5, label: data.result.title || 'Misconfigured MX records', level: 'High' };
    if (sev === 'medium')   return { points: 5, label: data.result.title || 'Non-standard MX issues', level: 'Medium' };
    return { points: 0, label: null, level: 'Safe' };
}

// ── Mail Provider (Weight: 8) ───────────────────────────────────────────────────
// High-risk / unknown provider   → 8  (Critical)
// Moderate-risk provider         → 6  (High)
// Low-risk provider              → 4  (Medium)
// Trusted / reputable provider   → 0  (Safe)
function providerPoints(data) {
    if (!data?.result) return { points: 0, label: null, level: 'Safe' };

    const sev = data.result.severity?.toLowerCase();
    if (sev === 'critical') return { points: 8, label: data.result.title || 'High-risk / unknown mail provider', level: 'Critical' };
    if (sev === 'high')     return { points: 6, label: data.result.title || 'Moderate-risk mail provider', level: 'High' };
    if (sev === 'medium')   return { points: 4, label: data.result.title || 'Low-risk mail provider', level: 'Medium' };
    return { points: 0, label: null, level: 'Safe' };
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * @param {{ spf, dkim, dmarc, ssl, mts, mxRecords, mailProvider }} domainState
 * @returns {{ riskScore: number, riskLevel: string, riskBreakdown: Array }}
 */
export function calcDomainRiskScore({ spf, dkim, dmarc, ssl, mts, mxRecords, mailProvider } = {}) {
    const modules = [
        dmarcPoints(dmarc),
        sslPoints(ssl),
        spfPoints(spf),
        dkimPoints(dkim),
        transportPoints(mts),
        mxPoints(mxRecords),
        providerPoints(mailProvider),
    ];

    const breakdown = [];
    let total = 0;

    for (const mod of modules) {
        total += mod.points;
        if (mod.label) breakdown.push({ label: mod.label, points: mod.points, level: mod.level });
    }

    const riskScore = Math.round(Math.min(total, 100));
    const riskLevel = riskScore === 0 ? 'Safe'
        : riskScore < 30              ? 'Low'
        : riskScore <= 50             ? 'Medium'
        :                               'High';

    return { riskScore, riskLevel, riskBreakdown: breakdown };
}

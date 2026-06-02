// ─── Network Security Data Transform & Utilities ─────────────────────────────
// Converts the raw API scan response into the UI-ready data structure.
// All network-specific parsing lives here — pages/components stay clean.

// ─── Raw data sanitizer ───────────────────────────────────────────────────────
// Strips internal database / lifecycle fields before passing JSON to the UI.
// Only security-relevant fields are surfaced to end users.

const INTERNAL_FIELDS = new Set([
    'id', 'domain_id', 'company_id', 'job_id', 'target_ip', 'domain',
    'status', 'source', 'started_at', 'completed_at', 'submitted_at',
    'created_at', 'updated_at',
]);

const RAW_RESULT_INTERNAL = new Set([
    'job_id', 'target_input', 'started_at', 'completed_at', 'submitted_at', 'shodan_done_at',
]);

export function sanitizeRawData(rawData) {
    if (!rawData || typeof rawData !== 'object') return null;

    const cleaned = {};
    for (const [key, value] of Object.entries(rawData)) {
        if (INTERNAL_FIELDS.has(key)) continue;

        if (key === 'raw_result' && value && typeof value === 'object') {
            const filteredResult = {};
            for (const [rk, rv] of Object.entries(value)) {
                if (!RAW_RESULT_INTERNAL.has(rk)) filteredResult[rk] = rv;
            }
            cleaned[key] = filteredResult;
        } else {
            cleaned[key] = value;
        }
    }
    return cleaned;
}

const MANAGEMENT_PORTS = new Set([22, 23, 3389, 5900, 445, 139, 5985, 5986]);
const HIGH_RISK_PORTS   = new Set([22, 23, 21, 3389, 445, 139, 5900, 1433, 3306, 5432, 27017, 6379, 9200, 1521, 8080, 8443]);

const DB_PORTS = {
    3306: 'MySQL', 5432: 'PostgreSQL', 27017: 'MongoDB',
    6379: 'Redis', 9200: 'Elasticsearch', 1521: 'Oracle', 1433: 'MSSQL',
};

const LEGACY_PROTO_MAP = {
    23:  { name: 'Telnet', severity: 'critical' },
    21:  { name: 'FTP',    severity: 'high' },
    139: { name: 'SMBv1', severity: 'high' },
};

const PORT_RISK_MAP = {
    3389: 'critical', 23: 'critical', 5900: 'critical',
    22: 'high', 445: 'high', 139: 'high', 21: 'high', 1433: 'high',
    3306: 'high', 5432: 'high', 27017: 'high', 6379: 'high',
    8080: 'medium', 8443: 'medium', 25: 'medium',
};

const COMMON_PORT_NAMES = {
    22: 'SSH', 80: 'HTTP', 443: 'HTTPS', 23: 'Telnet', 21: 'FTP',
    3389: 'RDP', 445: 'SMB', 3306: 'MySQL', 5432: 'PgSQL',
    27017: 'Mongo', 6379: 'Redis', 8080: 'HTTP-Alt', 25: 'SMTP',
    9200: 'Elastic', 1521: 'Oracle', 5900: 'VNC', 1433: 'MSSQL',
};

export function portRiskLevel(port) {
    return PORT_RISK_MAP[Number(port)] || 'info';
}

export function portDisplayName(port, serviceName) {
    return serviceName || COMMON_PORT_NAMES[Number(port)] || '';
}

export function isManagementPort(port) {
    return MANAGEMENT_PORTS.has(Number(port));
}

export function isHighRiskPort(port) {
    return HIGH_RISK_PORTS.has(Number(port));
}

// ─── Main transform ───────────────────────────────────────────────────────────

export function transformNetworkData(rawData) {
    if (!rawData) return null;

    // Backend nests scan details under `scan` key; fallback to flat for backward compat
    const raw             = rawData.scan || rawData;
    const targetIp        = raw.target_ip;
    const shodanMeta      = raw.shodan_metadata  || {};
    const serviceDetails  = raw.service_details  || [];
    const nmapConfirmed   = raw.nmap_confirmed_open        || [];
    const shodanPorts     = raw.shodan_reported_ports      || [];
    const staleInShodan   = raw.stale_in_shodan            || [];
    const complianceCrit  = raw.compliance_critical_open   || [];
    const rawResult       = raw.raw_result || {};
    const knownVulns      = shodanMeta.known_vulns || [];
    // Backend findings may be at top-level or nested under scan
    const backendFindings = rawData.findings || raw.findings || [];

    // ── Exposed Hosts ─────────────────────────────────────────────────────────
    const mgmtCount    = serviceDetails.filter(s => isManagementPort(s.port)).length;
    const highRiskCount = serviceDetails.filter(s => isHighRiskPort(s.port)).length;

    let topFinding = null;
    if (highRiskCount > 0) {
        topFinding = `${highRiskCount} high-risk service(s) detected`;
    } else if (complianceCrit.length > 0) {
        topFinding = `Compliance ports open: ${complianceCrit.join(', ')}`;
    }

    const exposedHosts = targetIp
        ? [{
            host:             targetIp,
            status:           'Live',
            openPorts:        nmapConfirmed.length,
            highRiskServices: mgmtCount,
            topFinding:       topFinding || 'No high-risk services detected',
            org:              shodanMeta.org || 'Unknown',
            hostnames:        shodanMeta.hostnames || [],
        }]
        : [];

    // ── Open Ports (enhanced) ─────────────────────────────────────────────────
    const allPortNums = [...new Set([...nmapConfirmed, ...shodanPorts, ...complianceCrit])];

    const openPorts = allPortNums.map(port => {
        const svc = serviceDetails.find(s => s.port === port);
        return {
            port,
            count:             1,
            confirmed:         nmapConfirmed.includes(port),
            shodanOnly:        shodanPorts.includes(port) && !nmapConfirmed.includes(port),
            stale:             staleInShodan.includes(port),
            complianceCritical: complianceCrit.includes(port),
            service:           svc?.name || '',
            riskLevel:         portRiskLevel(port),
        };
    });

    // ── Services ──────────────────────────────────────────────────────────────
    const services = serviceDetails.map(s => ({
        name:      s.name    || s.product || 'Unknown',
        version:   s.version || s.extrainfo || '—',
        protocol:  s.transport || 'tcp',
        count:     1,
        outdated:  false,
        port:      s.port,
        state:     s.state,
        product:   s.product,
        riskLevel: portRiskLevel(s.port),
    }));

    // ── CVEs from Shodan metadata ─────────────────────────────────────────────
    const cves = knownVulns.map(v => {
        const vuln = typeof v === 'string' ? { id: v } : (v || {});
        return {
            id:               vuln.cve_id || vuln.id || String(vuln),
            severity:         vuln.severity || 'Medium',
            service:          vuln.service  || (serviceDetails[0]?.name || 'Unknown'),
            affected:         targetIp || '—',
            exploitRelevance: vuln.exploit_relevance || vuln.exploitRelevance || 'Normal',
        };
    });

    // ── Legacy / Risky Protocols ──────────────────────────────────────────────
    const legacyProtocols = [];
    for (const [portNum, info] of Object.entries(LEGACY_PROTO_MAP)) {
        if (nmapConfirmed.includes(Number(portNum))) {
            legacyProtocols.push({ example: info.name, affected: targetIp, severity: info.severity });
        }
    }

    // ── Unexpected Exposure ───────────────────────────────────────────────────
    const unexpectedExposure = [];
    const dbsExposed = Object.entries(DB_PORTS)
        .filter(([port]) => nmapConfirmed.includes(Number(port)))
        .map(([, name]) => name);
    if (dbsExposed.length > 0) {
        unexpectedExposure.push({ name: 'Databases', examples: dbsExposed.join(', ') });
    }

    // ── Misconfigurations ─────────────────────────────────────────────────────
    const misconfigurations = [];
    if (serviceDetails.some(s => s.product || s.extrainfo)) {
        misconfigurations.push({
            title: 'Service banner information disclosure',
            desc:  'Service banners are revealing software version details to potential attackers.',
        });
    }
    if (nmapConfirmed.includes(80) && nmapConfirmed.includes(443)) {
        misconfigurations.push({
            title: 'HTTP and HTTPS both exposed',
            desc:  'Ensure port 80 redirects to HTTPS and does not serve sensitive content.',
        });
    }

    // ── Exposure Overview ─────────────────────────────────────────────────────
    const exposureOverview = {
        liveHosts:            exposedHosts.length,
        openPorts:            nmapConfirmed.length,
        exposedServices:      serviceDetails.filter(s => s.state === 'open').length,
        remoteAdminInterfaces: mgmtCount,
    };

    // ── Services Summary ──────────────────────────────────────────────────────
    const critHighCves = cves.filter(c => ['critical', 'high'].includes(c.severity?.toLowerCase())).length;
    const servicesSummary = {
        fingerprints:    serviceDetails.filter(s => s.name || s.product).length,
        outdated:        services.filter(s => s.outdated).length,
        cvesMatched:     cves.length,
        criticalHighCves: critHighCves,
    };

    // ── Issues Summary ────────────────────────────────────────────────────────
    const allIssues = [
        ...cves.map(c => ({ severity: c.severity })),
        ...legacyProtocols.map(p => ({ severity: p.severity })),
    ];
    const issuesSummary = {
        total:    allIssues.length,
        critical: allIssues.filter(i => i.severity?.toLowerCase() === 'critical').length,
        high:     allIssues.filter(i => i.severity?.toLowerCase() === 'high').length,
        medium:   allIssues.filter(i => i.severity?.toLowerCase() === 'medium').length,
        low:      allIssues.filter(i => i.severity?.toLowerCase() === 'low').length,
    };

    // ── Scan Metadata ─────────────────────────────────────────────────────────
    const scanMeta = {
        domain:        raw.domain,
        targetIp,
        strategy:      raw.scan_strategy,
        shodanOrg:     shodanMeta.org        || 'Unknown',
        shodanHostnames: shodanMeta.hostnames || [],
        lastUpdate:    shodanMeta.last_update,
        startedAt:     rawResult.started_at,
        completedAt:   rawResult.completed_at,
        submittedAt:   rawResult.submitted_at,
        shodanDoneAt:  rawResult.shodan_done_at,
    };

    return {
        exposedHosts,
        openPorts,
        services,
        cves,
        exposureOverview,
        servicesSummary,
        issuesSummary,
        legacyProtocols,
        unexpectedExposure,
        misconfigurations,
        tls:                  { protocols: [], ciphers: [], certificates: {} },
        scanMeta,
        complianceCriticalPorts: complianceCrit,
        staleInShodan,
        shodanReportedPorts:  shodanPorts,
        nmapConfirmedPorts:   nmapConfirmed,
        findings:             backendFindings,
    };
}

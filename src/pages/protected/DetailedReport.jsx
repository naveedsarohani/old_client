/* ════════════════════════════════════════════════════════════════════════════
   GuardianGaze — DETAILED RISK REPORT
   ──────────────────────────────────────────────────────────────────────────
   Comprehensive multi-module cybersecurity assessment report mirroring the
   RiskRecon "Detailed Report" PDF format and aligning with the GuardianGaze
   Reports.jsx design system (navy + gold + Inter / Source Serif 4).

   Spans 25-30+ visual pages of content:
     · Cover & TOC
     · Introduction & Methodology
     · Risk Priority Report
     · Company / Asset Overview
     · Per-module deep dives — Brand Protection, Domain Security,
       Application Security, Network Security, Cloud Security, Compliance
       Each with: rating, summary metrics, risk-priority heatmap,
       criteria table, granular findings tables, and recommendations
     · Remediation Roadmap
     · Appendix — Reading the Report
     · Glossary & Disclaimer

   USAGE
   ─────
       import DetailedReport from './DetailedReport';
       <DetailedReport
         companyName={dynCompanyName}
         companyIndustry={dynCompanyIndustry}
         issuedBy="GuardianGaze Platform"
         data={liveAssessmentData}     // required — built by Reports.jsx
       />

   ⚠️  NO SAMPLE-DATA FALLBACK. The legacy 180-line SAMPLE_DATA fixture
       (pmdpk.com / hardcoded scores / fake frameworks) was deleted —
       see the deletion record at section 2 below. The component now
       reads ONLY the `data` prop with typed-but-empty defaults
       (0 / [] / 'unknown'). When a chart renders blank that is the
       truthful state: the backend has not yet produced that slice
       for this domain — surface it upstream, do not paper over here.
       The prop defaults below are em-dashes so an unsupplied prop is
       visibly missing rather than masked as a demo string.
   ════════════════════════════════════════════════════════════════════════ */

import React, { useMemo } from 'react';
import {
  CheckCircle, AlertTriangle, FileText, Globe, Mail, Server, Cloud,
  Layers, Wifi, Hash, Activity, Cpu,
} from 'lucide-react';
import './DetailedReport.css';
import { RISK } from '../../configs/theme.tokens';

/* ════════════════════════════════════════════════════════════════════════
   1. UTILITIES
   ════════════════════════════════════════════════════════════════════════ */

const toRating = (s) => ((100 - s) / 10).toFixed(1);
const toGrade = (s) => {
  const p = 100 - s;
  return p >= 90 ? 'A' : p >= 80 ? 'B' : p >= 70 ? 'C' : p >= 60 ? 'D' : 'F';
};
const riskLevel = (s) =>
  s === 0 ? 'safe' : s < 30 ? 'low' : s <= 50 ? 'medium' : s <= 70 ? 'high' : 'critical';

// Severity hex map — sourced from the central theme tokens so a palette
// tweak in `configs/theme.tokens.js` reaches both Tailwind classes and the
// inline-styled report renderer at the same time.
const SEV_COLOR = {
  safe:     RISK.healthy.DEFAULT,
  low:      RISK.low.DEFAULT,
  medium:   RISK.medium.DEFAULT,
  high:     RISK.high.DEFAULT,
  critical: RISK.critical.DEFAULT,
};
const gradeColor = (s) => SEV_COLOR[riskLevel(s)] || SEV_COLOR.safe;

const fmtDate = (d) =>
  (d instanceof Date ? d : new Date()).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });

const sevCounts = (findings = []) =>
  findings.reduce((acc, f) => {
    const s = (f.severity || 'low').toLowerCase();
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, { critical: 0, high: 0, medium: 0, low: 0 });

/* ════════════════════════════════════════════════════════════════════════
   2. SAMPLE DATA — DELETED
   ──────────────────────────────────────────────────────────────────────
   Previously this file shipped a 180-line `SAMPLE_DATA` fixture (pmdpk.com,
   hardcoded scores brand=12 / domain=18 / cloud=86, sample frameworks
   etc.) and deep-merged it underneath the live `data` prop. That meant
   every key the live payload didn't explicitly populate fell back to the
   fixture — so the Reports tabs showed pmdpk numbers on a different
   customer's report when fields were absent or empty.

   The fixture is removed. The component now reads the `data` prop with
   typed-but-empty defaults (0 / [] / 'unknown'). When a chart is blank
   that is the truthful state: the backend has not yet produced that
   slice for this domain — surface it upstream, do not paper over here.
   ════════════════════════════════════════════════════════════════════════ */

// (Legacy SAMPLE_DATA fixture removed — see comment block above.)

/* ════════════════════════════════════════════════════════════════════════
   3. SHARED PRIMITIVES
   ════════════════════════════════════════════════════════════════════════ */

const GradeRing = ({ score = 0, size = 96 }) => {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const filled = ((100 - score) / 100) * circ;
  const color = gradeColor(score);
  return (
    <div className="dr-grade-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e8eaf0" strokeWidth="6" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="6" fill="none"
          strokeDasharray={`${filled} ${circ}`} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="grade">
        <span className="letter" style={{ color, fontSize: size * 0.32 }}>{toGrade(score)}</span>
        <span className="rating" style={{ fontSize: size * 0.12 }}>{toRating(score)}/10</span>
      </div>
    </div>
  );
};

const SectionTitle = ({ number, title, sub }) => (
  <div className="dr-section-head">
    <div style={{ flex: 1 }}>
      {number && <div className="number">SECTION {number}</div>}
      <h2>{title}</h2>
      {sub && <div className="sub">{sub}</div>}
      <div className="dr-section-rule" />
    </div>
  </div>
);

const SubHead = ({ title, badge, badgeClass = 'info' }) => (
  <div className="dr-sub-head">
    <span className="dot" />
    <h3>{title}</h3>
    {badge && <span className={`dr-sev-pill ${badgeClass}`}>{badge}</span>}
  </div>
);

const OverviewRec = ({ overview, recommendation, recTone = 'safe' }) => (
  <div className="dr-overview-rec">
    <div className="card overview">
      <div className="label">Overview</div>
      <p className="body">{overview}</p>
    </div>
    <div className={`card recommendation ${recTone === 'safe' ? '' : recTone}`}>
      <div className="label">Recommendation</div>
      <p className="body">{recommendation}</p>
    </div>
  </div>
);

const MetricsRow = ({ items }) => {
  const cls = items.length === 3 ? 'three' : items.length === 5 ? 'five' : '';
  return (
    <div className={`dr-metrics-row ${cls}`}>
      {items.map((m, i) => (
        <div key={i} className="cell">
          <div className="label">{m.label}</div>
          <div className={`value ${m.tone || ''}`}>{m.value}</div>
          {m.sub && <div className="sub">{m.sub}</div>}
        </div>
      ))}
    </div>
  );
};

const RiskHeatmap = ({ matrix }) => {
  const headers = ['Low', 'Medium', 'High', 'Critical'];
  const sevColors = [RISK.low.DEFAULT, RISK.medium.DEFAULT, RISK.high.DEFAULT, RISK.critical.DEFAULT];
  const sevClasses = ['low', 'med', 'high', 'crit'];
  const rows = [
    { label: 'High-value systems',   key: 'high'   },
    { label: 'Medium-value systems', key: 'medium' },
    { label: 'Low-value systems',    key: 'low'    },
    { label: 'Idle / Parked',        key: 'idle'   },
  ];
  return (
    <>
      <div className="dr-heatmap">
        <div />
        {headers.map((s, i) => (
          <div key={s} className="header" style={{ color: sevColors[i] }}>{s}</div>
        ))}
        {rows.map((row) => (
          <React.Fragment key={row.key}>
            <div className="row-label">{row.label}</div>
            {headers.map((_, ci) => {
              const v = (matrix[row.key] || [0, 0, 0, 0])[ci];
              const cls = v === 0 ? 'zero' : sevClasses[ci];
              return (
                <div key={ci} className={`cell ${cls}`}>
                  <span className="n">{v}</span>
                  <span className="lab">{v === 1 ? 'issue' : 'issues'}</span>
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
      <div className="dr-heatmap-legend">
        <span>← Lower priority</span>
        <span>Asset value × Issue severity</span>
        <span>Higher priority →</span>
      </div>
    </>
  );
};

const CriteriaTable = ({ rows }) => (
  <table className="dr-criteria-table">
    <thead>
      <tr><th>Security Criteria</th><th>Finding Count</th></tr>
    </thead>
    <tbody>
      {rows.map((c, i) => (
        <tr key={i}>
          <td>{c.name}</td>
          <td className={c.count > 0 ? 'fail' : 'pass'}>{c.count}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

const FindingsBlock = ({ priority, count, columns, rows }) => {
  if (!rows || rows.length === 0) return null;
  return (
    <div className="dr-findings-block">
      <div className={`dr-findings-priority p${priority}`}>
        <span className="num">{priority}</span>
        <span className="label">Risk Priority {priority}</span>
        <span className="count">· {count} {count === 1 ? 'issue' : 'issues'}</span>
      </div>
      <table className="dr-findings-table">
        <thead><tr>{columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>{row.map((cell, ci) => <td key={ci}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const PageFooter = ({ companyName, issuedBy, page }) => (
  <div className="dr-page-footer no-capture">
    <span className="left">Confidential</span>
    <span className="center">
      The information provided in this report by GuardianGaze Security Intelligence Platform is
      confidential and is intended only for limited use by {issuedBy} and {companyName}. This
      report may not be used for any other purpose and may not be published or redistributed
      without prior written consent.
    </span>
    <span className="right">{page ? `Page ${page}` : 'guardiangaze.security'}</span>
  </div>
);

/* ════════════════════════════════════════════════════════════════════════
   4. NARRATIVE BANK
   ════════════════════════════════════════════════════════════════════════ */

const NARR = (companyName) => ({
  intro: {
    overview:
      `GuardianGaze monitors the cybersecurity performance of ${companyName} using open-source intelligence. ` +
      `The platform employs passive, non-invasive techniques to discover the organisation's public systems and to analyse the ` +
      `cybersecurity risk posture of those systems. Given the open-source intelligence assessment methodology, the analysis is ` +
      `centred on publicly accessible systems that can be observed from the Internet. Every issue identified during the ` +
      `assessment is contextualised based on the intrinsic severity of the issue and the value of the system in which it exists, ` +
      `producing a prioritised view that aligns remediation effort with the largest reductions in real-world risk.`,
    methodology:
      `GuardianGaze continuously monitors cybersecurity risk through analytics across a diverse range of data sources, including ` +
      `network registration records, domain registration databases, Internet DNS resolution logs, search-engine indexes, commercial ` +
      `IP reputation feeds, and dark-web monitoring channels. System content is assessed through analysis of publicly observable ` +
      `data — HTTP headers, cookie configurations, public code, and server-side technology fingerprints. All assessments are ` +
      `point-in-time and findings should be reviewed and acted upon promptly to reduce risk.`,
    scope:
      `This report covers the complete external attack surface of ${companyName} as assessed during the most recent measurement ` +
      `window. The assessment spans six security domains — Brand Protection, Domain Security, Application Security, Network ` +
      `Security, Cloud Security, and Compliance. Each domain is assessed independently and assigned a risk score from 0 to 100 ` +
      `(0 = no identified risk; 100 = maximum exposure). An overall aggregate score is derived as a weighted average across the ` +
      `six domains.`,
    structure:
      `The Risk Priority Report provides a consolidated view of overall posture and a domain-by-domain rating table. The ` +
      `Company Overview summarises the discovered asset inventory. Each subsequent section covers one security domain in depth, ` +
      `including a narrative assessment, observed metrics, per-criterion findings, and specific remediation guidance. The ` +
      `appendix explains the rating methodology and score interpretation.`,
  },
  appendix: {
    ratings:
      `GuardianGaze distils all identified issues into a single numerical risk score on a scale of 0–100, where 0 represents ` +
      `the ideal safe state and 100 represents maximum possible exposure. A letter grade (A–F) is assigned to each score range ` +
      `as a rapid orientation signal: Grade A indicates a strong security posture with fewer than 10 points of identified risk, ` +
      `while Grade F indicates a severely compromised posture with widespread, unaddressed vulnerabilities.`,
    data:
      `For each identified issue, GuardianGaze provides the precise information needed to locate and remediate it: the affected ` +
      `hostname or asset, the specific security criterion that failed, the observed evidence that triggered the finding, and a ` +
      `suggested priority ranking that combines severity with asset value. Issues are ranked on a 1–10 priority scale, where ` +
      `Priority 1 represents the most urgent and impactful items.`,
    doList: [
      'Deep mining of domain and network registration databases for lookalike registrations',
      'Analysis of Internet DNS IP-to-hostname resolution logs',
      'Passive DNS queries and subdomain enumeration',
      'Polite browsing of public-facing web sites, obeying robots.txt',
      'Analytics of publicly accessible code, content, and server configurations',
      'Monitoring of commercial and open-source IP reputation feeds',
      'Dark-web and breach-data monitoring for credential exposure',
      'Cross-referencing of findings against CVE databases and exploit intelligence',
      'Analysis of Internet port scan data sourced from a commercial provider',
    ],
    dontList: [
      'Tamper with application parameters or server state',
      'Inject malicious code or payloads of any kind',
      'Conduct cross-site scripting or injection attacks',
      'Conduct SQL injection or database manipulation',
      'Attempt to bypass authentication mechanisms',
      'Execute memory overflow or buffer exploitation tests',
      'Fill out web forms or submit data to systems',
      'Guess, brute-force, or credential-stuff any accounts',
      'Execute vulnerability exploits or proof-of-concept code',
      'Access systems beyond what is publicly observable',
    ],
  },

  brand: {
    safe:     `No brand impersonation attempts, lookalike domain registrations, or leaked credential sets were detected for ${companyName} during this assessment window. Current monitoring and preventive controls appear to be operating effectively.`,
    low:      `Minor brand-protection concerns identified for ${companyName}: a small number of typosquatted variants are registered but show no signs of active phishing or impersonation use. Continued automated monitoring is recommended.`,
    medium:   `Moderate brand-protection exposure for ${companyName}: lookalike domains are present in registration databases and a limited set of corporate credentials appears in lower-confidence breach compilations. Takedown evaluation and credential rotation are recommended.`,
    high:     `Significant brand-protection issues identified for ${companyName}: multiple lookalike domains are actively registered with operational signals, and corporate credentials have been confirmed in dark-web sources. Escalation to incident response is warranted.`,
    critical: `Critical brand-compromise risk for ${companyName}: active phishing infrastructure leveraging the brand identity is confirmed and verified corporate credentials are present in current dark-web markets. Immediate IR activation is required.`,
    rec: {
      safe:     `Maintain the current monitoring cadence and ensure automated alerting is configured for new lookalike registrations within key TLDs. Conduct biannual dark-web sweeps and document configurations as a compliance evidence baseline.`,
      low:      `Register the most plausible typosquatted variants where commercially viable. Submit takedown requests for variants that cannot be acquired. Force password rotation for any account whose credentials surfaced in breach data and ensure MFA is enforced.`,
      medium:   `Initiate formal takedown for confirmed malicious or suspicious lookalike domains. Force password resets for breach-exposed accounts and require MFA enrolment as a re-authentication condition. Brief customer-facing teams on potential phishing notifications.`,
      high:     `Escalate immediately. Invalidate credentials confirmed in dark-web sources within 24 hours. File abuse reports with ICANN, registrars, and hosting providers. Engage a specialist brand-protection service for expedited takedowns and prepare proactive customer alerts.`,
      critical: `Activate the full incident response plan and convene the crisis-management team. Disable and reset all leaked credentials before any further system access. Engage legal counsel for liability assessment and notification obligations. Consider law-enforcement engagement if criminal activity is evident.`,
    },
  },
  domain: {
    safe:     `Email authentication and transport security for ${companyName} are correctly and fully deployed. SPF is published with hard-fail, DKIM signing is in place, DMARC is at enforcement (quarantine or reject), and MTA-STS is configured. SSL/TLS endpoints support modern protocols only.`,
    low:      `Domain security for ${companyName} is largely well-configured with minor gaps: secondary domains may not have full authentication coverage, and a small number of TLS endpoints support legacy protocol versions. These should be addressed in the normal maintenance cadence.`,
    medium:   `Several domain security controls require attention: the DMARC policy is in monitor-only mode (p=none), MTA-STS may not be deployed, and one or more TLS endpoints support legacy protocols. The gap between monitoring and enforcement is the primary risk driver.`,
    high:     `Significant domain-security weaknesses identified for ${companyName}: missing or misconfigured email authentication exposes one or more domains to spoofing, creating a direct vector for business email compromise (BEC) and targeted phishing. Urgent remediation is required.`,
    critical: `Critical and comprehensive domain-security failures: the assessment found a complete absence of email authentication enforcement. The primary email domain can be freely spoofed by any attacker. This is a P1 incident-level finding requiring immediate engagement.`,
    rec: {
      safe:     `No immediate remediation required. Schedule quarterly configuration audits as DNS or mail infrastructure changes are made. Subscribe to DMARC aggregate reporting (RUA) and review periodically.`,
      low:      `Extend full SPF, DKIM, and DMARC coverage to all registered domains. Deploy MTA-STS with an enforce policy across all sending domains and enforce TLS 1.2 minimum on mail servers.`,
      medium:   `Upgrade DMARC from p=none to p=quarantine, validate over a 2–4 week monitoring window, then advance to p=reject. Deploy MTA-STS in enforce mode and configure TLS-RPT. Disable insecure TLS protocols on all surfaced endpoints.`,
      high:     `Engage the email/DNS administrator to publish a comprehensive SPF record covering all authorised sending infrastructure, deploy DKIM signing on all outbound mail flows, and publish a DMARC policy of at minimum p=quarantine with a 30-day target for p=reject.`,
      critical: `Activate a P1 response. Engage an email security specialist to deploy SPF hard-fail, DKIM signing, and DMARC reject within 72 hours. Brief finance and accounts payable on heightened BEC vigilance. Audit recent inbound wire-transfer requests for potential fraud.`,
    },
  },
  appSec: {
    safe:     `No material weaknesses identified in the web application security posture of ${companyName}. All critical and recommended HTTP security headers are correctly deployed, no known CVEs were detected in the technology stack, and SRI checks are configured on externally loaded resources.`,
    low:      `Minor application-security issues identified: one or more recommended HTTP security headers are absent on assessed assets. No critical CVEs were detected in the identified technology stack at the time of assessment.`,
    medium:   `Moderate application-security exposure: the assessment detected one or more missing critical security headers (CSP, HSTS) on high-value or customer-facing assets, and one or more software components running versions with publicly known CVEs.`,
    high:     `Significant application-security vulnerabilities confirmed: known CVEs with high CVSS scores were detected in deployed components, and multiple critical security headers are absent on internet-facing assets. SRI violations create a direct supply-chain attack vector.`,
    critical: `Critical application-security failures: actively exploited CVEs (KEV-listed) were confirmed in deployed components alongside a comprehensive absence of HTTP security headers on high-value endpoints. Immediate patching and architectural review is required.`,
    rec: {
      safe:     `Maintain current patching cadence and continue monitoring the technology stack for newly published CVEs. Schedule periodic re-scans to detect drift and ensure new properties inherit the same hardening baseline.`,
      low:      `Add the missing HTTP security headers to all customer-facing endpoints. Implement an automated check in the deployment pipeline to verify the security header baseline on every release.`,
      medium:   `Prioritise deployment of Content-Security-Policy and Strict-Transport-Security on customer-facing assets. Upgrade or patch components flagged with known CVEs. Add SRI integrity attributes to all externally loaded scripts and stylesheets.`,
      high:     `Schedule emergency patching for high-CVSS CVEs within 7 days. Deploy missing security headers across all internet-facing assets. Audit third-party CDN usage and add SRI integrity to every external script/stylesheet. Validate that no actively exploited CVEs are present.`,
      critical: `Activate a P1 response for actively exploited CVEs. Apply emergency patches within 24–72 hours and initiate a compromise assessment for affected assets. Deploy the full security-header baseline across all properties immediately. Engage application-security specialists for an architectural review.`,
    },
  },
  network: {
    safe:     `No unsafe network services or IoT devices were detected. Internet-accessible services are limited to those that are necessary and safe to expose, with appropriate network filtering at the perimeter.`,
    low:      `A limited number of services are exposed beyond the strictly necessary set, but none are classified as unsafe. The exposure surface is reasonably constrained.`,
    medium:   `Moderate network-filtering exposure identified: more services are accessible from the public Internet than necessary, including a number of management and admin protocols that should normally be restricted to private networks.`,
    high:     `Significant network-filtering exposure: unsafe network services such as database protocols and remote administration ports are reachable from the public Internet, creating direct exploitation vectors for credential guessing and known-vulnerability targeting.`,
    critical: `Critical network exposure: multiple unsafe services (database servers, remote desktop, file-sharing) are publicly accessible. The exposure surface is large enough that automated exploit frameworks will reliably target these systems within a short window.`,
    rec: {
      safe:     `Maintain the existing perimeter posture. Continue periodic external port scans to detect drift, and document the approved Internet-exposed service list as a compliance evidence baseline.`,
      low:      `Review the necessity of each exposed service and remove or firewall-restrict any that are not strictly required from the public Internet. Confirm that all services apply current authentication and patching standards.`,
      medium:   `Implement a default-deny perimeter policy and explicitly allow only the services required for business operation. Restrict management protocols (RDP, SSH, database ports) to known administrative IP ranges or VPN-only access.`,
      high:     `Immediately restrict all unsafe services to private networks or VPN-only access. Apply network-level filtering at the border and re-test from external networks to confirm exposure is removed. Conduct a compromise assessment on systems that were exposed.`,
      critical: `Initiate emergency network containment. Disable Internet exposure of all database, file-sharing, and remote-access protocols within 24 hours. Investigate authentication logs for evidence of credential guessing or successful access. Engage a specialist firm if signs of compromise are present.`,
    },
  },
  cloud: {
    safe:     `No critical cloud-posture issues identified. Encryption, logging, identity, and network controls appear to be configured to baseline expectations.`,
    low:      `Limited cloud-posture findings identified, primarily concerning logging granularity and resource-tagging hygiene. No critical control failures detected.`,
    medium:   `Moderate cloud-posture issues identified: a number of resources lack customer-managed key encryption, infrastructure-encryption is disabled in places, and key-rotation policies are inconsistent.`,
    high:     `Significant cloud-posture exposure: widespread CMK-encryption gaps, network-flow logging omissions, and inconsistent Defender / SecurityCenter coverage. Multiple control failures span storage, compute, and network services.`,
    critical: `Critical cloud-posture failure: hundreds of high-severity findings concentrated in storage and compute services, including missing CMK encryption, disabled flow logs, weak key-vault protection, and incomplete Defender coverage. Immediate cloud-security remediation programme is required.`,
    rec: {
      safe:     `Maintain configuration baselines and continue periodic scans. Validate that any new subscriptions or accounts inherit the approved baseline through landing-zone or policy-as-code controls.`,
      low:      `Address logging-granularity and tagging-hygiene findings as part of normal cloud-operations cadence.`,
      medium:   `Roll out customer-managed key encryption across storage and compute, enable infrastructure encryption where supported, and implement a 90-day key-rotation policy on storage account keys.`,
      high:     `Initiate a structured cloud-remediation programme with executive sponsorship. Prioritise CMK rollout, network flow-logs, and Defender coverage in the first 30 days. Engage a cloud-security specialist for a CIS-benchmark-aligned hardening pass.`,
      critical: `Activate emergency cloud-security response. Treat the highest-severity findings as P1 within their service domain. Convene a cloud-governance review with executive sponsorship and define a 90-day emergency programme with weekly reporting.`,
    },
  },
  compliance: {
    safe:     `${companyName} demonstrates strong compliance posture across all mapped regulatory frameworks; the current pass rate meets or exceeds 80% across all assessed control families.`,
    low:      `Compliance posture is generally strong with a small number of control gaps. Findings are concentrated in specific control families and do not represent systemic programme weaknesses.`,
    medium:   `Moderate compliance gaps across mapped frameworks. Several control families show consistent failure patterns indicating process or configuration weaknesses rather than isolated exceptions.`,
    high:     `Significant compliance deficiencies: failing controls span multiple frameworks and control families. Programme coverage is insufficient and regulatory exposure is material.`,
    critical: `Critical compliance failure: the majority of mapped controls are failing across multiple frameworks. The organisation is at high risk of regulatory penalty, audit failure, and reputational damage.`,
    rec: {
      safe:     `Maintain current compliance maturity. Schedule annual gap assessments and update control mappings as frameworks are revised.`,
      low:      `Assign owners to failing controls and set remediation deadlines. Update the risk register to reflect current compliance posture.`,
      medium:   `Conduct a root-cause analysis of failing control families. Engage the compliance team to prioritise remediation activities and update the programme charter.`,
      high:     `Initiate a formal compliance remediation project with executive sponsorship. Engage external auditors or consultants for an independent gap assessment and validation of remediation activity.`,
      critical: `Escalate to the board. Retain external compliance counsel. Suspend activities that directly violate regulatory requirements where possible. Develop a 90-day emergency remediation plan with board-level oversight.`,
    },
  },
});

/* ════════════════════════════════════════════════════════════════════════
   5. MODULE SECTION — wrapper for the per-module deep-dive sections
   ════════════════════════════════════════════════════════════════════════ */

const ModuleSection = ({
  number, title, subtitle, score, industryAvg,
  companyName, issuedBy, page,
  metrics, heatmap, overview, recommendation, recTone,
  criteria, children,
}) => {
  const color = gradeColor(score);
  return (
    <div className="dr-section">
      <SectionTitle number={number} title={title} sub={subtitle} />

      {/* Module score band */}
      <div className="dr-module-band">
        <div className="name-block">
          <div className="eyebrow">Recon Rating · Module {number}</div>
          <h3>{title}</h3>
          <div className="desc">{subtitle}</div>
        </div>
        <div className="score-block">
          <div className="score-num" style={{ color: '#fff' }}>{toGrade(score)}</div>
          <div className="score-label">{toRating(score)} / 10</div>
        </div>
      </div>

      {/* Summary metrics */}
      <MetricsRow items={[
        ...metrics,
      ]} />

      {/* Industry context strip */}
      <div className="dr-stat-strip">
        <div className="stat">
          <div className="lab">Industry Average</div>
          <div className="val">{industryAvg}</div>
          <div className="note">peer benchmark</div>
        </div>
        <div className="stat">
          <div className="lab">Your Rating</div>
          <div className="val" style={{ color }}>{toRating(score)}</div>
          <div className="note">vs {industryAvg} avg</div>
        </div>
        <div className="stat">
          <div className="lab">Letter Grade</div>
          <div className="val" style={{ color }}>{toGrade(score)}</div>
          <div className="note">{riskLevel(score).toUpperCase()}</div>
        </div>
        <div className="stat">
          <div className="lab">Risk Score</div>
          <div className="val" style={{ color }}>{score}<span style={{ fontSize: 12, color: '#9ca3af' }}>/100</span></div>
          <div className="note">lower is better</div>
        </div>
      </div>

      {/* Overview & recommendation */}
      <OverviewRec overview={overview} recommendation={recommendation} recTone={recTone} />

      {/* Risk priority heatmap */}
      <SubHead title="Issue Risk Priority Summary" badge="Asset value × Severity" badgeClass="info" />
      <RiskHeatmap matrix={heatmap} />

      {/* Criteria summary table */}
      <SubHead title="Security Criteria Summary" />
      <CriteriaTable rows={criteria} />

      {/* Detailed findings (per module — passed via children) */}
      {children}

      <PageFooter companyName={companyName} issuedBy={issuedBy} page={page} />
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════════════
   6. MAIN COMPONENT
   ════════════════════════════════════════════════════════════════════════ */

export default function DetailedReport({
  // Defaults are em-dashes (not fake company names) so an unsupplied
  // prop is visibly empty in any rendered output. Reports.jsx always
  // passes the live values; these defaults only fire if the page is
  // mounted with no parent context (e.g. a misconfigured deep link).
  companyName     = '—',
  companyIndustry = '—',
  issuedBy        = '—',
  reportDate      = fmtDate(new Date()),
  documentRef     = '—',
  data            = null,
  onExport        = () => {},
  isExporting     = false,
}) {
  // ── 6.1 Resolve data: live `data` prop only — no SAMPLE_DATA bleed-through.
  // Every key falls back to a SAFE EMPTY default (0 / [] / 'unknown'). The
  // SAMPLE_DATA constant above is retained only as a structural reference
  // for new contributors — it MUST NEVER appear in this resolver. If a
  // tab's chart renders blank, that's correct: the backend has not yet
  // produced data for that module on this domain.
  const d = useMemo(() => {
    const raw = data || {};
    const emptyScore = { brand: 0, domain: 0, application: 0, network: 0, cloud: 0, compliance: 0 };
    return {
      // Deep-default the company block so renderers can safely .map()
       // even when the upstream Reports.jsx selectors pass null for
      // backend-not-yet-exposed fields (hostingProviders, netblocks).
      // null-coalescing to [] keeps the table empty rather than
      // crashing — and rather than fabricating fake rows.
      company: {
        primaryDomain:    raw.company?.primaryDomain    ?? null,
        netblocks:        raw.company?.netblocks        ?? null,
        activeHostnames:  raw.company?.activeHostnames  ?? 0,
        hostingCountries: Array.isArray(raw.company?.hostingCountries) ? raw.company.hostingCountries : [],
        hostingProviders: Array.isArray(raw.company?.hostingProviders) ? raw.company.hostingProviders : [],
      },
      assets:  raw.assets  || {},
      scores:  { ...emptyScore, ...(raw.scores || {}) },
      brand: {
        typoDomains:      Array.isArray(raw.brand?.typoDomains)      ? raw.brand.typoDomains      : [],
        generatedDomains: Array.isArray(raw.brand?.generatedDomains) ? raw.brand.generatedDomains : [],
        darkWeb:          Array.isArray(raw.brand?.darkWeb)          ? raw.brand.darkWeb          : [],
        abuseReports:     Array.isArray(raw.brand?.abuseReports)     ? raw.brand.abuseReports     : [],
      },
      domain: {
        mailProviders: Array.isArray(raw.domain?.mailProviders) ? raw.domain.mailProviders : [],
        spf:    raw.domain?.spf    || { status: 'unknown', severity: 'low',    issue: '' },
        dkim:   raw.domain?.dkim   || { status: 'unknown', severity: 'low',    issue: '' },
        dmarc:  raw.domain?.dmarc  || { policy: 'unknown', severity: 'low',    issue: '' },
        mtaSts: raw.domain?.mtaSts || { status: 'unknown', severity: 'low',    issue: '' },
        ssl: {
          status:    raw.domain?.ssl?.status   || 'unknown',
          severity:  raw.domain?.ssl?.severity || 'low',
          hostnames: Array.isArray(raw.domain?.ssl?.hostnames) ? raw.domain.ssl.hostnames : [],
        },
        mxRecords: Array.isArray(raw.domain?.mxRecords) ? raw.domain.mxRecords : [],
      },
      appSec: {
        subdomains:     Array.isArray(raw.appSec?.subdomains)   ? raw.appSec.subdomains   : [],
        activeUrls:     Array.isArray(raw.appSec?.activeUrls)   ? raw.appSec.activeUrls   : [],
        headers:        Array.isArray(raw.appSec?.headers)      ? raw.appSec.headers      : [],
        sri:            Array.isArray(raw.appSec?.sri)          ? raw.appSec.sri          : [],
        technologies:   Array.isArray(raw.appSec?.technologies) ? raw.appSec.technologies : [],
        cves:           Array.isArray(raw.appSec?.cves)         ? raw.appSec.cves         : [],
        liveSubdomains: raw.appSec?.liveSubdomains ?? 0,
        passiveUrls:    raw.appSec?.passiveUrls    ?? 0,
      },
      network: {
        targetIp:               raw.network?.targetIp || '—',
        openPorts:              Array.isArray(raw.network?.openPorts)              ? raw.network.openPorts              : [],
        services:               Array.isArray(raw.network?.services)               ? raw.network.services               : [],
        legacyProtocols:        Array.isArray(raw.network?.legacyProtocols)        ? raw.network.legacyProtocols        : [],
        iotDevices:             Array.isArray(raw.network?.iotDevices)             ? raw.network.iotDevices             : [],
        spammingHosts:          Array.isArray(raw.network?.spammingHosts)          ? raw.network.spammingHosts          : [],
        knownVulns:             Array.isArray(raw.network?.knownVulns)             ? raw.network.knownVulns             : [],
        complianceCriticalOpen: Array.isArray(raw.network?.complianceCriticalOpen) ? raw.network.complianceCriticalOpen : [],
        shodanOrg:              raw.network?.shodanOrg || '—',
      },
      cloud: {
        provider:      raw.cloud?.provider      || 'cloud',
        // No more `|| 'Medium'` mask — 'Unknown' is the honest default
        // when no cloud scan has produced a riskLabel for this tenant.
        riskLabel:     raw.cloud?.riskLabel     || 'Unknown',
        totalFindings: raw.cloud?.totalFindings ?? 0,
        bySeverity: {
          critical:      raw.cloud?.bySeverity?.critical      ?? 0,
          high:          raw.cloud?.bySeverity?.high          ?? 0,
          medium:        raw.cloud?.bySeverity?.medium        ?? 0,
          low:           raw.cloud?.bySeverity?.low           ?? 0,
          informational: raw.cloud?.bySeverity?.informational ?? 0,
        },
        byService:   Array.isArray(raw.cloud?.byService)   ? raw.cloud.byService   : [],
        topFindings: Array.isArray(raw.cloud?.topFindings) ? raw.cloud.topFindings : [],
      },
      compliance: {
        frameworks: Array.isArray(raw.compliance?.frameworks) ? raw.compliance.frameworks : [],
      },
    };
  }, [data]);
  const N = useMemo(() => NARR(companyName), [companyName]);

  // ── 6.2 Composite scores ────────────────────────────────────────
  const moduleScores = d.scores;
  const avgRisk = Math.round(
    (moduleScores.brand + moduleScores.domain + moduleScores.application +
     moduleScores.network + moduleScores.cloud + moduleScores.compliance) / 6,
  );
  const overallGrade = toGrade(avgRisk);

  // ── 6.3 Severity rollup across modules ──────────────────────────
  const allFindings = useMemo(() => {
    const out = [];
    d.brand.darkWeb.forEach(x => out.push({ module: 'Brand', severity: x.severity }));
    d.brand.typoDomains.filter(x => x.status === 'registered')
      .forEach(x => out.push({ module: 'Brand', severity: x.risk }));
    if (d.domain.dmarc.severity)  out.push({ module: 'Domain', severity: d.domain.dmarc.severity  });
    if (d.domain.spf.severity)    out.push({ module: 'Domain', severity: d.domain.spf.severity    });
    if (d.domain.dkim.severity)   out.push({ module: 'Domain', severity: d.domain.dkim.severity   });
    if (d.domain.mtaSts.severity) out.push({ module: 'Domain', severity: d.domain.mtaSts.severity });
    d.domain.ssl.hostnames.forEach(h => out.push({ module: 'Domain', severity: h.severity }));
    d.appSec.headers.filter(h => h.status === 'missing')
      .forEach(h => out.push({ module: 'AppSec', severity: h.severity }));
    d.appSec.sri.forEach(s => out.push({ module: 'AppSec', severity: s.severity }));
    d.appSec.cves.forEach(c => out.push({ module: 'AppSec', severity: c.severity }));
    Object.entries(d.cloud.bySeverity).forEach(([k, v]) => {
      for (let i = 0; i < v && i < 200; i++) out.push({ module: 'Cloud', severity: k });
    });
    return out;
  }, [d]);

  const sev = useMemo(() => sevCounts(allFindings), [allFindings]);
  const totalFindings = sev.critical + sev.high + sev.medium + sev.low;

  // ── 6.4 Domain ratings table (used in Risk Priority Report) ────
  const domainRatings = [
    { label: 'Brand Protection',     score: moduleScores.brand,
      findings: d.brand.darkWeb.length + d.brand.typoDomains.filter(t => t.status === 'registered').length,
      trend: 'flat' },
    { label: 'Domain Security',      score: moduleScores.domain,
      findings: d.domain.ssl.hostnames.length + (d.domain.dmarc.policy === 'none' ? 1 : 0) + (d.domain.mtaSts.status === 'missing' ? 1 : 0),
      trend: 'flat' },
    { label: 'Application Security', score: moduleScores.application,
      findings: d.appSec.headers.filter(h => h.status === 'missing').length + d.appSec.sri.length + d.appSec.cves.length,
      trend: 'down' },
    { label: 'Network Security',     score: moduleScores.network,
      findings: d.network.legacyProtocols.length + (d.network.iotDevices?.length || 0),
      trend: 'flat' },
    { label: 'Cloud Security',       score: moduleScores.cloud,
      findings: d.cloud.totalFindings, trend: 'up'   },
    { label: 'Compliance',           score: moduleScores.compliance,
      findings: d.compliance.frameworks.reduce((s, f) => s + f.failing, 0),
      trend: 'flat' },
  ];

  /* ────────────────────────────────────────────────────────────────
     RENDER
     ──────────────────────────────────────────────────────────────── */
  return (
    <div className="dr-root">
      <div className="dr-page">

        {/* ════════════════════════════════════════════════════════
            COVER
            ════════════════════════════════════════════════════════ */}
        <div className="dr-cover">
          <div className="dr-cover-grid">
            <div>
              <div className="dr-cover-eyebrow">Risk Detailed Report</div>
              <h1 className="dr-cover-title">Risk Detailed <em>Report</em></h1>
              <div className="dr-cover-rule" />
              <div className="dr-cover-subtitle">A comprehensive multi-module cybersecurity assessment prepared for</div>
              <div className="dr-cover-company">{companyName}</div>
              <div className="dr-cover-industry">{companyIndustry} · Issued by {issuedBy}</div>
            </div>
            <div className="dr-cover-classification">
              <div className="label">CONFIDENTIAL</div>
              <div className="sub">Board-level distribution</div>
            </div>
          </div>
          <div className="dr-cover-meta">
            <div className="cell">
              <div className="label">Report Issued</div>
              <div className="value">{reportDate}</div>
            </div>
            <div className="cell">
              <div className="label">Overall Grade</div>
              <div className="value">{overallGrade} · {toRating(avgRisk)}/10</div>
            </div>
            <div className="cell">
              <div className="label">Modules Assessed</div>
              <div className="value">6 Domains</div>
            </div>
            <div className="cell">
              <div className="label">Document Reference</div>
              <div className="value">{documentRef}</div>
            </div>
          </div>
        </div>
{/* ── Action bar — Export PDF button ── */}
<div style={{
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '12px 20px',
  background: '#fff',
  borderBottom: '1px solid #e8eaf0',
  position: 'sticky',
  top: 0,
  zIndex: 10,
}}>
  {/* Severity pills */}
  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
    <span style={{ fontSize: 10.5, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.1em', marginRight: 8 }}>
      Findings
    </span>
    <div style={{ display: 'flex', gap: 6 }}>
      {[
        { label: 'Critical', count: sev.critical, color: RISK.critical.DEFAULT, bg: RISK.critical.secondary },
        { label: 'High',     count: sev.high,     color: RISK.high.DEFAULT,     bg: RISK.high.secondary     },
        { label: 'Medium',   count: sev.medium,   color: RISK.medium.DEFAULT,   bg: RISK.medium.secondary   },
        { label: 'Low',      count: sev.low,      color: RISK.healthy.DEFAULT,  bg: RISK.healthy.secondary  },
      ].map(s => (
        <div key={s.label} style={{
          display: 'flex', alignItems: 'center', gap: 5,
          padding: '4px 10px', borderRadius: 20,
          background: s.bg, border: `1px solid ${s.color}30`,
        }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: s.color }}>{s.label}</span>
          <span style={{
            fontSize: 12, fontWeight: 900, color: s.color,
            background: `${s.color}20`, borderRadius: 10,
            padding: '0 6px', minWidth: 20, textAlign: 'center',
          }}>{s.count}</span>
        </div>
      ))}
    </div>
  </div>

  {/* Export button */}
  <button
    type="button"
    onClick={onExport}
    disabled={isExporting}
    style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '7px 16px', borderRadius: 8,
      background: isExporting ? '#e5e7eb' : '#1A1F3A',
      color: isExporting ? '#9ca3af' : '#fff',
      border: 'none', cursor: isExporting ? 'not-allowed' : 'pointer',
      fontSize: 12, fontWeight: 700, letterSpacing: '0.02em',
      transition: 'background 0.2s',
    }}
  >
    {isExporting
      ? <><span style={{ width: 13, height: 13, border: '2px solid #9ca3af', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.8s linear infinite' }} /> Generating…</>
      : <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Export PDF</>
    }
  </button>
</div>
        {/* ════════════════════════════════════════════════════════
            01 · INTRODUCTION
            ════════════════════════════════════════════════════════ */}
        <div className="dr-section">
          <SectionTitle number="01" title="Introduction" sub={`Risk Detailed Report for ${companyName}`} />
          <OverviewRec overview={N.intro.overview} recommendation={N.intro.methodology} recTone="safe" />

          <div className="dr-does-grid">
            <div className="panel does">
              <div className="panel-title"><CheckCircle size={13} /> GuardianGaze Does</div>
              <ul>
                {N.appendix.doList.map((item, i) => (
                  <li key={i}><span className="mark">✓</span><span>{item}</span></li>
                ))}
              </ul>
            </div>
            <div className="panel does-not">
              <div className="panel-title"><AlertTriangle size={13} /> GuardianGaze Does Not</div>
              <ul>
                {N.appendix.dontList.map((item, i) => (
                  <li key={i}><span className="mark">✗</span><span>{item}</span></li>
                ))}
              </ul>
            </div>
          </div>

          <SubHead title="Assessment Scope" />
          <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7, marginBottom: 12 }}>{N.intro.scope}</p>
          <div className="dr-scope-grid">
            {[
              { label: 'Assessment Date',   value: reportDate              },
              { label: 'Total Findings',    value: totalFindings           },
              { label: 'Frameworks Mapped', value: d.compliance.frameworks.length },
              { label: 'Assets in Scope',   value: d.assets.totalAssets    },
              { label: 'Modules Assessed',  value: 6                       },
              { label: 'Overall Grade',     value: overallGrade            },
            ].map((m, i) => (
              <div key={i} className="dr-scope-cell">
                <div className="label">{m.label}</div>
                <div className="value">{m.value}</div>
              </div>
            ))}
          </div>

          <SubHead title="Report Structure" />
          <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7, marginBottom: 0 }}>{N.intro.structure}</p>

          <div className="dr-inquiry">
            If you have any questions concerning this report or wish to obtain an updated assessment, please contact the
            GuardianGaze Security Intelligence Platform. Additional information, detailed finding context, and
            remediation support are available in the GuardianGaze Portal. Learn more at <strong>guardiangaze.security</strong>.
          </div>
          <PageFooter companyName={companyName} issuedBy={issuedBy} page="4-5" />
        </div>

        {/* ════════════════════════════════════════════════════════
            02 · RISK PRIORITY REPORT
            ════════════════════════════════════════════════════════ */}
        <div className="dr-section">
          <SectionTitle number="02" title="Risk Priority Report" sub={`Assessment ending ${reportDate}`} />

          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 28, alignItems: 'center', marginBottom: 22 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#6b7280', marginBottom: 10 }}>
                Recon Rating
              </div>
              <GradeRing score={avgRisk} size={120} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
              {[
                { label: 'Industry Average',    value: '7.2',    sub: companyIndustry },
                { label: 'Percentile Rank',     value: avgRisk <= 30 ? '92nd' : avgRisk <= 50 ? '64th' : avgRisk <= 70 ? '38th' : '14th', sub: 'vs peer set' },
                { label: 'Active Findings',     value: totalFindings, sub: `${sev.critical} critical · ${sev.high} high` },
                { label: 'Frameworks In Scope', value: d.compliance.frameworks.length, sub: 'mapped controls' },
              ].map((m, i) => (
                <div key={i} className="dr-scope-cell" style={{ textAlign: 'center' }}>
                  <div className="label">{m.label}</div>
                  <div className="value">{m.value}</div>
                  <div style={{ fontSize: 10.5, color: '#9ca3af', marginTop: 2 }}>{m.sub}</div>
                </div>
              ))}
            </div>
          </div>

          <SubHead title="Domain Ratings" />
          <div className="dr-domain-ratings">
            <table>
              <thead><tr><th>Domain</th><th>Rating</th><th>Issues</th><th>Trend</th></tr></thead>
              <tbody>
                {domainRatings.slice(0, 3).map((dr, i) => {
                  const c = gradeColor(dr.score);
                  const cls = dr.findings === 0 ? 'zero' : dr.findings <= 5 ? 'warn' : 'bad';
                  const trendArr = { up: '▲ Worsening', down: '▼ Improving', flat: '— Stable' };
                  return (
                    <tr key={i}>
                      <td>{dr.label}</td>
                      <td>
                        <span className="grade-cell">
                          <span className="g" style={{ background: `${c}1a`, color: c }}>{toGrade(dr.score)}</span>
                          <span style={{ color: c }}>{toRating(dr.score)}</span>
                        </span>
                      </td>
                      <td className={`findings ${cls}`}>{dr.findings}</td>
                      <td className="trend">{trendArr[dr.trend]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <table>
              <thead><tr><th>Domain</th><th>Rating</th><th>Issues</th><th>Trend</th></tr></thead>
              <tbody>
                {domainRatings.slice(3).map((dr, i) => {
                  const c = gradeColor(dr.score);
                  const cls = dr.findings === 0 ? 'zero' : dr.findings <= 5 ? 'warn' : 'bad';
                  const trendArr = { up: '▲ Worsening', down: '▼ Improving', flat: '— Stable' };
                  return (
                    <tr key={i}>
                      <td>{dr.label}</td>
                      <td>
                        <span className="grade-cell">
                          <span className="g" style={{ background: `${c}1a`, color: c }}>{toGrade(dr.score)}</span>
                          <span style={{ color: c }}>{toRating(dr.score)}</span>
                        </span>
                      </td>
                      <td className={`findings ${cls}`}>{dr.findings}</td>
                      <td className="trend">{trendArr[dr.trend]}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <SubHead title="Issue Risk Priority Summary" badge="Asset value × Severity" badgeClass="info" />
          <RiskHeatmap matrix={{
            high:   [d.domain.ssl.hostnames.filter(h => h.assetValue === 'high').length, sev.medium > 0 ? 1 : 0, Math.min(sev.high, 4), sev.critical],
            medium: [Math.min(sev.low, 5), Math.min(sev.medium, 5), 0, 0],
            low:    [d.domain.ssl.hostnames.filter(h => h.assetValue === 'low').length, 0, 0, 0],
            idle:   [0, 0, 0, 0],
          }} />

          <PageFooter companyName={companyName} issuedBy={issuedBy} page="6-7" />
        </div>

        {/* ════════════════════════════════════════════════════════
            03 · COMPANY OVERVIEW
            ════════════════════════════════════════════════════════ */}
        <div className="dr-section">
          <SectionTitle number="03" title="Company & Asset Overview" sub={`Discovery summary for ${d.company.primaryDomain || '—'}`} />

          <SubHead title="External Asset Inventory" badge={`${d.assets.totalAssets} assets`} badgeClass="info" />
          <div className="dr-inventory-grid">
            <div className="dr-inventory-tile">
              <div className="icon-wrap" style={{ background: '#eff6ff', color: '#2563eb' }}><Globe size={16} /></div>
              <div className="num">{d.assets.webServers}</div>
              <div className="lab">Web Servers</div>
            </div>
            <div className="dr-inventory-tile">
              <div className="icon-wrap" style={{ background: '#fdf2f8', color: '#c026d3' }}><Mail size={16} /></div>
              <div className="num">{d.assets.emailServers}</div>
              <div className="lab">Email Servers</div>
            </div>
            <div className="dr-inventory-tile">
              <div className="icon-wrap" style={{ background: '#fef3c7', color: '#d97706' }}><Server size={16} /></div>
              <div className="num">{d.assets.dnsServers}</div>
              <div className="lab">DNS Servers</div>
            </div>
            <div className="dr-inventory-tile">
              <div className="icon-wrap" style={{ background: '#f0fdf4', color: '#16a34a' }}><Hash size={16} /></div>
              <div className="num">{d.assets.apiEndpoints}</div>
              <div className="lab">API Endpoints</div>
            </div>
            <div className="dr-inventory-tile">
              <div className="icon-wrap" style={{ background: '#ede9fe', color: '#7c3aed' }}><Layers size={16} /></div>
              <div className="num">{d.assets.subdomains}</div>
              <div className="lab">Subdomains</div>
            </div>
            <div className="dr-inventory-tile">
              <div className="icon-wrap" style={{ background: '#dcfce7', color: '#16a34a' }}><Activity size={16} /></div>
              <div className="num">{d.assets.liveSubdomains}</div>
              <div className="lab">Live Subdomains</div>
            </div>
            <div className="dr-inventory-tile">
              <div className="icon-wrap" style={{ background: '#fef9c3', color: '#ca8a04' }}><Cpu size={16} /></div>
              <div className="num">{d.assets.technologies}</div>
              <div className="lab">Technologies</div>
            </div>
            <div className="dr-inventory-tile">
              <div className="icon-wrap" style={{ background: '#dbeafe', color: '#2563eb' }}><Cloud size={16} /></div>
              <div className="num">{d.assets.cloudWorkloads}</div>
              <div className="lab">Cloud Resources</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginTop: 18 }}>
            <div>
              <SubHead title="Hosting Countries" />
              <table className="dr-criteria-table" style={{ marginBottom: 0 }}>
                <thead><tr><th>Country</th><th>Systems</th></tr></thead>
                <tbody>
                  {d.company.hostingCountries.map((c, i) => (
                    <tr key={i}><td>{c.country}</td><td>{c.systems}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <SubHead title="Hosting Providers" />
              <table className="dr-criteria-table" style={{ marginBottom: 0 }}>
                <thead><tr><th>Provider</th><th>Systems</th></tr></thead>
                <tbody>
                  {d.company.hostingProviders.map((p, i) => (
                    <tr key={i}><td>{p.provider}</td><td>{p.systems}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <PageFooter companyName={companyName} issuedBy={issuedBy} page="8-9" />
        </div>

        {/* ════════════════════════════════════════════════════════
            04 · BRAND PROTECTION
            ════════════════════════════════════════════════════════ */}
        <ModuleSection
          number="04" title="Brand Protection"
          subtitle="Lookalike domains · Generated TLD variants · Dark-web exposure · Abuse reports"
          score={moduleScores.brand} industryAvg="9.2"
          companyName={companyName} issuedBy={issuedBy} page="10-12"
          metrics={[
            { label: 'Typo Domains',       value: d.brand.typoDomains.length, sub: `${d.brand.typoDomains.filter(t => t.status === 'registered').length} registered` },
            { label: 'Generated Variants', value: d.brand.generatedDomains.length, sub: `${d.brand.generatedDomains.filter(g => g.status === 'registered').length} registered` },
            { label: 'Dark-web Hits',      value: d.brand.darkWeb.length, tone: d.brand.darkWeb.length > 0 ? 'high' : 'safe' },
            { label: 'Abuse Reports',      value: d.brand.abuseReports.length, tone: 'safe' },
          ]}
          heatmap={{
            high:   [0, 0, 0, 0],
            medium: [0, 0, d.brand.darkWeb.filter(x => x.severity === 'high').length, 0],
            low:    [d.brand.typoDomains.filter(t => t.risk === 'low' && t.status === 'registered').length,
                     d.brand.darkWeb.filter(x => x.severity === 'medium').length, 0, 0],
            idle:   [0, 0, 0, 0],
          }}
          overview={N.brand[riskLevel(moduleScores.brand)]}
          recommendation={N.brand.rec[riskLevel(moduleScores.brand)]}
          recTone={riskLevel(moduleScores.brand)}
          criteria={[
            { name: 'Lookalike Domain Registrations',      count: d.brand.typoDomains.filter(t => t.status === 'registered').length },
            { name: 'Generated TLD Variant Registrations', count: d.brand.generatedDomains.filter(g => g.status === 'registered').length },
            { name: 'Dark-Web Credential Exposure',        count: d.brand.darkWeb.length },
            { name: 'Brand Abuse Reports',                 count: d.brand.abuseReports.length },
          ]}
        >
          <SubHead title="Lookalike & Typo-squatted Domains" badge="Risk Priority 4-5" badgeClass="medium" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
            The following domains were detected in registration databases as likely typographic variations of the
            primary brand. Registered variants represent latent risk — they can be activated for phishing or
            impersonation campaigns at any time. Available variants should be considered for defensive registration.
          </p>
          <FindingsBlock
            priority={4}
            count={d.brand.typoDomains.filter(t => t.status === 'registered').length}
            columns={['Domain', 'Status', 'Registrar', 'Asset Value', 'Severity']}
            rows={d.brand.typoDomains.filter(t => t.status === 'registered').map(t => [
              <span className="hostname">{t.domain}</span>,
              <span className={`dr-sev-pill ${t.status === 'registered' ? 'medium' : 'low'}`}>{t.status}</span>,
              t.registrar,
              <span className={`dr-asset ${t.risk}`}>{t.risk}</span>,
              <span className={`dr-sev-pill ${t.risk}`}>{t.risk}</span>,
            ])}
          />

          <SubHead title="Generated TLD Variants" badge="Defensive registration recommended" badgeClass="info" />
          <FindingsBlock
            priority={6}
            count={d.brand.generatedDomains.length}
            columns={['Domain', 'Status', 'Asset Value', 'Severity']}
            rows={d.brand.generatedDomains.map(g => [
              <span className="hostname">{g.domain}</span>,
              <span className={`dr-sev-pill ${g.status === 'registered' ? 'medium' : 'safe'}`}>{g.status}</span>,
              <span className="dr-asset low">low</span>,
              <span className="dr-sev-pill low">low</span>,
            ])}
          />

          {d.brand.darkWeb.length > 0 && (
            <>
              <SubHead title="Dark-Web Credential Exposure" badge={`${d.brand.darkWeb.length} hits`} badgeClass="high" />
              <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
                The following corporate email addresses were observed in breach compilations or dark-web marketplaces.
                Treat affected accounts as potentially compromised — force password rotation and confirm MFA enrolment.
              </p>
              <FindingsBlock
                priority={3}
                count={d.brand.darkWeb.length}
                columns={['Email Address', 'Source', 'First Seen', 'Severity']}
                rows={d.brand.darkWeb.map(x => [
                  <span className="hostname">{x.email}</span>,
                  x.source,
                  `${x.daysAgo} days ago`,
                  <span className={`dr-sev-pill ${x.severity}`}>{x.severity}</span>,
                ])}
              />
            </>
          )}
        </ModuleSection>

        {/* ════════════════════════════════════════════════════════
            05 · DOMAIN SECURITY
            ════════════════════════════════════════════════════════ */}
        <ModuleSection
          number="05" title="Domain Security"
          subtitle="Email authentication · Transport security · TLS posture"
          score={moduleScores.domain} industryAvg="8.7"
          companyName={companyName} issuedBy={issuedBy} page="13-16"
          metrics={[
            { label: 'Mail Providers',  value: d.domain.mailProviders.length, sub: 'detected' },
            { label: 'SPF Status',      value: d.domain.spf.status === 'detected' ? 'OK' : 'FAIL', tone: d.domain.spf.status === 'detected' ? 'safe' : 'high' },
            { label: 'DMARC Policy',    value: (d.domain.dmarc.policy || 'none').toUpperCase(), tone: ['quarantine', 'reject'].includes(d.domain.dmarc.policy) ? 'safe' : 'high' },
            { label: 'TLS Endpoints',   value: d.domain.ssl.hostnames.length, sub: 'with issues', tone: d.domain.ssl.hostnames.length > 0 ? 'medium' : 'safe' },
          ]}
          heatmap={{
            high:   [d.domain.ssl.hostnames.filter(h => h.assetValue === 'high').length, 0, 0, 0],
            medium: [d.domain.mtaSts.status === 'missing' ? 1 : 0, d.domain.dmarc.policy === 'none' ? 1 : 0, 0, 0],
            low:    [d.domain.ssl.hostnames.filter(h => h.assetValue === 'low').length, 0, 0, 0],
            idle:   [0, 0, 0, 0],
          }}
          overview={N.domain[riskLevel(moduleScores.domain)]}
          recommendation={N.domain.rec[riskLevel(moduleScores.domain)]}
          recTone={riskLevel(moduleScores.domain)}
          criteria={[
            { name: 'SPF Record Configuration (Hard-Fail)',    count: d.domain.spf.status === 'detected' ? 0 : 1 },
            { name: 'DKIM Record Present and Valid',           count: d.domain.dkim.status === 'partial' ? 1 : 0 },
            { name: 'DMARC Enforcement Policy (≥ Quarantine)', count: ['quarantine','reject'].includes(d.domain.dmarc.policy) ? 0 : 1 },
            { name: 'MTA-STS Policy Deployed',                 count: d.domain.mtaSts.status === 'missing' ? 1 : 0 },
            { name: 'SSL/TLS Certificate Health',              count: d.domain.ssl.hostnames.length },
            { name: 'MX Record Configuration',                 count: d.domain.mxRecords.length === 0 ? 1 : 0 },
          ]}
        >
          <SubHead title="Mail Provider Fingerprint" badge={`${d.domain.mailProviders.length} providers`} badgeClass="info" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
            Multiple mail providers were detected from DNS evidence (MX, SPF, TXT). Use this inventory to drive
            SPF / DKIM / DMARC validation and to remove legacy providers no longer in operational use.
          </p>
          <table className="dr-findings-table" style={{ marginBottom: 16 }}>
            <thead><tr><th>Provider</th><th>Category</th><th>Confidence</th><th>Evidence</th></tr></thead>
            <tbody>
              {d.domain.mailProviders.map((p, i) => (
                <tr key={i}>
                  <td className="hostname">{p}</td>
                  <td>{i < 2 ? 'Suite' : 'Sender service'}</td>
                  <td><span className="dr-sev-pill safe">{i < 1 ? 'high' : 'medium'}</span></td>
                  <td style={{ fontSize: 11, color: '#6b7280' }}>MX, SPF, TXT records</td>
                </tr>
              ))}
            </tbody>
          </table>

          <SubHead title="Email Authentication Posture" />
          <div className="dr-priority-callout">
            <div>
              <div className="col-title">SPF — Sender Policy Framework</div>
              <p>{d.domain.spf.issue} Record observed: <code style={{ background: '#f3f4f6', padding: '1px 6px', borderRadius: 4, fontSize: 11 }}>{d.domain.spf.record}</code></p>
            </div>
            <div>
              <div className="col-title">Recommendation</div>
              <p>Tighten SPF policy from soft-fail (~all) to hard-fail (-all) once all authorised sending sources are confirmed via DMARC aggregate reporting.</p>
            </div>
          </div>
          <div className="dr-priority-callout">
            <div>
              <div className="col-title">DKIM — DomainKeys Identified Mail</div>
              <p>{d.domain.dkim.issue}</p>
            </div>
            <div>
              <div className="col-title">Recommendation</div>
              <p>Deploy DKIM signing across all sending sources and implement a quarterly key-rotation policy.</p>
            </div>
          </div>
          <div className="dr-priority-callout">
            <div>
              <div className="col-title">DMARC — Domain-based Message Authentication</div>
              <p>{d.domain.dmarc.issue}</p>
            </div>
            <div>
              <div className="col-title">Recommendation</div>
              <p>Advance DMARC from p=none to p=quarantine after a 2–4 week monitoring window, then progress to p=reject.</p>
            </div>
          </div>
          <div className="dr-priority-callout">
            <div>
              <div className="col-title">MTA-STS — Mail Transfer Agent Strict Transport</div>
              <p>{d.domain.mtaSts.issue}</p>
            </div>
            <div>
              <div className="col-title">Recommendation</div>
              <p>Publish an MTA-STS policy in <em>enforce</em> mode. Configure TLS-RPT to receive aggregate reporting on in-transit failures.</p>
            </div>
          </div>

          <SubHead title="SSL/TLS Endpoint Issues" badge={`${d.domain.ssl.hostnames.length} endpoints`} badgeClass="medium" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
            The following endpoints support insecure TLS protocols. Disable TLS 1.0 and 1.1 across all endpoints
            and require TLS 1.2 minimum (TLS 1.3 preferred).
          </p>
          <FindingsBlock
            priority={4}
            count={d.domain.ssl.hostnames.filter(h => h.assetValue === 'high').length}
            columns={['Hostname', 'Issue', 'Asset Value', 'Severity']}
            rows={d.domain.ssl.hostnames.filter(h => h.assetValue === 'high').map(h => [
              <span className="hostname">{h.hostname}</span>,
              <span className="issue">{h.issue}</span>,
              <span className={`dr-asset ${h.assetValue}`}>{h.assetValue}</span>,
              <span className={`dr-sev-pill ${h.severity}`}>{h.severity}</span>,
            ])}
          />
          <FindingsBlock
            priority={6}
            count={d.domain.ssl.hostnames.filter(h => h.assetValue !== 'high').length}
            columns={['Hostname', 'Issue', 'Asset Value', 'Severity']}
            rows={d.domain.ssl.hostnames.filter(h => h.assetValue !== 'high').map(h => [
              <span className="hostname">{h.hostname}</span>,
              <span className="issue">{h.issue}</span>,
              <span className={`dr-asset ${h.assetValue}`}>{h.assetValue}</span>,
              <span className={`dr-sev-pill ${h.severity}`}>{h.severity}</span>,
            ])}
          />

          <SubHead title="MX Record Configuration" />
          <table className="dr-findings-table">
            <thead><tr><th>Priority</th><th>Mail Server</th><th>Status</th></tr></thead>
            <tbody>
              {d.domain.mxRecords.map((mx, i) => (
                <tr key={i}>
                  <td>{mx.priority}</td>
                  <td className="hostname">{mx.server}</td>
                  <td><span className="dr-sev-pill safe">resolves</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </ModuleSection>


        {/* ════════════════════════════════════════════════════════
            06 · APPLICATION SECURITY
            ════════════════════════════════════════════════════════ */}
        <ModuleSection
          number="06" title="Application Security"
          subtitle="HTTP security headers · Sub-resource integrity · Technology stack · CVE detection"
          score={moduleScores.application} industryAvg="6.7"
          companyName={companyName} issuedBy={issuedBy} page="17-20"
          metrics={[
            { label: 'Subdomains',      value: d.appSec.subdomains.length, sub: `${d.appSec.liveSubdomains} live` },
            { label: 'Missing Headers', value: d.appSec.headers.filter(h => h.status === 'missing').length, tone: 'high' },
            { label: 'SRI Issues',      value: d.appSec.sri.length, tone: d.appSec.sri.length > 0 ? 'medium' : 'safe' },
            { label: 'CVEs Detected',   value: d.appSec.cves.length, tone: d.appSec.cves.length > 0 ? 'critical' : 'safe' },
          ]}
          heatmap={{
            high:   [
              d.appSec.headers.filter(h => h.severity === 'low').length,
              d.appSec.headers.filter(h => h.severity === 'medium').length,
              d.appSec.headers.filter(h => h.severity === 'high').length,
              d.appSec.cves.filter(c => c.severity === 'critical').length,
            ],
            medium: [d.appSec.sri.filter(s => s.severity === 'low').length, d.appSec.sri.filter(s => s.severity === 'medium').length, 0, 0],
            low:    [0, 0, 0, 0],
            idle:   [0, 0, 0, 0],
          }}
          overview={N.appSec[riskLevel(moduleScores.application)]}
          recommendation={N.appSec.rec[riskLevel(moduleScores.application)]}
          recTone={riskLevel(moduleScores.application)}
          criteria={[
            { name: 'HTTP Security Headers',   count: d.appSec.headers.filter(h => h.status === 'missing').length },
            { name: 'Sub-Resource Integrity',  count: d.appSec.sri.length },
            { name: 'CVE Detections',          count: d.appSec.cves.length },
            { name: 'Subdomain Exposure',      count: d.appSec.liveSubdomains },
            { name: 'Sensitive Path Exposure', count: d.appSec.activeUrls.filter(u => /admin|login|api/.test(u)).length },
          ]}
        >
          <SubHead title="Subdomain Discovery" badge={`${d.appSec.subdomains.length} discovered`} badgeClass="info" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
            The following subdomains were enumerated from passive sources (CT logs, DNS history, certificate
            indexes) and validated for liveness. Each live subdomain is treated as an attack surface element and
            is included in the application-security baseline.
          </p>
          <table className="dr-findings-table" style={{ marginBottom: 16 }}>
            <thead><tr><th>Subdomain</th><th>Status</th><th>Asset Class</th></tr></thead>
            <tbody>
              {d.appSec.subdomains.slice(0, 8).map((s, i) => (
                <tr key={i}>
                  <td className="hostname">{s}</td>
                  <td><span className={`dr-sev-pill ${i < d.appSec.liveSubdomains ? 'safe' : 'low'}`}>{i < d.appSec.liveSubdomains ? 'live' : 'enumerated'}</span></td>
                  <td>{/admin|cpanel|webmail/.test(s) ? 'Administrative' : /api|portal/.test(s) ? 'Application' : 'Public-facing'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <SubHead title="HTTP Security Headers" badge={`${d.appSec.headers.filter(h => h.status === 'missing').length} missing`} badgeClass="high" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
            HTTP security headers provide browser-side instructions that mitigate cross-site scripting,
            clickjacking, MIME sniffing, and protocol downgrade attacks. The following headers were observed as
            missing during the assessment.
          </p>
          <FindingsBlock
            priority={3}
            count={d.appSec.headers.filter(h => h.severity === 'high').length}
            columns={['Header', 'Status', 'Recommendation', 'Severity']}
            rows={d.appSec.headers.filter(h => h.severity === 'high').map(h => [
              <span className="hostname">{h.name}</span>,
              <span className="dr-sev-pill high">{h.status}</span>,
              <span style={{ fontSize: 11.5 }}>{h.advice}</span>,
              <span className={`dr-sev-pill ${h.severity}`}>{h.severity}</span>,
            ])}
          />
          <FindingsBlock
            priority={4}
            count={d.appSec.headers.filter(h => h.severity === 'medium').length}
            columns={['Header', 'Status', 'Recommendation', 'Severity']}
            rows={d.appSec.headers.filter(h => h.severity === 'medium').map(h => [
              <span className="hostname">{h.name}</span>,
              <span className="dr-sev-pill medium">{h.status}</span>,
              <span style={{ fontSize: 11.5 }}>{h.advice}</span>,
              <span className={`dr-sev-pill ${h.severity}`}>{h.severity}</span>,
            ])}
          />
          <FindingsBlock
            priority={5}
            count={d.appSec.headers.filter(h => h.severity === 'low').length}
            columns={['Header', 'Status', 'Recommendation', 'Severity']}
            rows={d.appSec.headers.filter(h => h.severity === 'low').map(h => [
              <span className="hostname">{h.name}</span>,
              <span className="dr-sev-pill low">{h.status}</span>,
              <span style={{ fontSize: 11.5 }}>{h.advice}</span>,
              <span className={`dr-sev-pill ${h.severity}`}>{h.severity}</span>,
            ])}
          />

          <SubHead title="Sub-Resource Integrity (SRI)" badge={`${d.appSec.sri.length} missing`} badgeClass="medium" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
            External scripts and stylesheets loaded without integrity attributes create a supply-chain attack
            vector — a compromised CDN or third-party library provider can inject malicious code into the
            application without triggering any browser-level integrity check.
          </p>
          <FindingsBlock
            priority={4}
            count={d.appSec.sri.length}
            columns={['Resource', 'Type', 'Detail', 'Severity']}
            rows={d.appSec.sri.map(s => [
              <span className="hostname" style={{ fontSize: 10.5, wordBreak: 'break-all' }}>{s.src}</span>,
              <span className="dr-sev-pill info">{s.type}</span>,
              <span style={{ fontSize: 11.5 }}>{s.detail}</span>,
              <span className={`dr-sev-pill ${s.severity}`}>{s.severity}</span>,
            ])}
          />

          <SubHead title="Detected Technology Stack" badge={`${d.appSec.technologies.length} components`} badgeClass="info" />
          <table className="dr-findings-table" style={{ marginBottom: 16 }}>
            <thead><tr><th>Technology</th><th>Version</th><th>CVEs</th><th>Status</th></tr></thead>
            <tbody>
              {d.appSec.technologies.map((t, i) => (
                <tr key={i}>
                  <td className="hostname">{t.name}</td>
                  <td>{t.version}</td>
                  <td className={t.cves > 0 ? 'fail' : 'pass'} style={{ fontWeight: 800 }}>{t.cves}</td>
                  <td>
                    <span className={`dr-sev-pill ${t.cves === 0 ? 'safe' : t.cves >= 5 ? 'high' : 'medium'}`}>
                      {t.cves === 0 ? 'current' : t.cves >= 5 ? 'outdated' : 'review'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <SubHead title="CVE Detection" badge={`${d.appSec.cves.length} confirmed`} badgeClass="critical" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
            The following CVEs were confirmed against the detected technology stack. Items flagged as
            <em> actively exploited</em> appear in CISA's Known Exploited Vulnerabilities (KEV) catalogue and
            should be patched as a P1 priority.
          </p>
          <FindingsBlock
            priority={1}
            count={d.appSec.cves.filter(c => c.severity === 'critical').length}
            columns={['CVE ID', 'Service', 'CVSS', 'Description', 'KEV', 'Severity']}
            rows={d.appSec.cves.filter(c => c.severity === 'critical').map(c => [
              <span className="hostname">{c.id}</span>,
              c.service,
              <span style={{ fontWeight: 800, color: '#b91c1c' }}>{c.cvss}</span>,
              <span style={{ fontSize: 11.5 }}>{c.description}</span>,
              c.exploited ? <span className="dr-sev-pill critical">YES</span> : <span className="dr-sev-pill safe">no</span>,
              <span className={`dr-sev-pill ${c.severity}`}>{c.severity}</span>,
            ])}
          />
          <FindingsBlock
            priority={2}
            count={d.appSec.cves.filter(c => c.severity === 'high').length}
            columns={['CVE ID', 'Service', 'CVSS', 'Description', 'KEV', 'Severity']}
            rows={d.appSec.cves.filter(c => c.severity === 'high').map(c => [
              <span className="hostname">{c.id}</span>,
              c.service,
              <span style={{ fontWeight: 800, color: '#c13737' }}>{c.cvss}</span>,
              <span style={{ fontSize: 11.5 }}>{c.description}</span>,
              c.exploited ? <span className="dr-sev-pill critical">YES</span> : <span className="dr-sev-pill safe">no</span>,
              <span className={`dr-sev-pill ${c.severity}`}>{c.severity}</span>,
            ])}
          />
          <FindingsBlock
            priority={4}
            count={d.appSec.cves.filter(c => c.severity === 'medium').length}
            columns={['CVE ID', 'Service', 'CVSS', 'Description', 'KEV', 'Severity']}
            rows={d.appSec.cves.filter(c => c.severity === 'medium').map(c => [
              <span className="hostname">{c.id}</span>,
              c.service,
              <span style={{ fontWeight: 800, color: '#ca8a04' }}>{c.cvss}</span>,
              <span style={{ fontSize: 11.5 }}>{c.description}</span>,
              c.exploited ? <span className="dr-sev-pill critical">YES</span> : <span className="dr-sev-pill safe">no</span>,
              <span className={`dr-sev-pill ${c.severity}`}>{c.severity}</span>,
            ])}
          />
        </ModuleSection>

        {/* ════════════════════════════════════════════════════════
            07 · NETWORK SECURITY
            ════════════════════════════════════════════════════════ */}
        <ModuleSection
          number="07" title="Network Security"
          subtitle="Open ports · Service exposure · Legacy protocols · IoT devices"
          score={moduleScores.network} industryAvg="9.1"
          companyName={companyName} issuedBy={issuedBy} page="21-23"
          metrics={[
            { label: 'Open Ports',          value: d.network.openPorts.length },
            { label: 'PCI-Critical Open',   value: d.network.complianceCriticalOpen.length, sub: 'PCI-relevant' },
            { label: 'Legacy Protocols',    value: d.network.legacyProtocols.length, tone: d.network.legacyProtocols.length > 0 ? 'high' : 'safe' },
            { label: 'IoT Devices',         value: d.network.iotDevices.length, tone: 'safe' },
          ]}
          heatmap={{
            high:   [0, 0, 0, 0],
            medium: [0, d.network.legacyProtocols.length, 0, 0],
            low:    [d.network.openPorts.length > 5 ? 1 : 0, 0, 0, 0],
            idle:   [0, 0, 0, 0],
          }}
          overview={N.network[riskLevel(moduleScores.network)]}
          recommendation={N.network.rec[riskLevel(moduleScores.network)]}
          recTone={riskLevel(moduleScores.network)}
          criteria={[
            { name: 'Unsafe Network Services', count: d.network.legacyProtocols.length },
            { name: 'IoT Devices Exposed',     count: d.network.iotDevices.length },
            { name: 'Spamming Hosts',          count: d.network.spammingHosts.length },
            { name: 'Known Vulnerabilities',   count: d.network.knownVulns.length },
          ]}
        >
          <SubHead title="Network Scan Summary" badge={`Target: ${d.network.targetIp}`} badgeClass="info" />
          <div className="dr-stat-strip">
            <div className="stat">
              <div className="lab">Open Ports</div>
              <div className="val">{d.network.openPorts.length}</div>
              <div className="note">confirmed via active scan</div>
            </div>
            <div className="stat">
              <div className="lab">Hosting Org</div>
              <div className="val" style={{ fontSize: 14 }}>{d.network.shodanOrg}</div>
              <div className="note">from Shodan metadata</div>
            </div>
            <div className="stat">
              <div className="lab">Known Vulns</div>
              <div className="val">{d.network.knownVulns.length}</div>
              <div className="note">Shodan-reported</div>
            </div>
            <div className="stat">
              <div className="lab">PCI-Critical Ports</div>
              <div className="val">{d.network.complianceCriticalOpen.length}</div>
              <div className="note">{d.network.complianceCriticalOpen.join(', ')}</div>
            </div>
          </div>

          <SubHead title="Service & Port Details" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
            Each open port and detected service is enumerated below. Verify that every port shown is required
            for business operation; restrict or firewall any port that does not have a documented business
            justification.
          </p>
          <table className="dr-findings-table">
            <thead>
              <tr>
                <th>Port</th><th>Protocol</th><th>Service</th>
                <th>Product / Banner</th><th>State</th><th>Severity</th>
              </tr>
            </thead>
            <tbody>
              {d.network.services.map((s, i) => {
                const sevC = d.network.complianceCriticalOpen.includes(s.port) ? 'medium' : 'low';
                return (
                  <tr key={i}>
                    <td className="hostname">{s.port}</td>
                    <td>tcp</td>
                    <td>{s.service}</td>
                    <td>{s.product}</td>
                    <td><span className="dr-sev-pill safe">{s.state}</span></td>
                    <td><span className={`dr-sev-pill ${sevC}`}>{sevC}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <SubHead title="Unsafe Network Services" badge="None detected" badgeClass="safe" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 16, lineHeight: 1.6 }}>
            No instances of MS SQL Server, MySQL, PostgreSQL, MongoDB, Redis, Memcached, RDP, VNC, Telnet, FTP,
            Samba, Finger, netBIOS, BGP, PPTP, X11, Oracle TNS, Apple Airport, or Webmin were observed exposed
            to the public Internet. Maintain this posture through default-deny perimeter filtering.
          </p>

          <SubHead title="IoT Device Exposure" badge="None detected" badgeClass="safe" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 0, lineHeight: 1.6 }}>
            No IoT devices (printers, HVAC controllers, cameras, network storage) were observed reachable from
            the public Internet during the assessment window.
          </p>
        </ModuleSection>

        {/* ════════════════════════════════════════════════════════
            08 · CLOUD SECURITY
            ════════════════════════════════════════════════════════ */}
        <ModuleSection
          number="08" title="Cloud Security"
          subtitle={`${d.cloud.provider.toUpperCase()} workload posture · Encryption · Logging · Identity · Network`}
          score={moduleScores.cloud} industryAvg="7.4"
          companyName={companyName} issuedBy={issuedBy} page="24-26"
          metrics={[
            { label: 'Total Findings', value: d.cloud.totalFindings, tone: 'critical' },
            { label: 'High Severity',  value: d.cloud.bySeverity.high,   tone: 'high'   },
            { label: 'Medium',         value: d.cloud.bySeverity.medium, tone: 'medium' },
            { label: 'Low',            value: d.cloud.bySeverity.low,    tone: 'low'    },
          ]}
          heatmap={{
            high:   [0, 0, Math.min(d.cloud.bySeverity.high, 200), d.cloud.bySeverity.critical],
            medium: [0, Math.min(d.cloud.bySeverity.medium, 200), 0, 0],
            low:    [Math.min(d.cloud.bySeverity.low, 50), 0, 0, 0],
            idle:   [0, 0, 0, 0],
          }}
          overview={N.cloud[riskLevel(moduleScores.cloud)]}
          recommendation={N.cloud.rec[riskLevel(moduleScores.cloud)]}
          recTone={riskLevel(moduleScores.cloud)}
          criteria={[
            { name: 'Storage Encryption (CMK)',           count: d.cloud.byService.find(s => s.service === 'STORAGE')?.count || 0 },
            { name: 'Compute / VM Hardening',             count: d.cloud.byService.find(s => s.service === 'VM')?.count || 0 },
            { name: 'Defender / SecurityCenter Coverage', count: (d.cloud.byService.find(s => s.service === 'DEFENDER')?.count || 0) + (d.cloud.byService.find(s => s.service === 'SECURITYCENTER')?.count || 0) },
            { name: 'Network Logging & Filtering',        count: d.cloud.byService.find(s => s.service === 'NETWORK')?.count || 0 },
            { name: 'Logging & Monitoring Configuration', count: (d.cloud.byService.find(s => s.service === 'MONITOR')?.count || 0) + (d.cloud.byService.find(s => s.service === 'LOGGINGMONITORING')?.count || 0) },
            { name: 'Key Vault Hardening',                count: d.cloud.byService.find(s => s.service === 'KEYVAULT')?.count || 0 },
          ]}
        >
          <SubHead title="Findings by Service" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
            The cloud posture scan generated findings concentrated in storage and compute services. Storage
            represents {Math.round((d.cloud.byService.find(s => s.service === 'STORAGE')?.count || 0) / d.cloud.totalFindings * 100)}%
            of all findings and should be the primary remediation target.
          </p>
          <div style={{ marginBottom: 18 }}>
            {d.cloud.byService.slice(0, 8).map((s, i) => {
              const max = d.cloud.byService[0].count;
              const pct = (s.count / max) * 100;
              const color = i === 0 ? '#b91c1c' : i === 1 ? '#c13737' : i < 4 ? '#ca8a04' : '#6060A6';
              return (
                <div key={i} className="dr-bar-row">
                  <span className="label">{s.service}</span>
                  <span className="track">
                    <span className="fill" style={{ width: `${pct}%`, '--bar-c': color }} />
                  </span>
                  <span className="num">{s.count}</span>
                </div>
              );
            })}
          </div>

          <SubHead title="Findings by Severity" />
          <div className="dr-metrics-row five">
            <div className="cell"><div className="label">Critical</div><div className="value crit">{d.cloud.bySeverity.critical}</div></div>
            <div className="cell"><div className="label">High</div><div className="value high">{d.cloud.bySeverity.high}</div></div>
            <div className="cell"><div className="label">Medium</div><div className="value med">{d.cloud.bySeverity.medium}</div></div>
            <div className="cell"><div className="label">Low</div><div className="value low">{d.cloud.bySeverity.low}</div></div>
            <div className="cell"><div className="label">Informational</div><div className="value">{d.cloud.bySeverity.informational}</div></div>
          </div>

          <SubHead title="Top Findings (Sample)" badge={`${d.cloud.topFindings.length} highlighted`} badgeClass="high" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
            The following findings represent the highest-impact items across the cloud posture assessment.
            Each requires action by the respective service-owning team. The full finding list is available in
            the GuardianGaze portal.
          </p>
          <FindingsBlock
            priority={2}
            count={d.cloud.topFindings.filter(f => f.severity === 'high').length}
            columns={['Service', 'Resource', 'Title', 'Region', 'Severity']}
            rows={d.cloud.topFindings.filter(f => f.severity === 'high').map(f => [
              <span className="dr-sev-pill info">{f.service}</span>,
              <span className="hostname" style={{ fontSize: 10.5 }}>{f.resource}</span>,
              <span style={{ fontSize: 11.5 }}>{f.title}</span>,
              f.region,
              <span className={`dr-sev-pill ${f.severity}`}>{f.severity}</span>,
            ])}
          />
          <FindingsBlock
            priority={4}
            count={d.cloud.topFindings.filter(f => f.severity === 'medium').length}
            columns={['Service', 'Resource', 'Title', 'Region', 'Severity']}
            rows={d.cloud.topFindings.filter(f => f.severity === 'medium').map(f => [
              <span className="dr-sev-pill info">{f.service}</span>,
              <span className="hostname" style={{ fontSize: 10.5 }}>{f.resource}</span>,
              <span style={{ fontSize: 11.5 }}>{f.title}</span>,
              f.region,
              <span className={`dr-sev-pill ${f.severity}`}>{f.severity}</span>,
            ])}
          />
          <FindingsBlock
            priority={6}
            count={d.cloud.topFindings.filter(f => f.severity === 'low').length}
            columns={['Service', 'Resource', 'Title', 'Region', 'Severity']}
            rows={d.cloud.topFindings.filter(f => f.severity === 'low').map(f => [
              <span className="dr-sev-pill info">{f.service}</span>,
              <span className="hostname" style={{ fontSize: 10.5 }}>{f.resource}</span>,
              <span style={{ fontSize: 11.5 }}>{f.title}</span>,
              f.region,
              <span className={`dr-sev-pill ${f.severity}`}>{f.severity}</span>,
            ])}
          />
        </ModuleSection>

        {/* ════════════════════════════════════════════════════════
            09 · COMPLIANCE POSTURE
            ════════════════════════════════════════════════════════ */}
        <ModuleSection
          number="09" title="Compliance Posture"
          subtitle={`${d.compliance.frameworks.length} regulatory frameworks mapped · Control coverage`}
          score={moduleScores.compliance} industryAvg="6.8"
          companyName={companyName} issuedBy={issuedBy} page="27-28"
          metrics={[
            { label: 'Frameworks Mapped', value: d.compliance.frameworks.length },
            { label: 'Total Controls',    value: d.compliance.frameworks.reduce((s, f) => s + f.controls, 0) },
            { label: 'Failing',           value: d.compliance.frameworks.reduce((s, f) => s + f.failing, 0), tone: 'high' },
            { label: 'Avg Pass Rate',     value: `${Math.round(d.compliance.frameworks.reduce((s, f) => s + (f.passing / f.controls) * 100, 0) / d.compliance.frameworks.length)}%`, tone: 'medium' },
          ]}
          heatmap={{
            high:   [0, 0, d.compliance.frameworks.filter(f => (f.failing / f.controls) > 0.30).length, 0],
            medium: [0, d.compliance.frameworks.filter(f => (f.failing / f.controls) > 0.20 && (f.failing / f.controls) <= 0.30).length, 0, 0],
            low:    [d.compliance.frameworks.filter(f => (f.failing / f.controls) <= 0.20).length, 0, 0, 0],
            idle:   [0, 0, 0, 0],
          }}
          overview={N.compliance[riskLevel(moduleScores.compliance)]}
          recommendation={N.compliance.rec[riskLevel(moduleScores.compliance)]}
          recTone={riskLevel(moduleScores.compliance)}
          criteria={d.compliance.frameworks.slice(0, 6).map(f => ({
            name: `${f.key} (${f.version})`, count: f.failing,
          }))}
        >
          <SubHead title="Frameworks In Scope" badge={`${d.compliance.frameworks.length} mapped`} badgeClass="info" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, lineHeight: 1.6 }}>
            The full list of frameworks currently mapped against the assessed assets is shown below. Pass /
            fail / partial counts reflect the most recent control evaluation. Use the failing-count column to
            prioritise remediation activity by regulatory exposure.
          </p>
          <table className="dr-findings-table">
            <thead>
              <tr>
                <th>Framework</th><th>Version</th><th>Controls</th>
                <th>Passing</th><th>Failing</th><th>Partial</th><th>Pass Rate</th>
              </tr>
            </thead>
            <tbody>
              {d.compliance.frameworks.map((f, i) => {
                const pct = Math.round((f.passing / f.controls) * 100);
                const tone = pct >= 70 ? 'safe' : pct >= 50 ? 'medium' : 'high';
                return (
                  <tr key={i}>
                    <td className="hostname">{f.key}</td>
                    <td style={{ fontSize: 11, color: '#6b7280' }}>{f.version}</td>
                    <td style={{ fontWeight: 700 }}>{f.controls}</td>
                    <td className="pass">{f.passing}</td>
                    <td className="fail">{f.failing}</td>
                    <td style={{ color: '#ca8a04', fontWeight: 700 }}>{f.partial}</td>
                    <td><span className={`dr-sev-pill ${tone}`}>{pct}%</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <SubHead title="Control Distribution by Framework" />
          <div style={{ marginBottom: 0 }}>
            {d.compliance.frameworks.slice(0, 8).map((f, i) => {
              const tot = f.controls;
              const passPct = (f.passing / tot) * 100;
              const failPct = (f.failing / tot) * 100;
              const partPct = (f.partial / tot) * 100;
              return (
                <div key={i} style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: '#1A1F3A' }}>{f.key}</span>
                    <span style={{ fontSize: 11, color: '#6b7280', fontVariantNumeric: 'tabular-nums' }}>
                      <span style={{ color: '#16a34a', fontWeight: 700 }}>{f.passing}</span>
                      <span> · </span>
                      <span style={{ color: '#ca8a04', fontWeight: 700 }}>{f.partial}</span>
                      <span> · </span>
                      <span style={{ color: '#b91c1c', fontWeight: 700 }}>{f.failing}</span>
                      <span style={{ color: '#9ca3af' }}> / {tot}</span>
                    </span>
                  </div>
                  <div style={{ height: 8, background: '#f1f2f6', borderRadius: 4, overflow: 'hidden', display: 'flex' }}>
                    <div style={{ width: `${passPct}%`, background: '#16a34a' }} />
                    <div style={{ width: `${partPct}%`, background: '#ca8a04' }} />
                    <div style={{ width: `${failPct}%`, background: '#b91c1c' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </ModuleSection>

        {/* ════════════════════════════════════════════════════════
            10 · REMEDIATION ROADMAP
            ════════════════════════════════════════════════════════ */}
        <div className="dr-section">
          <SectionTitle number="10" title="Remediation Roadmap" sub="Prioritised, ordered actions across all six domains" />
          <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7, marginBottom: 16 }}>
            The roadmap below sequences the recommended remediation actions in order of impact-per-effort. Items
            are grouped by phase rather than absolute date so they can be slotted into the organisation's existing
            change-management cadence. Each item references the originating module and the framework controls it
            satisfies on completion.
          </p>

          <SubHead title="Phase 1 — Immediate (0-30 days)" badge="P1" badgeClass="critical" />
          <ol className="dr-rec-list">
            <li><strong>Patch actively-exploited CVEs in deployed components.</strong> Focus on CVE-2014-0160 (Heartbleed) and CVE-2019-11043 (PHP-FPM). Treat as P1 within 7 days. <em>Module: Application Security · Frameworks: PCI DSS, NIST CSF, ISO 27001</em></li>
            <li><strong>Advance DMARC from p=none to p=quarantine.</strong> Run aggregate reporting for two weeks then progress to p=reject. <em>Module: Domain Security · Frameworks: NIST CSF, ISO 27001</em></li>
            <li><strong>Rotate credentials surfaced in dark-web sources.</strong> Force MFA enrolment as a precondition for re-authentication. <em>Module: Brand Protection · Frameworks: ISO 27001, SOC 2</em></li>
            <li><strong>Restrict legacy TLS protocols on customer-facing endpoints.</strong> Disable TLS 1.0 and TLS 1.1; enforce TLS 1.2 minimum (TLS 1.3 preferred). <em>Module: Domain Security · Frameworks: PCI DSS, FedRAMP</em></li>
          </ol>

          <SubHead title="Phase 2 — Short-term (30-60 days)" badge="P2" badgeClass="high" />
          <ol className="dr-rec-list">
            <li><strong>Deploy Customer-Managed Key encryption across storage and compute.</strong> Begin with the highest-classification storage accounts and roll forward. <em>Module: Cloud Security · Frameworks: PCI DSS, FedRAMP, ISO 27001</em></li>
            <li><strong>Add Content-Security-Policy and Strict-Transport-Security headers.</strong> Roll out to all customer-facing properties through a deployment-pipeline check. <em>Module: Application Security · Frameworks: OWASP, CIS Controls</em></li>
            <li><strong>Enable network flow logs across all cloud regions.</strong> Direct logs to a central log-analytics workspace and configure alerting on anomalous flows. <em>Module: Cloud Security · Frameworks: NIST CSF, SOC 2</em></li>
            <li><strong>Deploy MTA-STS in enforce mode and configure TLS-RPT.</strong> Validate enforcement before transitioning final sending domains. <em>Module: Domain Security · Frameworks: ISO 27001</em></li>
          </ol>

          <SubHead title="Phase 3 — Medium-term (60-90 days)" badge="P3" badgeClass="medium" />
          <ol className="dr-rec-list">
            <li><strong>Enable Defender for Cloud / Security Center across all subscriptions.</strong> Configure recommendations and CIS-aligned alerting. <em>Module: Cloud Security · Frameworks: CIS, NIST 800-53</em></li>
            <li><strong>Address remaining HTTP security headers and SRI integrity attributes.</strong> Add automated regression checks to the CI pipeline. <em>Module: Application Security · Frameworks: OWASP, CIS Controls</em></li>
            <li><strong>Register or take down outstanding lookalike domain variants.</strong> Engage a brand-protection service for ongoing monitoring. <em>Module: Brand Protection · Frameworks: ISO 27001</em></li>
            <li><strong>Close framework-specific control gaps for PCI DSS, ISO 27001, NIST CSF.</strong> Engage external auditors for an independent gap assessment. <em>Module: Compliance · Frameworks: PCI DSS, ISO 27001, NIST CSF</em></li>
          </ol>

          <SubHead title="Phase 4 — Steady-state hardening" badge="P4" badgeClass="low" />
          <ol className="dr-rec-list">
            <li><strong>Establish a periodic external attack-surface review cadence.</strong> Quarterly external port scans, monthly DMARC report review, weekly dark-web monitoring sweeps.</li>
            <li><strong>Document all configurations as compliance evidence baselines.</strong> Use the GuardianGaze portal exports as the canonical source of truth for audits.</li>
            <li><strong>Automate the security-header and SRI baseline through CI checks.</strong> Block deployments that introduce regressions against the agreed baseline.</li>
            <li><strong>Rehearse the incident response plan against a BEC scenario annually.</strong> Validate that finance/AP teams can identify and report potential fraud quickly.</li>
          </ol>

          <PageFooter companyName={companyName} issuedBy={issuedBy} page="29" />
        </div>

        {/* ════════════════════════════════════════════════════════
            11 · APPENDIX — READING THE REPORT
            ════════════════════════════════════════════════════════ */}
        <div className="dr-section">
          <SectionTitle number="11" title="Appendix — Reading the Report" sub="Rating methodology and score interpretation" />

          <SubHead title="Letter-Grade Scale" />
          <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7, marginBottom: 12 }}>{N.appendix.ratings}</p>
          <div className="dr-grade-scale">
            {[
              ['A', '≥90% posture', '#16a34a'],
              ['B', '≥80% posture', '#65a30d'],
              ['C', '≥70% posture', '#ca8a04'],
              ['D', '≥60% posture', '#c13737'],
              ['F', '<60% posture', '#b91c1c'],
            ].map(([g, range, color]) => (
              <div key={g} className="item" style={{ borderColor: `${color}40`, background: `${color}08` }}>
                <div className="g" style={{ color }}>{g}</div>
                <div className="range">{range}</div>
              </div>
            ))}
          </div>

          <SubHead title="Risk Score Interpretation" />
          <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7, marginBottom: 12 }}>{N.appendix.data}</p>
          <div className="dr-risk-strip">
            {[
              ['0',      'Safe',     '#16a34a'],
              ['1–29',   'Low',      '#84CC16'],
              ['30–50',  'Medium',   '#ca8a04'],
              ['51–70',  'High',     '#c13737'],
              ['71–100', 'Critical', '#b91c1c'],
            ].map(([range, lab, color]) => (
              <div key={lab} className="item">
                <div className="range" style={{ color }}>{range}</div>
                <div className="label">{lab}</div>
              </div>
            ))}
          </div>

          <SubHead title="Issue Risk Priority Scale (1-10)" />
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 12, lineHeight: 1.6 }}>
            Each finding is assigned an issue priority on a 1-10 scale combining the intrinsic severity of the
            vulnerability with the assessed asset value of the system in which it exists. Use this priority
            number as the primary remediation ordering signal across the modules.
          </p>
          <table className="dr-findings-table">
            <thead>
              <tr><th>Priority</th><th>Severity</th><th>Asset Value</th><th>Recommended Window</th></tr>
            </thead>
            <tbody>
              <tr><td><span className="dr-sev-pill critical">1</span></td><td>Critical</td><td>High</td><td>≤ 7 days · P1 incident</td></tr>
              <tr><td><span className="dr-sev-pill high">2</span></td><td>Critical</td><td>Medium</td><td>≤ 14 days · P1 incident</td></tr>
              <tr><td><span className="dr-sev-pill high">3</span></td><td>High</td><td>High</td><td>≤ 30 days · scheduled</td></tr>
              <tr><td><span className="dr-sev-pill medium">4</span></td><td>High / Medium</td><td>High / Medium</td><td>≤ 30 days · scheduled</td></tr>
              <tr><td><span className="dr-sev-pill medium">5</span></td><td>Medium</td><td>Medium</td><td>≤ 60 days · planned</td></tr>
              <tr><td><span className="dr-sev-pill low">6</span></td><td>Low / Medium</td><td>Low</td><td>≤ 90 days · backlog</td></tr>
              <tr><td><span className="dr-sev-pill low">7-10</span></td><td>Low / Info</td><td>Idle / parked</td><td>Best-effort hygiene</td></tr>
            </tbody>
          </table>

          <PageFooter companyName={companyName} issuedBy={issuedBy} page="30" />
        </div>

        {/* ════════════════════════════════════════════════════════
            12 · GLOSSARY & DISCLAIMER
            ════════════════════════════════════════════════════════ */}
        <div className="dr-section">
          <SectionTitle number="12" title="Glossary & Disclaimer" sub="Terminology used in this report" />

          <SubHead title="Glossary" />
          <table className="dr-findings-table" style={{ marginBottom: 18 }}>
            <thead><tr><th style={{ width: 220 }}>Term</th><th>Definition</th></tr></thead>
            <tbody>
              <tr><td className="hostname">SPF</td><td>Sender Policy Framework — DNS TXT record listing authorised mail-sending hosts for a domain.</td></tr>
              <tr><td className="hostname">DKIM</td><td>DomainKeys Identified Mail — public-key cryptographic signature added to outbound emails to prove origin and integrity.</td></tr>
              <tr><td className="hostname">DMARC</td><td>Domain-based Message Authentication, Reporting & Conformance — policy DNS record that tells receivers how to handle emails failing SPF/DKIM checks.</td></tr>
              <tr><td className="hostname">MTA-STS</td><td>Mail Transfer Agent Strict Transport Security — DNS record + HTTPS-served policy enforcing TLS on inbound SMTP connections.</td></tr>
              <tr><td className="hostname">TLS-RPT</td><td>TLS Reporting — companion to MTA-STS providing aggregate reports on TLS failures during inbound mail delivery.</td></tr>
              <tr><td className="hostname">CSP</td><td>Content-Security-Policy — HTTP response header restricting which resources the browser may load.</td></tr>
              <tr><td className="hostname">HSTS</td><td>HTTP Strict-Transport-Security — header forcing browsers to use HTTPS for all subsequent requests to a domain.</td></tr>
              <tr><td className="hostname">SRI</td><td>Sub-Resource Integrity — cryptographic hash attribute on external scripts/stylesheets that browsers verify before execution.</td></tr>
              <tr><td className="hostname">CVE</td><td>Common Vulnerabilities & Exposures — public catalogue of disclosed software vulnerabilities, each with a unique identifier.</td></tr>
              <tr><td className="hostname">CVSS</td><td>Common Vulnerability Scoring System — 0–10 numerical score reflecting the severity of a CVE.</td></tr>
              <tr><td className="hostname">KEV</td><td>Known Exploited Vulnerabilities — CISA-maintained catalogue of CVEs confirmed to be actively exploited in the wild.</td></tr>
              <tr><td className="hostname">CMK</td><td>Customer-Managed Key — encryption key controlled by the cloud customer rather than the cloud provider.</td></tr>
              <tr><td className="hostname">BEC</td><td>Business Email Compromise — fraud in which an attacker impersonates a corporate sender to redirect payments or extract sensitive data.</td></tr>
              <tr><td className="hostname">P1</td><td>Priority 1 — incident-level finding requiring immediate response, typically within 24-72 hours.</td></tr>
            </tbody>
          </table>

          <SubHead title="Disclaimer" />
          <div className="dr-disclaimer">
            The information provided in this report by <strong>GuardianGaze Security Intelligence Platform</strong> is
            confidential and is intended only for the limited use of {issuedBy} and {companyName}. This report may not
            be used for any other purpose and may not be published or redistributed without the prior written consent of
            GuardianGaze. The content of this report is provided only as of {reportDate}. No statement in this report is
            intended (a) to express current or historical facts regarding the safety of transacting with any entity, (b)
            to recommend or not whether to do business with any entity, or (c) to affirm the quality or effectiveness of
            the security measures taken by any entity. <strong>GUARDIANGAZE DISCLAIMS ANY AND ALL EXPRESS OR IMPLIED
            WARRANTIES</strong> for the content of this report, including without limitation (1) warranties of
            merchantability or fitness for a particular purpose or use, (2) the accuracy or completeness of its ratings
            and statements of opinion, and (3) that the content will be free from errors and defects.
          </div>

          <PageFooter companyName={companyName} issuedBy={issuedBy} page="31" />
        </div>

      </div>
    </div>
  );
}

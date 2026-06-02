import { IssueStatus, IssueSeverity } from './IssuesEnums';

// Mock data for the issues table
export const mockRootProps = {
  issues: [
    {
      id: "1",
      severity: IssueSeverity.Low,
      category: "Dark Web",
      title: "Missing HSTS",
      asset: "Hostname: aws:acct-2345",
      source: "Dark Web",
      discovered: "08/04/2025",
      slaDue: "08/04/2028",
      owner: "Unassigned",
      impact: 1.7,
      status: IssueStatus.Open,
      subtitle: "Dark web - Cloud(Azure)",
      cwe: "CWE-319",
      owasp: "A09:2025",
      description: "Enable strong TLS (>=1.2), disable weak ciphers, add HSTS, rotate secrets, retest automatically.",
      evidence: "Sample - Link",
      remediationPlan: [
        "Prioritize by business impact and exploitability.",
        "Apply controls; retest; attach proof of fix."
      ]
    },
    {
      id: "2",
      severity: IssueSeverity.Low,
      category: "DNS Health",
      title: "Self-Signed Cert",
      asset: "Cloud Account: 202.142.144.106",
      source: "External Scan",
      discovered: "08/01/2025",
      slaDue: "09/04/2025",
      owner: "Ibrahim",
      impact: 0.7,
      status: IssueStatus.Open,
      subtitle: "DNS Health - External Scan",
      cwe: "CWE-295",
      owasp: "A02:2021",
      description: "Replace self-signed certificates with CA-signed certificates to establish trust.",
      evidence: "Certificate Details - Link",
      remediationPlan: [
        "Obtain valid SSL certificate from trusted CA.",
        "Install and configure certificate properly."
      ]
    },
    {
      id: "3",
      severity: IssueSeverity.Medium,
      category: "Email Security",
      title: "Missing HSTS",
      asset: "Cloud Account: acme.com Cloud (AWS)",
      source: "Dark Web",
      discovered: "08/04/2025",
      slaDue: "08/04/2025",
      owner: "Unassigned",
      impact: 3.5,
      status: IssueStatus.Ignored
    },
    {
      id: "4",
      severity: IssueSeverity.Critical,
      category: "Domain Reputation",
      title: "SSL/TLS Weak Protocol",
      asset: "Cloud Account: 202.142.144.106",
      source: "Dark Web",
      discovered: "08/04/2025",
      slaDue: "08/04/2025",
      owner: "Unassigned",
      impact: 3.5,
      status: IssueStatus.Ignored
    },
    {
      id: "5",
      severity: IssueSeverity.Medium,
      category: "Network Security",
      title: "Outdated Library",
      asset: "Cloud Account: aws-acct-2345",
      source: "Cloud (Azure)",
      discovered: "08/04/2025",
      slaDue: "08/04/2025",
      owner: "Unassigned",
      impact: 3.5,
      status: IssueStatus.Ignored
    },
    {
      id: "6",
      severity: IssueSeverity.High,
      category: "Domain Reputation",
      title: "SSL/TLS Weak Protocol",
      asset: "Cloud Account: 202.142.144.106",
      source: "Cloud (AWS)",
      discovered: "08/04/2025",
      slaDue: "08/04/2025",
      owner: "Ibrahim",
      impact: 3.5,
      status: IssueStatus.Open
    },
    {
      id: "7",
      severity: IssueSeverity.Low,
      category: "Email Security",
      title: "Missing HSTS",
      asset: "Hostname: aws:acct-2345",
      source: "Dark Web",
      discovered: "08/04/2025",
      slaDue: "08/04/2028",
      owner: "Unassigned",
      impact: 1.7,
      status: IssueStatus.Resolved
    },
    {
      id: "8",
      severity: IssueSeverity.Low,
      category: "DNS Health",
      title: "Self-Signed Cert",
      asset: "Cloud Account: 202.142.144.106",
      source: "External Scan",
      discovered: "08/01/2025",
      slaDue: "09/04/2025",
      owner: "Ibrahim",
      impact: 0.7,
      status: IssueStatus.Open
    },
    {
      id: "9",
      severity: IssueSeverity.Medium,
      category: "Email Security",
      title: "Missing HSTS",
      asset: "Cloud Account: acme.com Cloud (AWS)",
      source: "Dark Web",
      discovered: "08/04/2025",
      slaDue: "08/04/2025",
      owner: "Unassigned",
      impact: 3.5,
      status: IssueStatus.Ignored
    },
    {
      id: "10",
      severity: IssueSeverity.Critical,
      category: "Domain Reputation",
      title: "SSL/TLS Weak Protocol",
      asset: "Cloud Account: 202.142.144.106",
      source: "Dark Web",
      discovered: "08/04/2025",
      slaDue: "08/04/2025",
      owner: "Unassigned",
      impact: 3.5,
      status: IssueStatus.Ignored
    },
    {
      id: "11",
      severity: IssueSeverity.Medium,
      category: "Email Security",
      title: "Missing HSTS",
      asset: "Cloud Account: acme.com Cloud (AWS)",
      source: "Dark Web",
      discovered: "08/04/2025",
      slaDue: "08/04/2025",
      owner: "Unassigned",
      impact: 3.5,
      status: IssueStatus.Ignored
    }
  ],
  currentPage: 1,
  totalPages: 10,
  totalResults: 28
};
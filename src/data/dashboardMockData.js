// Mock data for Results Dashboard

export const filterBadges = [
  { label: 'Low', count: 15, trend: 3, trendUp: true, color: '#00BC8B' },
  { label: 'Moderate', count: 12, trend: 2, trendDown: true, color: '#FFBE0C' },
  { label: 'High', count: 14, trend: 2, trendUp: true, color: '#FA5607' },
  { label: 'Critical', count: 6, trend: 1, trendUp: true, color: '#F42A73' }
];

export const portfolioRiskGrade = {
  grade: 'B',
  percentage: 50,
  score: '5.2/10',
  trend: '30-Day Trends',
  status: 'Improving'
};

export const complianceScore = {
  percentage: 100,
  scores: [
    { label: 'NIST:', value: '74%' },
    { label: 'ISO 27001:', value: '74%' },
    { label: 'GDPR:', value: '74%' }
  ]
};

export const criticalIssues = {
  count: 12,
  status: 'Issues',
  onTrack: 7,
  overdue: 5
};

export const darkWebCredentials = {
  count: 18,
  confirmed: 6,
  domains: 4,
  riskLevel: 'High Risks'
};

export const performanceSummary = {
  averageGrade: 'B',
  score: '8.2/10',
  breakdown: [
    { grade: 'A (8.5 - 10)', count: 9, percentage: 35, color: '#00BC8B' },
    { grade: 'B (7.0 - 8.4)', count: 7, percentage: 27, color: '#6060A6' },
        { grade: 'C (5.5 -6.9)', count: 5, percentage: 19, color: '#FFBE0C' },
    { grade: 'D (4.0 - 5.4)', count: 3, percentage: 12, color: '#FF730E' },
    { grade: 'F (0.0 - 3.9)', count: 2, percentage: 8, color: '#EF3737' }
  ]
};

export const topIssues = [
  {
    title: 'SSL/TLS Service Supports Weak Protocol',
    impacts: 4,
    findings: 2,
    severity: 'critical'
  },
  {
    title: 'Certificate Is Self-Signed',
    impacts: 3,
    findings: 3,
    severity: 'warning'
  },
  {
    title: 'Website Does Not Implement HSTS Best Practices',
    impacts: 1,
    findings: 1,
    severity: 'critical'
  }
];

export const companyOverview = {
  progress: 20,
  stats: [
    { label: 'Total Entities', value: 150 },
    { label: 'Open Issues', value: 20 },
    { label: 'Compliances', value: '78%' }
  ]
};

export const recentBreachEvents = [
  {
    organization: 'Organization SSL/TLS Service Supports',
    date: '01/05/2020',
    avatar: '/images/company-avatar-1.png'
  },
  {
    organization: 'Organization Humane Society Services',
    date: '10/02/2019',
    avatar: '/images/company-avatar-2.png'
  },
  {
    organization: 'Organization World Medical Relief',
    date: '08/04/2028',
    avatar: '/images/company-avatar-3.png'
  },
  {
    organization: 'Organization Global Fund for Women',
    date: '10/02/2017',
    avatar: '/images/company-avatar-2.png'
  }
];

export const recentlyAddedCompanies = [
  { name: 'World Medical Relief', grade: 'D', score: 4.5 },
  { name: 'The Greater Purpose', grade: 'F', score: 3.9 },
  { name: 'Dream Alive Center', grade: 'C', score: 6.1 },
  { name: 'Global Fund for Women', grade: 'C', score: 6.7 },
  { name: 'Clothe the Poor', grade: 'B', score: 8.4 }
];

export const scoreTrendsData = [
  { month: '2m', value: 120 },
  { month: '3m', value: 110 },
  { month: '5m', value: 130 },
  { month: '6m', value: 125 },
  { month: '7m', value: 145 },
  { month: '8m', value: 140 }
];

export const cloudSecurityPosture = [
  {
    name: 'Cloud',
    accounts: 7,
    risks: [
      { level: 'severe', count: 5 },
      { level: 'warning', count: 2 }
    ]
  },
  {
    name: 'Azure',
    accounts: 2,
    logo: '/images/azure-logo.png',
    risks: [
      { level: 'low', count: 5 },
      { level: 'medium', count: 2 },
      { level: 'warning', count: 2 }
    ]
  },
  {
    name: 'GCP',
    accounts: 3,
    logo: '/images/gcp-logo.png',
    risks: [
      { level: 'low', count: 5 },
      { level: 'medium', count: 2 },
      { level: 'warning', count: 2 }
    ]
  },
  {
    name: 'SLA',
    accounts: 5,
    risks: [
      { level: 'low', count: 5 },
      { level: 'warning', count: 2 }
    ]
  }
];

export const darkWebIntelligence = [
  {
    email: 'john@acme.com',
    type: 'Stealer Logs, Email + Password',
    time: '2d ago',
    risk: 'Severe Risk'
  },
  {
    email: 'service@acme.com',
    type: 'Stealer Logs, Email + Password',
    time: '2d ago',
    risk: 'Low Risk'
  },
  {
    email: 'service@acme.com',
    type: 'Stealer Logs, Email + Password',
    time: '2d ago',
    risk: 'High Risks'
  }
];

export const benchmarkData = {
  yourScore: { label: 'You', value: 65, percentage: 'B (82%)' },
  industryScore: { label: 'Industry', value: 150, percentage: 'A (92%)' }
};

export const riskPriorityMatrix = {
  rows: ['High', 'Medium', 'Low', 'Idle'],
  columns: ['Low', 'Medium', 'High', 'Critical'],
  data: [
    [13, 8, 6, 4],
    [5, 12, 176, 8],
    [0, 36, 12, 0],
    [0, 0, 0, 0]
  ],
  colors: ['#00BC8B', '#6060A6', '#FFBE0C', '#EF3737']};

export const criticalSeverityIssues = [
  {
    criteria: 'IOT Devices',
    issue: 'Hikivision Video Surveillance',
    asset: '202.142.144.106',
    hostname: 'tmgm.net',
    sla: 'On Track'
  },
  {
    criteria: 'Unsafe Network Services',
    issue: 'Redis',
    asset: '116.90.111.22',
    hostname: 'networkservices.net',
    sla: 'Overdue'
  },
  {
    criteria: 'Unsafe Network Services',
    issue: 'MS SQL Server Monitor',
    asset: '116.90.122.44',
    hostname: 'networkservices.net',
    sla: 'Overdue'
  },
  {
    criteria: 'Unsafe Network Services',
    issue: 'MySQL',
    asset: '11.90.122.221',
    hostname: 'networkservices.net',
    sla: 'Overdue'
  },
  {
    criteria: 'IOT Devices',
    issue: 'Hikivision Video Surveillance',
    asset: '202.142.144.106',
    hostname: 'tmgm.net',
    sla: 'On Track'
  }
];

export const lowestRatedCompanies = [
  { name: 'Dream Alive Center', grade: 'D', score: 3.9 },
  { name: 'Global Fund for Women', grade: 'F', score: 4.5 },
  { name: 'The Greater Purpose', grade: 'C', score: 6.1 },
  { name: 'World Medical Relief', grade: 'C', score: 6.7 },
  { name: 'Clothe the Poor', grade: 'B', score: 7.1 }
];

export const recentAlerts = [
  {
    title: 'New critical issue detected in Vendor X',
    subtitle: '4 point score Impacts, 2 findings',
    type: 'warning'
  },
  {
    title: 'Digital footprint mapped',
    subtitle: '12 Domains discovered',
    type: 'info'
  },
  {
    title: 'Baseline risk generated',
    subtitle: 'C(6.3/10)',
    type: 'warning'
  },
  {
    title: 'Baseline Risk grade Generated',
    subtitle: 'C(6.3/10)',
    type: 'alert'
  },
  {
    title: 'Digital Footprint Mapped',
    subtitle: '12 Domains discovered',
    type: 'info'
  }
];

export const quickReports = [
  {
    title: 'Executive Summary',
    subtitle: 'Get over all summaries',
    count: '3 Summaries'
  },
  {
    title: 'Vendor Risk Report',
    subtitle: "Get all vendor's detailed reports here",
    count: '50 Reports'
  },
  {
    title: 'Compliance Snapshot',
    subtitle: 'All compliances overview',
    count: '10 Snapshots'
  },
  {
    title: 'Portfolio Export (CSV)',
    subtitle: "Get all portfolio's CSV",
    count: '500 Reports'
  }
];
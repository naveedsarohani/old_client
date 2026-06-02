export const CONFIG = {
  LARAVEL_API_URL: import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : 'http://20.102.97.203:8000/api',

  USE_MOCK: false,

  AWS_CFN_TEMPLATE_URL: "https://your-bucket.s3.amazonaws.com/create_role_to_assume_cfn.yaml",
  AWS_TRUSTED_PRINCIPAL: "arn:aws:iam::111122223333:role/GuardianGazeScanner",

  AZURE_APP_CLIENT_ID: "00000000-0000-0000-0000-000000000000",
  AZURE_REDIRECT_URI: "https://app.guardiangaze.com/cloud-security/azure/callback",

  POLL_INTERVAL_MS: 5000,
};

export const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export function getMockScanData() {
  return {
    scan_id: 'mock_scan_id', provider: 'aws', status: 'completed',
    started_at: new Date().toISOString(), completed_at: new Date().toISOString(),
    duration_seconds: 42,
    summary: { total: 2, by_severity: { critical: 1, high: 1, medium: 0, low: 0, informational: 0 }, by_tool: { prowler: 1, scoutsuite: 1 }, by_service: { S3: 1, IAM: 1 }, risk_score: 35, risk_label: 'Elevated' },
    findings: [
      { id: 'cfd_1', tool: 'prowler', severity: 'critical', service: 'S3', title: 'S3 bucket allows public access', description: 'Buckets must block public access.', detail: "S3 bucket 'demo-uploads' is publicly accessible.", event_code: 's3_bucket_public_access', eventCode: 's3_bucket_public_access', resources: [{ region: 'us-east-1', name: 'demo-uploads', type: 'AwsS3Bucket', uid: 'arn:aws:s3:::demo-uploads' }], compliance: [] },
      { id: 'cfd_2', tool: 'scoutsuite', severity: 'high', service: 'IAM', title: 'Console users should have MFA enabled', description: 'Multi-factor required.', detail: "User 'deploy-bot' has console access without MFA.", event_code: null, eventCode: null, resources: [{ region: 'global', name: 'deploy-bot', type: 'AwsIamUser', uid: 'arn:aws:iam::1234:user/deploy-bot' }], compliance: [{ name: 'CIS-AWS', reference: '1.5', version: '1.3' }] },
    ],
  };
}

export function isAuthError(msg) {
  if (!msg) return false;
  const lower = String(msg).toLowerCase();
  return lower.includes('unauthenticated') || lower.includes('unauthorized') || lower.includes('401');
}

export const normalizeSeverity = (s) => {
  if (!s) return "Unknown";
  const k = String(s).toLowerCase();
  if (k.startsWith("crit")) return "Critical";
  if (k.startsWith("hi")) return "High";
  if (k.startsWith("med")) return "Medium";
  if (k.startsWith("lo")) return "Low";
  if (k.startsWith("info")) return "Informational";
  return "Unknown";
};

export const SEVERITY_META = {
  Critical: { rank: 5, dot: "#dc2626", text: "text-red-700", bg: "bg-red-50", border: "border-red-200", soft: "bg-red-100/60" },
  High: { rank: 4, dot: "#ea580c", text: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200", soft: "bg-orange-100/60" },
  Medium: { rank: 3, dot: "#ca8a04", text: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200", soft: "bg-amber-100/60" },
  Low: { rank: 2, dot: "#0284c7", text: "text-sky-700", bg: "bg-sky-50", border: "border-sky-200", soft: "bg-sky-100/60" },
  Informational: { rank: 1, dot: "#64748b", text: "text-gray-600", bg: "bg-gray-50", border: "border-gray-200", soft: "bg-gray-100/60" },
  Unknown: { rank: 0, dot: "#94a3b8", text: "text-gray-500", bg: "bg-gray-50", border: "border-gray-200", soft: "bg-gray-100/60" },
};

export const SERVICE_TO_CATEGORY = {
  RBAC: 'cs-cat-iam', KEYVAULT: 'cs-cat-iam', DEFENDER: 'cs-cat-iam',
  STORAGE: 'cs-cat-storage', LOGGINGMONITORING: 'cs-cat-storage',
  VM: 'cs-cat-compute', AKS: 'cs-cat-compute', CONTAINERREGISTRY: 'cs-cat-compute',
  NETWORK: 'cs-cat-network', MONITOR: 'cs-cat-network', SECURITYCENTER: 'cs-cat-network',
};

export const FRAMEWORK_CONFIG = [
  { name: 'CIS Azure', services: ['STORAGE', 'MONITOR', 'KEYVAULT', 'NETWORK', 'VM', 'RBAC', 'DEFENDER', 'SECURITYCENTER'] },
  { name: 'NIST CSF', services: ['VM', 'NETWORK', 'RBAC', 'DEFENDER', 'MONITOR', 'AKS', 'SECURITYCENTER'] },
  { name: 'SOC 2', services: ['STORAGE', 'KEYVAULT', 'CONTAINERREGISTRY', 'LOGGINGMONITORING', 'DEFENDER'] },
];

export const CATEGORY_CONFIG = [
  {
    name: 'IAM & Access Control',
    id: 'cs-cat-iam',
    services: ['RBAC', 'KEYVAULT', 'DEFENDER'],
    iconKey: 'ShieldAlert',
    iconClass: 'bg-critical-secondary text-critical',
    description: 'Identity, permissions, and key management risks that could allow unauthorized access to your cloud environment.',
  },
  {
    name: 'Storage & Data',
    id: 'cs-cat-storage',
    services: ['STORAGE', 'LOGGINGMONITORING'],
    iconKey: 'Database',
    iconClass: 'bg-primary-secondary text-primary',
    description: 'Data storage misconfiguration and audit log gaps that expose sensitive information.',
  },
  {
    name: 'Compute & Containers',
    id: 'cs-cat-compute',
    services: ['VM', 'AKS', 'CONTAINERREGISTRY'],
    iconKey: 'Cloud',
    iconClass: 'bg-info-secondary text-info',
    description: 'Virtual machines, Kubernetes clusters, and container image vulnerabilities.',
  },
  {
    name: 'Network Security',
    id: 'cs-cat-network',
    services: ['NETWORK', 'MONITOR', 'SECURITYCENTER'],
    iconKey: 'Layers',
    iconClass: 'bg-medium-secondary text-medium',
    description: 'Network security rules, alert coverage gaps, and monitoring posture weaknesses.',
  },
];

// Single source of truth — string values must match backend constants exactly.

export const AlertStatus = {
    Open:          'open',
    Acknowledged:  'acknowledged',
    InProgress:    'in_progress',
    Resolved:      'resolved',
    Suppressed:    'suppressed',
    FalsePositive: 'false_positive',
    AcceptedRisk:  'accepted_risk',
};

export const TerminalStatuses = [
    AlertStatus.Resolved,
    AlertStatus.Suppressed,
    AlertStatus.FalsePositive,
    AlertStatus.AcceptedRisk,
];

export const ActiveStatuses = [
    AlertStatus.Open,
    AlertStatus.Acknowledged,
    AlertStatus.InProgress,
];

export const AlertStatusLabel = {
    [AlertStatus.Open]:          'Open',
    [AlertStatus.Acknowledged]:  'Acknowledged',
    [AlertStatus.InProgress]:    'In Progress',
    [AlertStatus.Resolved]:      'Resolved',
    [AlertStatus.Suppressed]:    'Suppressed',
    [AlertStatus.FalsePositive]: 'False Positive',
    [AlertStatus.AcceptedRisk]:  'Accepted Risk',
};

export const AlertSeverity = {
    Critical: 'critical',
    High:     'high',
    Medium:   'medium',
    Low:      'low',
};

export const SeverityLabel = {
    [AlertSeverity.Critical]: 'Critical',
    [AlertSeverity.High]:     'High',
    [AlertSeverity.Medium]:   'Medium',
    [AlertSeverity.Low]:      'Low',
};

export const SeverityOrder = [
    AlertSeverity.Critical,
    AlertSeverity.High,
    AlertSeverity.Medium,
    AlertSeverity.Low,
];

export const SlaState = {
    OnTrack:  'on_track',
    AtRisk:   'at_risk',
    Breached: 'breached',
};

export const SlaStateLabel = {
    [SlaState.OnTrack]:  'On Track',
    [SlaState.AtRisk]:   'At Risk',
    [SlaState.Breached]: 'Breached',
};

export const AlertFilterTab = {
    All:          'All Alerts',
    Open:         'Open',
    Resolved:     'Resolved',
    Acknowledged: 'Acknowledged',
    CriticalOnly: 'Critical',
    Breached:     'SLA Breached',
};

export const IntegrationKey = {
    Jira:       'jira',
    Slack:      'slack',
    Teams:      'teams',
    ServiceNow: 'servicenow',
    PagerDuty:  'pagerduty',
    Webhook:    'webhook',
    Email:      'email',
};

export const IntegrationLabel = {
    [IntegrationKey.Jira]:       'Atlassian Jira',
    [IntegrationKey.Slack]:      'Slack',
    [IntegrationKey.Teams]:      'Microsoft Teams',
    [IntegrationKey.ServiceNow]: 'ServiceNow',
    [IntegrationKey.PagerDuty]:  'PagerDuty',
    [IntegrationKey.Webhook]:    'Generic Webhook',
    [IntegrationKey.Email]:      'Email',
};

export const IntegrationKind = {
    Ticketing: 'ticketing',
    Messaging: 'messaging',
};

export const IntegrationMeta = {
    [IntegrationKey.Jira]:       { kind: IntegrationKind.Ticketing, brand: '#0052CC' },
    [IntegrationKey.Slack]:      { kind: IntegrationKind.Messaging, brand: '#E01E5A' },
    [IntegrationKey.Teams]:      { kind: IntegrationKind.Messaging, brand: '#6264A7' },
    [IntegrationKey.ServiceNow]: { kind: IntegrationKind.Ticketing, brand: '#62D84E' },
    [IntegrationKey.PagerDuty]:  { kind: IntegrationKind.Ticketing, brand: '#06AC38' },
    [IntegrationKey.Webhook]:    { kind: IntegrationKind.Messaging, brand: '#6060A6' },
    [IntegrationKey.Email]:      { kind: IntegrationKind.Messaging, brand: '#6060A6' },
};

export const ModuleKey = {
    BrandProtection:     'brand_protection',
    DomainSecurity:      'domain_security',
    ApplicationSecurity: 'application_security',
    NetworkSecurity:     'network_security',
    CloudSecurity:       'cloud_security',
    Compliance:          'compliance',
};

export const ModuleLabel = {
    [ModuleKey.BrandProtection]:     'Brand Protection',
    [ModuleKey.DomainSecurity]:      'Domain Security',
    [ModuleKey.ApplicationSecurity]: 'Application Security',
    [ModuleKey.NetworkSecurity]:     'Network Security',
    [ModuleKey.CloudSecurity]:       'Cloud Security',
    [ModuleKey.Compliance]:          'Compliance',
};

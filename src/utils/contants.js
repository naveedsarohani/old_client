import resolveConfig from 'tailwindcss/resolveConfig';
import tailwindConfig from '../../tailwind.config.js';

const { theme: { colors } } = resolveConfig(tailwindConfig);

export const RISK_ICON_STYLES = {
    Safe:   { background: colors.success.secondary, color: colors.success.DEFAULT },
    Low:    { background: colors.success.secondary, color: colors.success.DEFAULT },
    Medium: { background: colors.medium.secondary,  color: colors.medium.DEFAULT },
    High:   { background: colors.high.secondary,    color: colors.high.DEFAULT },
};

export const DOMAIN_EXPIRY_BAR_STYLES = [
    { label: '<30 days', color: colors.critical.DEFAULT, width: 100, max: 30 },
    { label: '<60 days', color: colors.high.DEFAULT,     width: 66,  max: 60 },
    { label: '<90 days', color: colors.medium.DEFAULT,   width: 33,  max: 90 },
    { label: 'Safe',     color: colors.success.DEFAULT,  width: 15,  max: Infinity },
];

export const DOMAIN_PRIORITY_FINDINGS = [
  { check: 'spf',     status: 'Softfail',     iconColor: '#f59e0b', iconBgColor: '#fef3c7' },
  { check: 'dmarc',   status: 'Missing',      iconColor: '#EF3737', iconBgColor: '#fee'    },
  { check: 'dkima',   status: 'Inconclusive', iconColor: '#43484f', iconBgColor: '#6f7784' },
  { check: 'mta_sts', status: 'Policy None',  iconColor: '#eab308', iconBgColor: '#fef9c3' },
  { check: 'tls_rpt', status: 'Missing',      iconColor: '#f1d06d', iconBgColor: '#f0dfab' },
];

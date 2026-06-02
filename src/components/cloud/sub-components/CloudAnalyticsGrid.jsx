import React, { useMemo } from 'react';
import {
  Database, Layers, ShieldAlert, Download, Loader2, RefreshCw,
  Cloud, Globe, HardDrive, KeyRound,
} from 'lucide-react';
import DashboardCard from '../../common/DashboardCard';
import ModuleScoreCard from '../../scoring/ModuleScoreCard';
import CardRow from '../../brand/CardRow';
import InsightBanner from '../../common/InsightBanner';
import StatusRow from '../../common/StatusRow';
import Badge from '../../common/Badge';
import MasonryGrid from '../../common/MasonryGrid';
import Tooltip from '../../common/ToolTip';
import { scrollToTarget } from '../../../utils/helpers';
import {
  normalizeSeverity, SEVERITY_META, SERVICE_TO_CATEGORY, FRAMEWORK_CONFIG, CATEGORY_CONFIG,
} from '../cloudConstants';

import SeverityDistributionWidget from './widgets/SeverityDistributionWidget';
import ServiceRiskHeatmapWidget from './widgets/ServiceRiskHeatmapWidget';
import ComplianceImpactWidget from './widgets/ComplianceImpactWidget';
import ServiceRiskOverviewWidget from './widgets/ServiceRiskOverviewWidget';
import RegionOverviewWidget from './widgets/RegionOverviewWidget';
import MitreAttackWidget from './widgets/MitreAttackWidget';
import AttackSurfaceWidget from './widgets/AttackSurfaceWidget';
import CrownJewelsWidget from './widgets/CrownJewelsWidget';
import CiemWidget from './widgets/CiemWidget';
import DspmWidget from './widgets/DspmWidget';
import ToxicCombinationsWidget from './widgets/ToxicCombinationsWidget';
import CategoryCardWidget from './widgets/CategoryCardWidget';
import HistoricalTrendChart from './widgets/HistoricalTrendChart';

const CATEGORY_ICON_MAP = {
  ShieldAlert, Database, Cloud, Layers,
};

const CloudAnalyticsGrid = ({
  scan, onFindingClick,
  isRescanning = false, rescanProgress = { phase: '', elapsed: 0 },
  onSyncNow, isLoading = false, providerScans = [],
  activeScanId = null,
  historyRecords = [],
}) => {
  const { provider, data, cached, source, timestamp } = scan;

  const allFindings = useMemo(() => {
    const rawData = data;
    const sanitize = (val) => {
      if (typeof val !== 'string') return val;
      return val.replace(/nsc_[a-zA-Z0-9_-]+/g, '[REDACTED]')
        .replace(/cmp_[a-zA-Z0-9_-]+/g, '[REDACTED]');
    };

    const processFinding = (f, defaultTool) => {
      const raw = f;
      return {
        id: f.id || f.finding_id || Math.random().toString(),
        tool: f.tool || defaultTool,
        severity: normalizeSeverity(f.severity),
        title: sanitize(f.finding_title || f.title || f.description),
        description: sanitize(f.finding_description || f.rationale || f.description),
        detail: sanitize(f.status_detail || f.remediation || f.detail),
        service: f.service_name?.toUpperCase() || f.event_code?.split("_")?.[0]?.toUpperCase() || f.service?.toUpperCase() || "—",
        eventCode: f.event_code || f.eventCode,
        resources: (f.resources || f.items || []).map(r => {
          if (typeof r === 'string') return { name: sanitize(r), region: '—', type: f.category || '—', uid: sanitize(r) };
          return { ...r, name: sanitize(r.name), uid: sanitize(r.uid) };
        }),
        compliance: f.compliance || [],
        raw,
      };
    };

    if (Array.isArray(rawData.findings)) {
      return [...rawData.findings]
        .map(f => processFinding(f, "Security Scan"))
        .sort((a, b) =>
          (SEVERITY_META[b.severity].rank - SEVERITY_META[a.severity].rank) ||
          (a.service || '').localeCompare(b.service || '')
        );
    }

    const t1 = (rawData.tool1 || []).map(f => processFinding(f, "prowler"));
    const t2 = (rawData.tool2 || []).map(f => processFinding(f, "scoutsuite"));
    return [...t1, ...t2].sort((a, b) =>
      (SEVERITY_META[b.severity].rank - SEVERITY_META[a.severity].rank) ||
      (a.service || '').localeCompare(b.service || '')
    );
  }, [data]);

  const stats = useMemo(() => {
    if (!data.summary?.by_severity) {
      const counts = { Critical: 0, High: 0, Medium: 0, Low: 0, Informational: 0 };
      allFindings.forEach(f => { counts[f.severity] = (counts[f.severity] || 0) + 1; });
      return counts;
    }
    const s = data.summary.by_severity;
    return {
      Critical: s.critical ?? 0,
      High: s.high ?? 0,
      Medium: s.medium ?? 0,
      Low: s.low ?? 0,
      Informational: s.informational ?? 0,
    };
  }, [data, allFindings]);

  const totalAssets = useMemo(() => {
    if (!data.summary?.total_assets) {
      const uniqueIds = new Set();
      allFindings.forEach(f => {
        if (f.resources) {
          f.resources.forEach(r => uniqueIds.add(r.uid || r.name));
        }
      });
      return uniqueIds.size;
    }
    return data.summary.total_assets;
  }, [data, allFindings]);

  const total = data.summary?.total ?? allFindings.length;
  const critical = stats.Critical;
  const high = stats.High;

  const riskScore = data.summary?.risk_score ?? 0;
  const riskLabel = data.summary?.risk_label ?? (riskScore >= 70 ? "Critical" : riskScore >= 40 ? "Elevated" : riskScore >= 20 ? "Moderate" : "Low");
  const riskLevel = riskScore >= 70 ? 'high' : riskScore >= 40 ? 'medium' : riskScore >= 20 ? 'low' : 'safe';

  const byService = useMemo(() => {
    if (data.summary?.by_service) {
      return Object.entries(data.summary.by_service).sort((a, b) => b[1] - a[1]);
    }
    const m = {};
    allFindings.forEach(f => { m[f.service] = (m[f.service] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [data, allFindings]);

  const categoryData = useMemo(() =>
    CATEGORY_CONFIG.map(cat => {
      const findings = allFindings.filter(f => cat.services.includes(f.service));
      const highCrit = findings.filter(f => ['Critical', 'High'].includes(f.severity)).length;
      const highPct = findings.length > 0 ? Math.round((highCrit / findings.length) * 100) : 0;
      const topSev = findings[0]?.severity ?? 'Informational';
      return { ...cat, icon: CATEGORY_ICON_MAP[cat.iconKey], findings, highCrit, highPct, topSev };
    }),
    [allFindings]);

  const frameworkData = useMemo(() =>
    FRAMEWORK_CONFIG.map(fw => {
      const fwFindings = allFindings.filter(f => fw.services.includes(f.service));
      const passed = fwFindings.filter(f => ['Low', 'Informational'].includes(f.severity)).length;
      const failed = fwFindings.filter(f => ['Critical', 'High', 'Medium'].includes(f.severity)).length;
      const total = fwFindings.length;
      return { ...fw, total, passed, failed };
    }),
    [allFindings]);

  const attackSurface = useMemo(() => {
    const net = allFindings.filter(f => f.service === 'NETWORK');
    const stor = allFindings.filter(f => f.service === 'STORAGE');
    const kv = allFindings.filter(f => f.service === 'KEYVAULT');
    const vm = allFindings.filter(f => ['VM', 'AKS'].includes(f.service));
    const publicNet = net.filter(f => (f.title + f.detail).toLowerCase().includes('public'));
    const publicStor = stor.filter(f => (f.title + (f.detail || '')).toLowerCase().includes('public'));
    return [
      { value: publicNet.length || net.length, label: 'Network exposure points', meta: `${net.length} network findings`, icon: Globe },
      { value: publicStor.length, label: 'Public storage risks', meta: `${stor.length} storage findings`, icon: HardDrive },
      { value: vm.length, label: 'Compute misconfigurations', meta: `${vm.length} VM / AKS findings`, icon: Cloud },
      { value: kv.length, label: 'Exposed secrets / keys', meta: `${kv.length} Key Vault findings`, icon: KeyRound },
    ];
  }, [allFindings]);

  const ciemData = useMemo(() => {
    const rbac = allFindings.filter(f => f.service === 'RBAC');
    const kv = allFindings.filter(f => f.service === 'KEYVAULT');
    const def = allFindings.filter(f => f.service === 'DEFENDER');
    const mon = allFindings.filter(f => f.service === 'MONITOR');
    return [
      { label: 'IAM / RBAC Issues', value: rbac.length, sub: `${rbac.filter(f => ['Critical', 'High'].includes(f.severity)).length} high-severity`, risk: Math.min(100, rbac.length * 10), tone: rbac.length > 5 ? 'critical' : 'warn' },
      { label: 'Key Vault Risks', value: kv.length, sub: `${kv.filter(f => f.severity === 'High').length} require action`, risk: Math.min(100, kv.length * 15), tone: kv.length > 3 ? 'critical' : 'warn' },
      { label: 'Defender Gaps', value: def.length, sub: 'Security plans disabled', risk: Math.min(100, def.length * 5), tone: def.length > 8 ? 'critical' : 'warn' },
      { label: 'Monitor Alert Gaps', value: mon.length, sub: 'Missing activity alerts', risk: Math.min(100, mon.length * 8), tone: mon.length > 5 ? 'critical' : 'warn' },
    ];
  }, [allFindings]);

  const dspmData = useMemo(() => {
    const stor = allFindings.filter(f => ['STORAGE', 'LOGGINGMONITORING'].includes(f.service));
    const pubStor = stor.filter(f => (f.title + (f.detail || '')).toLowerCase().includes('public'));
    const logs = allFindings.filter(f => ['MONITOR', 'LOGGINGMONITORING'].includes(f.service));
    const kv = allFindings.filter(f => f.service === 'KEYVAULT');
    return [
      { value: stor.length, label: 'Storage findings', tone: stor.length > 5 ? 'critical' : 'neutral' },
      { value: pubStor.length, label: 'Public exposure risks', tone: pubStor.length > 0 ? 'critical' : 'neutral' },
      { value: logs.length, label: 'Audit log gaps', tone: logs.length > 3 ? 'warn' : 'neutral' },
      { value: kv.length, label: 'Secret management risks', tone: kv.length > 2 ? 'warn' : 'neutral' },
    ];
  }, [allFindings]);

  const crownJewels = useMemo(() => {
    const rMap = {};
    allFindings.forEach(f => {
      (f.resources || []).forEach(r => {
        const key = r.uid || r.name;
        if (!key || key === '—' || key === 'Monitor') return;
        if (!rMap[key]) rMap[key] = { name: r.name, uid: r.uid, type: r.type, region: r.region, findings: [], maxRank: 0, topSev: 'Informational' };
        rMap[key].findings.push(f);
        const rank = SEVERITY_META[f.severity]?.rank || 0;
        if (rank > rMap[key].maxRank) { rMap[key].maxRank = rank; rMap[key].topSev = f.severity; }
      });
    });
    return Object.values(rMap)
      .sort((a, b) => b.maxRank - a.maxRank || b.findings.length - a.findings.length)
      .slice(0, 6);
  }, [allFindings]);

  const toxicCombos = useMemo(() => {
    const combos = [];
    const netH = allFindings.filter(f => f.service === 'NETWORK' && f.severity === 'High').length;
    const storH = allFindings.filter(f => f.service === 'STORAGE' && ['Critical', 'High'].includes(f.severity)).length;
    const kvH = allFindings.filter(f => f.service === 'KEYVAULT' && f.severity === 'High').length;
    const defH = allFindings.filter(f => f.service === 'DEFENDER' && f.severity === 'High').length;
    const monH = allFindings.filter(f => f.service === 'MONITOR' && f.severity === 'High').length;
    if (netH > 0 && storH > 0)
      combos.push({ id: 1, severity: 'critical', chain: ['Network exposure', 'Public storage', 'No flow logs', 'Audit gap'], description: `${netH} network + ${storH} storage high findings combine into an undetected exfiltration path.`, effort: 'Low', eta: '~30 min to restrict' });
    if (kvH > 0 && defH > 0)
      combos.push({ id: 2, severity: 'critical', chain: ['Key Vault unprotected', `${kvH} secrets exposed`, 'Defender disabled', 'No alerting'], description: `Unprotected Key Vault + ${defH} disabled Defender plans = undetected secret theft risk.`, effort: 'Low', eta: 'Enable Defender plans' });
    if (monH > 0)
      combos.push({ id: 3, severity: 'high', chain: ['Missing activity alerts', `${monH} monitor gaps`, 'No NSG audit', 'Policy blind spots'], description: `${monH} missing Monitor alert rules — critical infra changes go completely undetected.`, effort: 'Medium', eta: 'Create alert rules' });
    return combos;
  }, [allFindings]);

  const serviceRiskData = useMemo(() => {
    const m = {};
    allFindings.forEach(f => {
      if (!m[f.service]) m[f.service] = { service: f.service, Critical: 0, High: 0, Medium: 0, Low: 0 };
      m[f.service][f.severity] = (m[f.service][f.severity] || 0) + 1;
    });
    return Object.values(m)
      .sort((a, b) => (b.Critical * 4 + b.High * 3 + b.Medium * 2 + b.Low) - (a.Critical * 4 + a.High * 3 + a.Medium * 2 + a.Low))
      .slice(0, 10);
  }, [allFindings]);

  const regionData = useMemo(() => {
    const m = {};
    allFindings.forEach(f => {
      (f.resources || []).forEach(r => {
        const region = r.region || 'global';
        if (!m[region]) m[region] = { name: region, findings: 0, resources: new Set(), maxRank: 0, topSev: 'Informational' };
        m[region].findings++;
        m[region].resources.add(r.uid || r.name);
        const rank = SEVERITY_META[f.severity]?.rank || 0;
        if (rank > m[region].maxRank) { m[region].maxRank = rank; m[region].topSev = f.severity; }
      });
    });
    return Object.values(m).map(r => ({ ...r, resources: r.resources.size })).sort((a, b) => b.findings - a.findings);
  }, [allFindings]);

  const mitreTactics = useMemo(() => {
    const n = s => allFindings.filter(f => (Array.isArray(s) ? s : [s]).includes(f.service)).length;
    const lvl = (c, hi, lo) => c >= hi ? 'high' : c >= lo ? 'low' : 'none';
    return [
      { name: 'Initial Access', count: n(['NETWORK', 'RBAC']), level: lvl(n(['NETWORK', 'RBAC']), 10, 2) },
      { name: 'Persistence', count: n('RBAC'), level: lvl(n('RBAC'), 5, 1) },
      { name: 'Priv. Escalation', count: n(['RBAC', 'KEYVAULT']), level: lvl(n(['RBAC', 'KEYVAULT']), 5, 1) },
      { name: 'Defense Evasion', count: n(['DEFENDER', 'MONITOR']), level: lvl(n(['DEFENDER', 'MONITOR']), 15, 5) },
      { name: 'Cred. Access', count: n('KEYVAULT'), level: lvl(n('KEYVAULT'), 5, 1) },
      { name: 'Discovery', count: n(['SECURITYCENTER', 'DEFENDER']), level: 'none' },
      { name: 'Lateral Movement', count: n(['AKS', 'NETWORK']), level: lvl(n(['AKS', 'NETWORK']), 5, 1) },
      { name: 'Collection', count: n('STORAGE'), level: lvl(n('STORAGE'), 5, 1) },
      { name: 'Exfiltration', count: n(['NETWORK', 'STORAGE']), level: lvl(n(['NETWORK', 'STORAGE']), 10, 3) },
      { name: 'Impact', count: n(['AKS', 'VM']), level: lvl(n(['AKS', 'VM']), 3, 1) },
    ];
  }, [allFindings]);

  const severityDist = [
    ...(stats.Critical > 0 ? [{ name: 'Critical', value: stats.Critical, color: '#b91c1c', text: '#b91c1c', fillOpacity: 0.65 }] : []),
    { name: 'High', value: stats.High, color: '#c13737', text: '#c13737', fillOpacity: 0.65 },
    { name: 'Medium', value: stats.Medium, color: '#ca8a04', text: '#ca8a04', fillOpacity: 0.65 },
    { name: 'Low', value: stats.Low, color: '#84cc16', text: '#84cc16', fillOpacity: 0.65 },
  ].filter(s => s.value > 0);

  const toolBreakdown = useMemo(() => {
    const prowler = allFindings.filter(f => f.tool === 'prowler' || f.tool === 'Security Scan').length;
    const scoutsuite = allFindings.filter(f => f.tool === 'scoutsuite' || f.tool === 'Compliance').length;
    return { prowler, scoutsuite, other: allFindings.length - prowler - scoutsuite };
  }, [allFindings]);

  const isAnyLoading = isLoading || isRescanning;

  return (
    <>
      <Tooltip targetId="cs-risk-score-card">
        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Cloud Risk Breakdown</p>
        <div className="space-y-1.5 text-gray-600">
          <div className="flex justify-between text-xs"><span>Critical</span><span className="font-semibold">{stats.Critical}</span></div>
          <div className="flex justify-between text-xs"><span>High</span><span className="font-semibold">{stats.High}</span></div>
          <div className="flex justify-between text-xs"><span>Medium</span><span className="font-semibold">{stats.Medium}</span></div>
          <div className="flex justify-between text-xs"><span>Low</span><span className="font-semibold">{stats.Low}</span></div>
          <div className="flex justify-between text-xs"><span>Informational</span><span className="font-semibold">{stats.Informational}</span></div>
        </div>
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="flex justify-between text-xs font-bold text-gray-900"><span>Risk Score</span><span>{riskScore} ({riskLabel})</span></div>
        </div>
      </Tooltip>
      <Tooltip targetId="cs-scan-coverage-card">
        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Scan Coverage</p>
        <div className="space-y-1.5 text-gray-600">
          <div className="flex justify-between text-xs"><span>Unique Resources</span><span className="font-semibold">{totalAssets}</span></div>
          <div className="flex justify-between text-xs"><span>Total Findings</span><span className="font-semibold">{total}</span></div>
          <div className="flex justify-between text-xs"><span>Security Findings</span><span className="font-semibold">{toolBreakdown.prowler}</span></div>
          <div className="flex justify-between text-xs"><span>Compliance Findings</span><span className="font-semibold">{toolBreakdown.scoutsuite}</span></div>
          {toolBreakdown.other > 0 && <div className="flex justify-between text-xs"><span>Other Findings</span><span className="font-semibold">{toolBreakdown.other}</span></div>}
        </div>
      </Tooltip>
      <Tooltip targetId="cs-compliance-card">
        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-3">Framework Compliance</p>
        <div className="space-y-3">
          {frameworkData.map(fw => (
            <div key={fw.name}>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-semibold text-gray-700">{fw.name}</span>
                <span className={`text-xs font-bold ${fw.score >= 70 ? 'text-success' : fw.score >= 40 ? 'text-medium' : 'text-critical'}`}>{fw.score}</span>
              </div>
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${fw.score >= 70 ? 'bg-success' : fw.score >= 40 ? 'bg-medium' : 'bg-critical'}`} style={{ width: `${fw.score}%` }} />
              </div>
              <div className="flex justify-between mt-0.5">
                <span className="text-[10px] text-gray-500">{fw.passed} passed · {fw.failed} failed</span>
                <span className="text-[10px] text-gray-500">{fw.total} controls</span>
              </div>
            </div>
          ))}
        </div>
      </Tooltip>
      <Tooltip targetId="cs-crithi-card">
        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Critical Violations</p>
        <div className="space-y-1.5 text-gray-600">
          <div className="flex justify-between text-xs"><span>Critical</span><span className="font-semibold text-critical">{stats.Critical}</span></div>
          <div className="flex justify-between text-xs"><span>High</span><span className="font-semibold text-critical">{stats.High}</span></div>
          <div className="flex justify-between text-xs"><span>Medium</span><span className="font-semibold text-medium">{stats.Medium}</span></div>
        </div>
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="flex justify-between text-xs font-bold text-gray-900"><span>Total High-Priority</span><span>{stats.Critical + stats.High + stats.Medium}</span></div>
        </div>
      </Tooltip>

      <div className="bp-page">
        <div className="bp-content">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[32px] text-guardian-navy leading-tight m-0 font-bold">Cloud Security</h1>
                {cached && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-normal text-info bg-info-secondary px-1.5 py-0.5 rounded">
                    Cached
                  </span>
                )}
                {source === true && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-normal text-success bg-success-secondary px-1.5 py-0.5 rounded">
                    Live
                  </span>
                )}
                {source === false && !cached && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-normal text-medium bg-medium-secondary px-1.5 py-0.5 rounded">
                    Mock
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1 text-sm">
                <span className="text-gray-500">Scanning:</span>
                <code className="font-mono text-gray-700 font-semibold">
                  {provider === "aws" ? "AWS Account · " : "Azure Tenant · "}
                  {provider === "aws"
                    ? (allFindings[0]?.resources?.[0]?.uid?.match(/(\d{12})/)?.[1] || "—")
                    : (allFindings[0]?.resources?.[0]?.uid?.match(/subscriptions\/([a-f0-9-]+)/)?.[1]
                      ? allFindings[0]?.resources?.[0]?.uid.match(/subscriptions\/([a-f0-9-]+)/)[1].slice(0, 8) + "…"
                      : "—")
                  }
                </code>
                {timestamp && (
                  <span className="text-[11px] text-gray-400">· {timestamp}</span>
                )}
                {data.duration_seconds > 0 && (
                  <span className="text-[11px] text-gray-400">· {data.duration_seconds}s</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 rounded text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"><Download size={13} /> Export</button>
              <button
                className="flex items-center gap-2 px-3 py-1.5 bg-primary text-white rounded text-xs font-semibold hover:bg-[#40407B] transition disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={onSyncNow}
                disabled={isRescanning}
              >
                {isRescanning ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                {isRescanning ? 'Scanning…' : 'New Scan'}
              </button>
            </div>
          </div>

          {isRescanning && (
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <Loader2 size={14} className="text-primary animate-spin" />
                <span className="text-xs text-gray-600">Scanning {provider?.toUpperCase() ?? 'cloud'}… {rescanProgress.phase}</span>
                <span className="text-xs text-gray-400 font-mono">{rescanProgress.elapsed}s</span>
              </div>
              <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-primary to-[#40407B] transition-all animate-pulse" style={{ width: `${Math.min(95, rescanProgress.elapsed * 0.5)}%` }} />
              </div>
            </div>
          )}

          <InsightBanner severity={riskLevel} message={
            critical > 0
              ? `Action Required. ${critical} critical finding${critical === 1 ? '' : 's'} detected — immediate remediation required.`
              : high > 0
                ? `Elevated Risk. ${high} high severity finding${high === 1 ? '' : 's'} require prompt attention across ${byService.length} cloud service${byService.length === 1 ? '' : 's'}.`
                : 'Scan complete. No critical or high severity findings detected.'
          } />

          <div className="bp-summary-grid">
            <ModuleScoreCard
              id="cs-risk-score-card"
              title="Cloud Risk Score"
              subtitle="Overall security posture"
              infoText="A severity-weighted score derived from all identified security findings. Lower is better — 0 means no findings."
              isLoading={isAnyLoading}
              score={riskScore}
              tier={riskLabel}
              hasScore={Number.isFinite(riskScore)}
              historyRecords={historyRecords}
              style={{ cursor: 'help' }}
            />

            <DashboardCard
              id="cs-scan-coverage-card"
              cardIcon={<Database size={18} />}
              cardIconClass="text-primary bg-primary-secondary"
              title="Scan Coverage"
              subtitle="Resources and findings scanned"
              infoText="Total unique cloud resources evaluated and findings produced across all security scanning engines."
              style={{ cursor: 'help' }}
              isLoading={isAnyLoading}
            >
              <div className="mt-1 space-y-1.5">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-gray-800">{totalAssets}</span>
                  <span className="text-xs text-gray-500">unique resources</span>
                </div>
                <div className="border-t border-gray-100 pt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Total findings</span>
                    <span className="font-semibold text-gray-800">{total}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Security findings</span>
                    <span className="font-semibold text-primary">{toolBreakdown.prowler}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Compliance findings</span>
                    <span className="font-semibold text-primary">{toolBreakdown.scoutsuite}</span>
                  </div>
                </div>
              </div>
            </DashboardCard>

            <DashboardCard
              id="cs-compliance-card"
              cardIcon={<Layers size={18} />}
              cardIconClass="text-primary bg-primary-secondary"
              title="Service Compliance Overview"
              subtitle="Passed / Failed checks per service"
              label={frameworkData.some(fw => fw.failed > 0) ? 'Needs Attention' : 'Safe'}
              infoText="Click any service row to jump to its detailed card below. Services with High or Critical findings are flagged."
              style={{ cursor: 'help' }}
              isLoading={isAnyLoading}
            >
              <div className="mt-1 space-y-0.5">
                {byService.slice(0, 5).map(([name, count]) => {
                  const svcFindings = allFindings.filter(f => f.service === name);
                  const hiCrit = svcFindings.filter(f => ['Critical', 'High'].includes(f.severity)).length;
                  const ok = hiCrit === 0;
                  const warn = !ok && hiCrit < count / 2;
                  return (
                    <StatusRow
                      key={name}
                      label={`${name} (${count})`}
                      ok={ok}
                      warn={warn}
                      onClick={() => SERVICE_TO_CATEGORY[name] && scrollToTarget(SERVICE_TO_CATEGORY[name])}
                      statusTextOverride={ok ? 'Clean' : warn ? 'Needs Attention' : 'Action Required'}
                    />
                  );
                })}
              </div>
            </DashboardCard>

            <DashboardCard
              id="cs-crithi-card"
              cardIcon={<ShieldAlert size={18} />}
              cardIconClass="text-critical bg-critical-secondary"
              title="Critical Violations"
              subtitle="Failed · High · Needs Attention"
              label={riskLabel}
              infoText="High-priority security findings that pose an immediate risk. Click 'Fix Now' items in the Priority Actions section to begin remediation."
              style={{ cursor: 'help' }}
              isLoading={isAnyLoading}
            >
              <div className="bp-threat-rows mt-1">
                <CardRow
                  count={critical}
                  label="Critical findings"
                  summary={{ total: critical, critical: critical, medium: 0, low: 0 }}
                  typeLabel="critical findings"
                />
                <CardRow
                  count={high}
                  label="High findings"
                  summary={{ total: high, critical: 0, medium: high, low: 0 }}
                  typeLabel="high findings"
                />
                <CardRow
                  count={stats.Medium}
                  label="Medium findings"
                  summary={{ total: stats.Medium, critical: 0, medium: stats.Medium, low: 0 }}
                  typeLabel="medium findings"
                />
              </div>
            </DashboardCard>
          </div>

          <MasonryGrid>
            <HistoricalTrendChart scans={providerScans} isLoading={isAnyLoading} activeScanId={activeScanId} />
            {severityDist.length > 0 && <SeverityDistributionWidget data={severityDist} isLoading={isAnyLoading} />}
            <ServiceRiskHeatmapWidget data={serviceRiskData} isLoading={isAnyLoading} />

            <div className="flex flex-col gap-4">
              <ComplianceImpactWidget data={frameworkData} isLoading={isAnyLoading} />
              <ServiceRiskOverviewWidget data={byService.map(([name, count]) => ({ name, count }))} isLoading={isAnyLoading} />
            </div>

            <RegionOverviewWidget data={regionData} isLoading={isAnyLoading} />

            <MitreAttackWidget data={mitreTactics} isLoading={isAnyLoading} />
            <AttackSurfaceWidget data={attackSurface} isLoading={isAnyLoading} />

            <CrownJewelsWidget data={crownJewels} onFindingClick={onFindingClick} isLoading={isAnyLoading} />

            <CiemWidget data={ciemData} isLoading={isAnyLoading} />
            <DspmWidget data={dspmData} isLoading={isAnyLoading} />
            <ToxicCombinationsWidget data={toxicCombos} onFindingClick={onFindingClick} isLoading={isAnyLoading} />

            {(() => {
              const iam = categoryData[0];
              const storage = categoryData[1];
              const compute = categoryData[2];
              const network = categoryData[3];

              return (
                <>
                  {(iam || network) && (
                    <div className="flex flex-col gap-4">
                      {iam && <CategoryCardWidget cat={iam} onFindingClick={onFindingClick} isLoading={isAnyLoading} />}
                      {network && <CategoryCardWidget cat={network} onFindingClick={onFindingClick} isLoading={isAnyLoading} />}
                    </div>
                  )}
                  {(storage || compute) && (
                    <div className="flex flex-col gap-4">
                      {storage && <CategoryCardWidget cat={storage} onFindingClick={onFindingClick} isLoading={isAnyLoading} />}
                      {compute && <CategoryCardWidget cat={compute} onFindingClick={onFindingClick} isLoading={isAnyLoading} />}
                    </div>
                  )}
                </>
              );
            })()}
          </MasonryGrid>
        </div>
      </div>
    </>
  );
};

export default CloudAnalyticsGrid;

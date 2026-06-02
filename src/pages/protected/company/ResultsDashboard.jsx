import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Cell,
  LineChart, Line,
} from 'recharts';
import {
  Shield, Mail, Code, Globe, Clipboard, Cloud, AlertTriangle, CheckCircle,
  ChevronRight, TrendingUp, TrendingDown, Download, GitCompare, FileText,
  ExternalLink, Filter, Search, RefreshCw, Building2, Zap,
  Layers, CalendarDays, ArrowUpRight, Activity,
} from 'lucide-react';

import MainContent from '../../../components/app/MainContent';
import DashboardCard from '../../../components/common/DashboardCard';
import Badge from '../../../components/common/Badge';
import ScoreBar from '../../../components/brand/ScoreBar';
import SharedScoreCard from '../../../components/scoring/ModuleScoreCard';
import CardRow from '../../../components/brand/CardRow';
import InsightBanner from '../../../components/common/InsightBanner';
import StatusRow from '../../../components/common/StatusRow';
import Table from '../../../components/common/Table';

import {
  fetchDomainDetails, fetchDomainTypo, fetchWhoisLookup, fetchDomainGeneration, fetchDarkWeb,
  fetchDomainAbuse,
} from '../../../features/brandSlice';
import {
  domainMailProvider, domainSpfCheck, domainDkimCheck, domainDmarcCheck, domainMTS, domainSslScan, domainMxRecords,
} from '../../../features/domainSlice';
import { startNetworkScan, pollNetworkJob } from '../../../features/networkSlice';
import {
  fetchSubdomainLiveness, fetchSecurityHeaders, fetchTechDiscovery, fetchCveDetection,
} from '../../../features/webScanSlice';
import { fetchComplianceData } from '../../../features/complianceSlice';
// import { fetchAggregateScore } from '../../../features/aggregateSlice';  // DISABLED — backend 404
import { fetchCompanyRiskLatest, fetchModuleScoring, SCORING_MODULES, selectBackendModuleScore, selectModuleHistory, selectModuleFindings, selectScoringByDomain, selectModuleScoringLoading, selectCompanyRisk, selectCompanyRiskLoading } from '../../../features/scoringSlice';
import { fetchBenchmark, selectBenchmark, selectBenchmarkLoading, selectBenchmarkError } from '../../../features/benchmarkSlice';
import IndustryBenchmarkCard from '../../../components/scoring/IndustryBenchmarkCard';
import {
  getScoreValue, getOverallScoreValue, getScoreTier, getTrendSource,
  getTierBadgeAndLabel, getTierColor,
} from '../../../utils/scoring';
import useResolvedDomain from '../../../hooks/useResolvedDomain';
import ScoringMatrixCard from '../../../components/common/ScoringMatrixCard';
import TrendIndicator from '../../../components/common/TrendIndicator';
import ToolTip from '../../../components/common/ToolTip';
import MasonryGrid from '../../../components/common/MasonryGrid';
import { RISK, CHART } from '../../../configs/theme.tokens';

/* ── Compliance helpers removed — backend scoring now drives all scores ───── */

/* ── Canonical severity colors — sourced from central theme tokens ────────
 * Reading from theme.tokens.js (instead of literal hexes) means a palette
 * tweak in that file reaches both Tailwind classes AND every inline-style
 * /Recharts fill on this page at the same time.
 */
const SEV_COLOR = {
  critical: RISK.critical.DEFAULT,
  high:     RISK.high.DEFAULT,
  medium:   RISK.medium.DEFAULT,
  low:      RISK.low.DEFAULT,
  safe:     RISK.healthy.DEFAULT,
};

/* ── MODULE CONFIG ────────────────────────────────────────────────────────── */
// `color` reads from the categorical chart palette so module identity stays
// in sync with the Recharts series on every other page. `soft` is the
// matching pale background used for icon chips.
const MODULES = [
  { key: 'brand',      label: 'Brand Protection',     icon: Shield,    route: 'brand-protection',      color: CHART.secondary, soft: '#F3E8FF' },
  { key: 'domain',     label: 'Domain Security',      icon: Mail,      route: 'domain-security',       color: CHART.tertiary,  soft: '#DBEAFE' },
  { key: 'app',        label: 'Application Security', icon: Code,      route: 'application-security',  color: CHART.accent,    soft: '#CFFAFE' },
  { key: 'network',    label: 'Network Security',     icon: Globe,     route: 'network-security',      color: CHART.success,   soft: '#D1FAE5' },
  { key: 'compliance', label: 'Compliance',           icon: Clipboard, route: null,                    color: CHART.warning,   soft: '#FEF3C7', external: '/compliance' },
  { key: 'cloud',      label: 'Cloud Security',       icon: Cloud,     route: 'cloud-security',        color: CHART.indigo,    soft: '#E0E7FF' },
];

/* ── Domain Logo — shows logo if available, fallback to letter avatar ────────── */
function DomainLogo({ logoUrl, domain, size = 40 }) {
  const [failed, setFailed] = useState(false);
  const letter = (domain || '?').charAt(0).toUpperCase();
  if (logoUrl && !failed) {
    return (
      <img
        src={logoUrl}
        alt={`${domain} logo`}
        width={size} height={size}
        className="rounded-xl object-cover border border-white/30 flex-shrink-0"
        style={{ width: size, height: size }}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <div
      className="rounded-xl bg-primary text-white flex items-center justify-center font-bold flex-shrink-0"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {letter}
    </div>
  );
}

/* ── RecentDomains card ─────────────────────────────────────────────────────── */
function RecentDomainsCard({ brandState, domainState, companyState, navigate, companyId }) {
  const domain = brandState.summary?.domain || companyState?.domain || '—';
  const daysLeft = brandState.summary?.daysLeft;
  const spfStatus = domainState.spf?.result?.status;
  const dmarcPolicy = domainState.dmarc?.result?.policy;
  const sslStatus = domainState.ssl?.result?.status;
  const logoUrl = companyState?.logo;

  const healthChecks = [
    { label: 'SPF', ok: ['pass', 'healthy', 'detected'].includes(spfStatus?.toLowerCase()) },
    { label: 'DMARC', ok: ['quarantine', 'reject'].includes(dmarcPolicy?.toLowerCase()) },
    { label: 'SSL', ok: sslStatus === 'healthy' },
  ];

  const allOk = healthChecks.every(h => h.ok);
  const expiryWarning = daysLeft != null && daysLeft < 90;

  return (
    <DashboardCard
      title="Monitored Domain"
      subtitle="Active scanning target"
      infoText="The domain currently being monitored across all security modules."
    >
      <div className="flex items-center gap-3 mt-2 mb-3 p-3 bg-primary/5 rounded-xl border border-primary/10">
        <DomainLogo logoUrl={logoUrl} domain={domain} size={40} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-900 truncate">{domain}</p>
          <p className="text-xs text-gray-500">
            {daysLeft != null
              ? (daysLeft > 365 ? `Expires in ${Math.round(daysLeft / 30)} months` : `Expires in ${daysLeft} days`)
              : 'Expiry unknown'}
          </p>
        </div>
        <Badge
          label={allOk ? 'Healthy' : 'Issues'}
          className={allOk ? 'safe' : 'medium'}
        />
      </div>

      <div className="space-y-0.5">
        {healthChecks.map(h => (
          <StatusRow key={h.label} label={h.label} ok={h.ok} warn={!h.ok} />
        ))}
      </div>

      {expiryWarning && (
        <div className="mt-3 px-3 py-2 bg-medium-secondary rounded-lg border border-medium/20 text-xs text-medium font-medium flex items-center gap-2">
          <AlertTriangle size={13} />
          Domain expires in {daysLeft} days — renew soon
        </div>
      )}

      <button
        onClick={() => navigate(`/company/domain-security`)}
        className="w-full mt-3 flex items-center justify-center gap-2 px-3 py-2 bg-primary text-white rounded-lg text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer border-none"
      >
        View Domain Details <ChevronRight size={12} />
      </button>
    </DashboardCard>
  );
}

/* ── PortfolioSummary card (all 6 modules) ──────────────────────────────────── */
function PortfolioSummaryCard({ scores, moduleScoreMap, navigate, companyId, isLoading }) {
  return (
    <DashboardCard
      title="Portfolio Summary"
      subtitle="All modules at a glance"
      infoText="Risk posture across all 6 security modules."
      isLoading={isLoading}
    >
      <div className="space-y-2 mt-2">
        {MODULES.map(mod => {
          const score = scores[mod.key] ?? 0;
          const ms = moduleScoreMap?.[mod.key];
          // Use backend tier directly; no frontend threshold calculations
          const tierInfo = getTierBadgeAndLabel(ms?.tier || ms?.risk_level || ms?.status_label);
          const badgeClass = tierInfo?.badge || 'info';
          const severity = tierInfo?.label || 'Unavailable';
          const barWidth = Math.min(score, 100);
          const ModIcon = mod.icon;
          return (
            <div
              key={mod.key}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors group"
              onClick={() => {
                if (mod.external) navigate(mod.external);
                else navigate(`/company/${mod.route}`);
              }}
            >
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 bg-primary-secondary text-primary">
                <ModIcon size={14} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs font-medium text-gray-700 truncate">{mod.label}</span>
                  <Badge label={severity} className={badgeClass} />
                </div>
                <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${badgeClass === 'safe' ? 'bg-success' : badgeClass === 'low' ? 'bg-success' : badgeClass === 'medium' ? 'bg-medium' : badgeClass === 'high' ? 'bg-high' : 'bg-critical'}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
              <ChevronRight size={12} className="text-gray-300 group-hover:text-gray-500 transition-colors flex-shrink-0" />
            </div>
          );
        })}
      </div>
    </DashboardCard>
  );
}


/* ── TopIssues card ─────────────────────────────────────────────────────────── */
function TopIssuesCard({ allIssues, navigate }) {
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all' ? allIssues : allIssues.filter(i => i.severity === filter);
  const counts = {
    all: allIssues.length,
    critical: allIssues.filter(i => i.severity === 'critical').length,
    high: allIssues.filter(i => i.severity === 'high').length,
    medium: allIssues.filter(i => i.severity === 'medium').length,
  };

  return (
    <DashboardCard
      title="Top Issues"
      subtitle="Filtered by severity across all modules"
      textLabel={`${counts.all} total`}
      infoText="All critical issues detected across every security module, prioritized by severity."
    >
      {/* Filter pills */}
      <div className="flex gap-1.5 mt-2 mb-3 flex-wrap">
        {[
          { id: 'all', label: 'All', count: counts.all },
          { id: 'critical', label: 'Critical', count: counts.critical },
          { id: 'high', label: 'High', count: counts.high },
          { id: 'medium', label: 'Medium', count: counts.medium },
        ].map(f => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border-none cursor-pointer transition-all ${
              filter === f.id
                ? f.id === 'critical' ? 'bg-critical text-white'
                  : f.id === 'high' ? 'bg-high text-white'
                  : f.id === 'medium' ? 'bg-medium text-white'
                  : 'bg-primary text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {f.label} {f.count > 0 && <span className="ml-1 opacity-80">({f.count})</span>}
          </button>
        ))}
      </div>

      <div className="space-y-2 max-h-[320px] overflow-y-auto scroll-hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-6 text-xs text-gray-400 italic">
            No {filter === 'all' ? '' : filter} issues detected
          </div>
        ) : filtered.map((issue, i) => {
          const IssueIcon = issue.icon;
          return (
            <div
              key={i}
              onClick={() => navigate(issue.nav)}
              className="flex items-start gap-2.5 p-2.5 rounded-lg border border-transparent hover:bg-gray-50 hover:border-gray-100 cursor-pointer transition-all group"
            >
              <div
                className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ background: `${issue.color}15`, color: issue.color }}
              >
                <IssueIcon size={12} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-gray-800 leading-snug">{issue.title}</p>
                  <Badge label={issue.severity} className={issue.severity} />
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">{issue.desc}</p>
                <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">{issue.module}</span>
              </div>
              <ChevronRight size={11} className="text-gray-300 group-hover:text-gray-500 mt-1 flex-shrink-0 transition-colors" />
            </div>
          );
        })}
      </div>
    </DashboardCard>
  );
}

/* ── CompanyWideBadge — small label that flags a widget as company-scoped ─── */
function CompanyWideBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest bg-info-secondary text-info border border-info/20">
      <Layers size={8} />
      Company-wide
    </span>
  );
}

/* ── AggregateScoreWidget — company-wide aggregate, same across all domains ─
 *
 * Mirrors the visual structure of OverallRiskGradeKPI (Domain Risk Score)
 * so the two top-row cards feel symmetrical: tier label + numeric risk on
 * the left, large echo number on the right, a single progress bar below.
 * Per-module mini-bars and helper labels were removed so executives see a
 * single, calm headline instead of a duplicated module breakdown.
 */
function AggregateScoreWidget({ aggregateState, backendOverallRisk, backendTrend, backendTrendDelta, isLoading }) {
  const serverData = aggregateState?.data;
  const isFromAPI  = !!serverData;
  const hasData    = isFromAPI || backendOverallRisk != null;
  const stillLoading = !hasData;

  const avgRisk = serverData?.overallScore ?? backendOverallRisk ?? null;
  const trend   = serverData?.trend ?? backendTrend ?? null;
  const delta   = serverData?.trendDelta ?? backendTrendDelta ?? null;
  const tier    = serverData?.overallTier ?? serverData?.tier ?? null;
  const tierInfo = getTierBadgeAndLabel(tier);
  const tierColor = getTierColor(tier);

  return (
    <DashboardCard
      title="Company Risk Score"
      subtitle="Aggregate across all domains"
      infoText="Company-wide aggregate risk score across all modules and all domains."
      isLoading={stillLoading}
    >
      {hasData && avgRisk != null && (
        <>
          <div className="flex items-end justify-between mt-1">
            <div>
              <div className="flex items-baseline gap-1.5">
                {tierInfo && (
                  <span style={{ fontSize: 32, fontWeight: 700, color: tierColor, lineHeight: 1 }}>{tierInfo.label}</span>
                )}
                <span className="text-xl font-bold text-gray-800">{Math.round(avgRisk)}</span>
                <span className="text-xs text-gray-400">/100</span>
              </div>
              {trend && (
                <div className="flex items-center gap-1.5 mt-1">
                  {trend === 'improving'  ? <TrendingDown size={11} color={SEV_COLOR.safe} /> :
                   trend === 'declining'  ? <TrendingUp size={11} color={SEV_COLOR.critical} /> :
                   <Activity size={11} color={SEV_COLOR.medium} />}
                  <span className="text-xs font-medium" style={{ color: trend === 'improving' ? SEV_COLOR.safe : trend === 'declining' ? SEV_COLOR.critical : SEV_COLOR.medium }}>
                    {trend === 'improving' ? 'Improving' : trend === 'declining' ? 'Declining' : 'Stable'}
                    {delta != null && <> ({delta > 0 ? '+' : ''}{delta} pts)</>}
                  </span>
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold" style={{ color: tierColor }}>{Math.round(avgRisk)}</div>
              <div className="text-xs text-gray-400">Risk score</div>
            </div>
          </div>
          <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(avgRisk, 100)}%`, background: tierColor }} />
          </div>
        </>
      )}

      {(aggregateState?.loading || isLoading) && hasData && (
        <span className="text-[10px] text-gray-400 italic block mt-2">Refreshing…</span>
      )}
    </DashboardCard>
  );
}

/* ── RecentlyAddedDomainsWidget — company-wide, same across all domains ───── */
function RecentlyAddedDomainsWidget({ companyState, currentDomainId, navigate, onSelectDomain }) {
  const domains = companyState?.domains || [];

  // Sort by created_at descending (most recent first), fallback to array order
  const sorted = [...domains].sort((a, b) => {
    const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
    return tb - ta;
  });

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Unknown';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <DashboardCard
      title="Recently Added Domains"
      subtitle="All domains in your portfolio"
      infoText="All domains registered under your company account. This list is the same across all domain views — it reflects company-level data."
    >
      <div className="flex items-center justify-between mb-2 mt-1">
        <CompanyWideBadge />
        <span className="text-[10px] text-gray-400">{domains.length} total</span>
      </div>

      {domains.length === 0 ? (
        <div className="text-center py-6 text-xs text-gray-400 italic">No domains found</div>
      ) : (
        <div className="space-y-2 max-h-[220px] overflow-y-auto">
          {sorted.map((d) => {
            const domainLabel = d.domain || d.name || d.id;
            const isActive    = d.id === currentDomainId;
            const addedDate   = formatDate(d.created_at);
            const isScanned   = d.scanned_at != null;

            return (
              <div
                key={d.id}
                className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all cursor-pointer group
                  ${isActive ? 'border-primary/30 bg-primary/5' : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50'}`}
                onClick={() => onSelectDomain ? onSelectDomain(d.id) : null}
              >
                {/* Letter avatar */}
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs flex-shrink-0"
                  style={{ background: isActive ? '#6060A6' : '#f3f4f6', color: isActive ? '#fff' : '#6b7280' }}
                >
                  {domainLabel.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-semibold text-gray-800 truncate">{domainLabel}</p>
                    {isActive && <span className="text-[9px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full flex-shrink-0">Active</span>}
                  </div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <CalendarDays size={9} className="text-gray-400 flex-shrink-0" />
                    <span className="text-[10px] text-gray-400">Added {addedDate}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <div className={`w-1.5 h-1.5 rounded-full ${isScanned ? 'bg-green-500' : 'bg-amber-400'}`} />
                  <ArrowUpRight size={11} className="text-gray-300 group-hover:text-primary transition-colors" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {domains.length > 0 && (
        <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3 text-[10px] text-gray-400">
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" /> Scanned</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" /> Pending</span>
          </div>
          <button
            onClick={() => navigate('/add-company')}
            className="text-[10px] font-semibold text-primary hover:underline cursor-pointer border-none bg-transparent"
          >
            + Add domain
          </button>
        </div>
      )}
    </DashboardCard>
  );
}

/* ── Overall Risk Grade KPI ───────────────────────────────────────────────────
 *
 * Visual twin of AggregateScoreWidget — same DashboardCard chrome, tier
 * label + numeric risk on the left, large echo number on the right, single
 * progress bar below. Carries the canonical "How is this scored?" tooltip
 * because the Domain Risk Score is the natural drill-in surface for the
 * per-module breakdown; duplicate variants of this tooltip elsewhere on
 * the dashboard were removed so this remains the single source of truth.
 */
function OverallRiskGradeKPI({ scores, overallRisk, scoringDomain, isLoading }) {
  const avgRisk = overallRisk ?? 0;
  const tier    = scoringDomain?.overall?.tier || scoringDomain?.tier || null;
  const tierInfo = getTierBadgeAndLabel(tier);
  const tierColor = getTierColor(tier);

  const moduleScores = scoringDomain?.module_scores || {};
  const moduleLabels = {
    brand_protection: 'Brand Protection',
    domain_security: 'Domain Security',
    application_security: 'Application Security',
    network_security: 'Network Security',
    compliance: 'Compliance',
    cloud_security: 'Cloud Security',
  };

  const moduleBreakdown = [
    { label: 'Brand Protection',     key: 'brand_protection',     risk: scores?.brand      ?? 0 },
    { label: 'Domain Security',      key: 'domain_security',      risk: scores?.domain     ?? 0 },
    { label: 'Application Security', key: 'application_security', risk: scores?.app        ?? 0 },
    { label: 'Network Security',     key: 'network_security',     risk: scores?.network    ?? 0 },
    { label: 'Compliance',           key: 'compliance',           risk: scores?.compliance ?? 0 },
    { label: 'Cloud Security',       key: 'cloud_security',       risk: scores?.cloud      ?? 0 },
  ];

  return (
    <DashboardCard title="Domain Risk Score" subtitle="Aggregate across all modules" isLoading={isLoading}>
      <div className="flex items-end justify-between mt-1">
        <div>
          <div className="flex items-baseline gap-1.5">
            {tierInfo && (
              <span style={{ fontSize: 32, fontWeight: 700, color: tierColor, lineHeight: 1 }}>{tierInfo.label}</span>
            )}
            <span className="text-xl font-bold text-gray-800">{Math.round(avgRisk)}</span>
            <span className="text-xs text-gray-400">/100</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold" style={{ color: tierColor }}>{Math.round(avgRisk)}</div>
          <div className="text-xs text-gray-400">Risk score</div>
        </div>
      </div>
      <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(avgRisk, 100)}%`, background: tierColor }} />
      </div>

      {/* Canonical "How is this scored?" tooltip — kept here so the Domain
          Risk Score card is the single drill-in surface for per-module
          contribution and backend scoring details. */}
      <div className="mt-2">
        <p id="overall-risk-grade-tooltip-trigger" className="text-[10px] text-gray-400 flex items-center gap-1 cursor-default select-none">
          <span className="underline decoration-dotted">How is this scored?</span>
        </p>
        <ToolTip targetId="overall-risk-grade-tooltip-trigger">
          <p className="text-[10px] font-semibold text-gray-600 mb-2">Per-module risk contribution</p>
          <div className="space-y-1.5 mb-2">
            {moduleBreakdown.map(m => {
              const ms = moduleScores[m.key];
              const col = ms ? getTierColor(ms.tier || ms.risk_level) : SEV_COLOR.medium;
              return (
                <div key={m.label} className="flex items-center justify-between text-[10px]">
                  <span className="text-gray-500">{m.label}</span>
                  <span className="font-bold" style={{ color: col }}>{Math.round(m.risk)}</span>
                </div>
              );
            })}
          </div>

          {/* Backend scoring details — appears only when the module_scores
              payload has been populated (so the tooltip stays compact on
              first paint and grows with data). */}
          {Object.keys(moduleScores).length > 0 && (
            <div className="border-t border-gray-100 pt-2 mb-2">
              <p className="text-[10px] font-semibold text-gray-600 mb-1.5">Backend scoring breakdown</p>
              <div className="space-y-1.5">
                {Object.entries(moduleScores).map(([key, ms]) => {
                  if (!ms) return null;
                  const sev = ms.severity_breakdown || {};
                  return (
                    <div key={key} className="text-[10px]">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500 font-medium">{moduleLabels[key] || key}</span>
                        <span className="font-bold" style={{ color: getTierColor(ms.tier || ms.risk_level) }}>{ms.risk != null ? Math.round(ms.risk) : '—'}</span>
                      </div>
                      <div className="text-gray-400 mt-0.5">
                        wt {(ms.weight * 100).toFixed(0)}% · cov {ms.coverage_pct ?? '—'}% · findings {ms.active_findings ?? 0} · {ms.status_label || '—'}
                        {sev.critical > 0 && <span className="text-critical ml-1">C:{sev.critical}</span>}
                        {sev.high > 0 && <span className="text-high ml-1">H:{sev.high}</span>}
                        {sev.medium > 0 && <span className="text-medium ml-1">M:{sev.medium}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="border-t border-gray-100 pt-2 text-[10px] text-gray-500 space-y-0.5">
            <p>Risk score = <strong>{Math.round(avgRisk)}</strong> · Tier <strong style={{ color: tierColor }}>{tierInfo?.label || 'Unavailable'}</strong></p>
          </div>
        </ToolTip>
      </div>
    </DashboardCard>
  );
}

/* ── Module Score Card ────────────────────────────────────────────────────────
 * Per-module score widget used inside the ResultsDashboard module grid.
 * Renders the shared SharedScoreCard (radial gauge + tier badge + severity
 * legend) — wrapped in a clickable div so the existing onClick navigation
 * (open the module detail page) still fires. The bespoke "previous → current
 * → delta pts" trend strip used to live here; it has been replaced by the
 * shared scoring components on the dedicated module pages and dropped from
 * the dashboard grid entirely to keep each slot uncluttered.
 */
function ModuleScoreCard({ mod, score, isLoading, onClick, trendSource: _trendSource, riskLevel, historyRecords }) {
  const roundedScore = Number.isFinite(score) ? Math.round(score) : 0;
  const displayRiskLevel = riskLevel || 'Unavailable';
  const isCompliance = mod.key === 'compliance';
  const cardTitle = isCompliance ? 'Compliance Score' : 'Risk Score';
  const subtitle = mod.label || 'Module risk score';
  const hasScore = Number.isFinite(score) && score > 0;
  return (
    <div
      onClick={onClick}
      className={onClick ? 'cursor-pointer h-full' : 'h-full'}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <SharedScoreCard
        title={cardTitle}
        subtitle={subtitle}
        isLoading={isLoading}
        score={roundedScore}
        tier={displayRiskLevel}
        hasScore={hasScore}
        historyRecords={historyRecords}
      />
    </div>
  );
}

/* ── Domain Security module section ─────────────────────────────────────────── */
function DomainSecuritySection({ navigate, companyId, domainState, domainRisk, domainLoading, domainScoreObj, trendSource, historyRecords }) {
  const spfStatus = domainState.spf?.result?.status || '—';
  const dkimStatus = domainState.dkim?.result?.status || '—';
  const _dmarcStatus = domainState.dmarc?.result?.status || '—';
  const dmarcPolicy = domainState.dmarc?.result?.policy || '—';
  const mtaStatus = domainState.mts?.result?.posture?.mta_sts_status || '—';
  const tlsRptStatus = domainState.mts?.result?.posture?.tls_rpt_status || '—';
  const sslStatus = domainState.ssl?.result?.status || '—';
  const sslGrade = domainState.ssl?.result?.grade || '—';
  const mxRecords = domainState.mxRecords?.data?.records || [];
  const mailProvider = domainState.mailProvider?.data?.provider || 'Unknown';

  const isOk = s => ['pass', 'healthy', 'detected', 'likely_configured', 'confirmed', 'enforced'].includes(s?.toLowerCase());
  const isWarn = s => ['~all', 'softfail', 'none'].includes(s?.toLowerCase());

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <ModuleScoreCard
        mod={MODULES[1]} score={domainRisk} isLoading={domainLoading}
        trendSource={trendSource}
        historyRecords={historyRecords}
        riskLevel={getScoreTier(null, domainScoreObj)}
        onClick={() => navigate(`/company/domain-security`)}
      />
      <DashboardCard
        title="Email Identity Protection" subtitle="SPF · DKIM · DMARC"
        infoText="Email authentication checks" isLoading={domainLoading}
        onClick={() => navigate(`/company/domain-security`)} cursorPointer
      >
        <div className="mt-1 space-y-0.5">
          <StatusRow label={`SPF: ${spfStatus}`} ok={isOk(spfStatus)} warn={isWarn(spfStatus)} />
          <StatusRow label={`DKIM: ${dkimStatus}`} ok={isOk(dkimStatus)} warn={false} />
          <StatusRow label={`DMARC: ${dmarcPolicy}`} ok={['quarantine', 'reject'].includes(dmarcPolicy?.toLowerCase())} warn={dmarcPolicy === 'none'} />
        </div>
      </DashboardCard>
      <DashboardCard
        title="Secure Mail Delivery" subtitle="MTA-STS · TLS-RPT · SSL/TLS"
        infoText="Mail transport security" isLoading={domainLoading}
        onClick={() => navigate(`/company/domain-security`)} cursorPointer
      >
        <div className="mt-1 space-y-0.5">
          <StatusRow label={`MTA-STS: ${mtaStatus}`} ok={mtaStatus !== 'missing' && mtaStatus !== '—'} warn={false} />
          <StatusRow label={`TLS-RPT: ${tlsRptStatus}`} ok={tlsRptStatus !== 'missing' && tlsRptStatus !== '—'} warn={false} />
          <StatusRow label={`SSL/TLS: ${sslGrade}`} ok={sslStatus === 'healthy'} warn={sslStatus === 'legacy_protocols_enabled'} />
        </div>
      </DashboardCard>
      <DashboardCard
        title="Mail Infrastructure" subtitle="MX records & provider"
        infoText="Mail server configuration" isLoading={domainLoading}
        onClick={() => navigate(`/company/domain-security`)} cursorPointer
      >
        <div className="mt-2">
          <div className="text-xs text-gray-500 mb-2">
            Provider: <span className="font-bold text-gray-800">{mailProvider}</span>
          </div>
          <div className="text-xs text-gray-500 mb-2">
            MX Records: <span className="font-bold text-gray-800">{mxRecords.length}</span>
          </div>
          {mxRecords.length > 0 && (
            <div className="space-y-1">
              {mxRecords.slice(0, 2).map((mx, i) => (
                <div key={i} className="text-[10px] text-gray-400 truncate">
                  {mx.exchange}
                </div>
              ))}
              {mxRecords.length > 2 && (
                <div className="text-[10px] text-gray-400">
                  +{mxRecords.length - 2} more
                </div>
              )}
            </div>
          )}
        </div>
      </DashboardCard>
    </div>
  );
}

/* ── Brand Protection section ───────────────────────────────────────────────── */
function BrandProtectionSection({ navigate, companyId, brandState, brandRisk, brandLoading, brandScoreObj, trendSource, historyRecords }) {
  const impersonationsCount = brandState.impersonations?.length || 0;
  const fakeDomainsCount = brandState.fakeDomains?.length || 0;
  const darkWebCount = brandState.darkWeb?.length || 0;
  const abuseReports = brandState.abuse?.reports?.length || 0;
  const whoisData = brandState.whoisData;                  // fixed: was brandState.whois?.data
  const domainExpiry = whoisData?.expiryDate;
  const registrar = whoisData?.registrar;
  const _domainAge = whoisData?.registrationDate;
  // All registered (active threat) domains from both tables
  const registeredDomains = [
    ...(brandState.impersonations || []).filter(d => d.domainState === 'Active'),
    ...(brandState.fakeDomains    || []).filter(d => d.domainState === 'Active'),
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <ModuleScoreCard
        mod={MODULES[0]} score={brandRisk} isLoading={brandLoading}
        trendSource={trendSource}
        historyRecords={historyRecords}
        riskLevel={getScoreTier(null, brandScoreObj)}
        onClick={() => navigate(`/company/brand-protection`)}
      />
      <DashboardCard
        title="Domain Threats" subtitle="Impersonations & fake domains"
        isLoading={brandLoading} onClick={() => navigate(`/company/brand-protection`)} cursorPointer
      >
        <div className="mt-2">
          <CardRow count={impersonationsCount + fakeDomainsCount} label="Total Suspicious Domains" badge={false} />
          <div className="flex gap-4 mt-2">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-gray-800">{impersonationsCount}</span>
              <span className="text-xs text-gray-500">Impersonations</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-gray-800">{fakeDomainsCount}</span>
              <span className="text-xs text-gray-500">Fake Domains</span>
            </div>
          </div>
          {abuseReports > 0 && (
            <div className="mt-2">
              <Badge label={`${abuseReports} Abuse Reports`} className="high" />
            </div>
          )}
        </div>
      </DashboardCard>
      <DashboardCard
        title="Dark Web Exposure" subtitle="Credentials in breach datasets"
        label={darkWebCount > 5 ? 'Critical' : darkWebCount > 0 ? 'High' : 'Safe'}
        isLoading={brandLoading} onClick={() => navigate(`/company/brand-protection`)} cursorPointer
      >
        <div className="mt-2">
          <CardRow count={darkWebCount} label="Leaked Credentials" badge={false} />
          <div className="mt-2 space-y-1">
            <div className="text-xs text-gray-500">
              Unique sources: <span className="font-bold text-gray-800">{darkWebCount}</span>
            </div>
            {darkWebCount > 0 && (
              <div className="text-xs text-gray-500">
                Latest breach: <span className="font-bold text-gray-800">
                  {brandState.darkWeb?.[0]?.date ? new Date(brandState.darkWeb[0].date).toLocaleDateString() : 'Unknown'}
                </span>
              </div>
            )}
          </div>
          <div className="mt-2">
            <Badge
              label={darkWebCount > 5 ? 'Critical' : darkWebCount > 0 ? 'High' : 'Safe'}
              className={darkWebCount > 5 ? 'critical' : darkWebCount > 0 ? 'high' : 'safe'}
            />
          </div>
        </div>
      </DashboardCard>
      <DashboardCard
        title="Domain Registration" subtitle="WHOIS · active registered threats"
        isLoading={brandLoading} onClick={() => navigate(`/company/brand-protection`)} cursorPointer
      >
        <div className="mt-2">
          {/* WHOIS summary */}
          {whoisData ? (
            <div className="space-y-1 mb-3">
              {domainExpiry && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Expires</span>
                  <span className="font-bold text-gray-800">{domainExpiry}</span>
                </div>
              )}
              {registrar && (
                <div className="flex justify-between text-xs gap-2">
                  <span className="text-gray-500 flex-shrink-0">Registrar</span>
                  <span className="font-bold text-gray-800 truncate text-right">{registrar}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-gray-400 italic mb-3">WHOIS data not available</p>
          )}

          {/* Registered (active) threat domains — scrollable */}
          <div className="border-t border-gray-100 pt-2">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Registered Threat Domains</span>
              <Badge label={`${registeredDomains.length}`} className={registeredDomains.length > 0 ? 'high' : 'safe'} />
            </div>
            {registeredDomains.length === 0 ? (
              <p className="text-xs text-gray-400 italic py-1">No active registered threats</p>
            ) : (
              <div className="max-h-[110px] overflow-y-auto space-y-1 pr-0.5 scroll-hidden">
                {registeredDomains.map((d, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 py-0.5">
                    <span className="text-[10px] text-gray-700 truncate font-medium">{d.domain}</span>
                    <Badge label={d.domainRisk} className={d.domainRisk?.toLowerCase() === 'critical' ? 'critical' : d.domainRisk?.toLowerCase() === 'medium' ? 'medium' : 'low'} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DashboardCard>
    </div>
  );
}

/* ── Application Security section ───────────────────────────────────────────── */
function ApplicationSecuritySection({ navigate, companyId, webScanState, webRisk, webLoading, appScoreObj, trendSource, historyRecords }) {
  const liveSubdomains = webScanState.subdomainLiveness?.live_count || 0;
  const totalUrls = (webScanState.contentActive?.urls_count || 0) + (webScanState.contentPassive?.urls_count || 0);
  const missingHeaders = Object.values(webScanState.securityHeaders?.headers || {}).filter(h => h.status === 'missing').length;
  const sriViolations = webScanState.sriCheck?.items?.filter(i => i.status?.toLowerCase() === 'missing').length || 0;
  const totalCves = webScanState.cveDetection?.total_cves || 0;
  const technologies = webScanState.techDiscovery?.technologies || [];
  const outdatedTechs = technologies.filter(t => t.risk === 'High' || t.risk === 'Critical');
  const criticalCves = webScanState.cveDetection?.cve_results?.filter(r => r.cves?.some(c => c.severity === 'CRITICAL')).length || 0;
  const highCves = webScanState.cveDetection?.cve_results?.filter(r => r.cves?.some(c => c.severity === 'HIGH')).length || 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <ModuleScoreCard
        mod={MODULES[2]} score={webRisk} isLoading={webLoading}
        trendSource={trendSource}
        historyRecords={historyRecords}
        riskLevel={getScoreTier(null, appScoreObj)}
        onClick={() => navigate(`/company/application-security`)}
      />
      <DashboardCard
        title="Risk Surface" subtitle="Subdomains · URLs · APIs"
        infoText="Publicly exposed web assets" isLoading={webLoading}
        onClick={() => navigate(`/company/application-security`)} cursorPointer
      >
        <div className="mt-2">
          <CardRow count={liveSubdomains + totalUrls} label="Exposed Surfaces" badge={false} />
          <div className="flex gap-4 mt-2">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-gray-800">{liveSubdomains}</span>
              <span className="text-xs text-gray-500">Live subdomains</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-gray-800">{totalUrls}</span>
              <span className="text-xs text-gray-500">URLs discovered</span>
            </div>
          </div>
          <div className="mt-2 text-xs text-gray-500">
            APIs detected: <span className="font-bold text-gray-800">1</span>
          </div>
        </div>
      </DashboardCard>
      <DashboardCard
        title="Technology Stack" subtitle="Fingerprinted components"
        infoText="Detected web technologies" isLoading={webLoading}
        onClick={() => navigate(`/company/application-security`)} cursorPointer
      >
        <div className="mt-2">
          <CardRow count={technologies.length} label="Technologies Detected" badge={false} />
          <div className="mt-2 space-y-1">
            <div className="text-xs text-gray-500">
              Outdated/Vulnerable: <span className="font-bold text-critical">{outdatedTechs.length}</span>
            </div>
            {technologies.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {technologies.slice(0, 3).map((tech, i) => (
                  <span key={i} className="text-[9px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
                    {tech.name}
                  </span>
                ))}
                {technologies.length > 3 && (
                  <span className="text-[9px] text-gray-400 px-1">+{technologies.length - 3}</span>
                )}
              </div>
            )}
          </div>
        </div>
      </DashboardCard>
      <DashboardCard
        title="Security Issues" subtitle="Headers · SRI · CVEs"
        label={missingHeaders > 3 ? 'Critical' : missingHeaders > 0 ? 'High' : 'Safe'}
        infoText="Security vulnerabilities and misconfigurations" isLoading={webLoading}
        onClick={() => navigate(`/company/application-security`)} cursorPointer
      >
        <div className="mt-1 space-y-0.5">
          <StatusRow label={`Security Headers (${missingHeaders} missing)`} ok={missingHeaders === 0} warn={missingHeaders > 0} />
          <StatusRow label={`SRI Integrity (${sriViolations} violations)`} ok={sriViolations === 0} warn={sriViolations > 0} />
          <StatusRow label={`CVEs Detected (${totalCves})`} ok={totalCves === 0} warn={totalCves > 0} />
        </div>
        <div className="mt-2 text-xs text-gray-500">
          Critical: <span className="font-bold text-critical">{criticalCves}</span> |
          High: <span className="font-bold text-high">{highCves}</span>
        </div>
      </DashboardCard>
    </div>
  );
}

/* ── Network Security section ───────────────────────────────────────────────── */
function NetworkSecuritySection({ navigate, companyId, networkState, networkRisk, networkScoreObj, trendSource, historyRecords }) {
  const isLoading = networkState?.loading ?? false;
  const riskScore = networkRisk ?? 0;
  const liveHosts = networkState?.data?.exposureOverview?.liveHosts ?? 0;
  const openPorts = networkState?.data?.exposureOverview?.openPorts ?? 0;
  const critHighCves = networkState?.data?.servicesSummary?.criticalHighCves ?? 0;
  const outdatedSvcs = (networkState?.data?.services || []).filter(s => s.outdated).length;
  const legacyProtos = (networkState?.data?.legacyProtocols || []).length;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <ModuleScoreCard
        mod={MODULES[3]} score={riskScore} isLoading={isLoading}
        trendSource={trendSource}
        historyRecords={historyRecords}
        riskLevel={getScoreTier(null, networkScoreObj)}
        onClick={() => navigate(`/company/network-security`)}
      />
      <DashboardCard
        title="Exposure Overview" subtitle="Public-facing attack surface"
        infoText="Network perimeter security" isLoading={isLoading}
        onClick={() => navigate(`/company/network-security`)} cursorPointer
      >
        <div className="mt-2">
          <CardRow count={liveHosts} label="Live Hosts Detected" badge={false} />
          <div className="mt-2 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Open Ports:</span>
              <span className="font-bold text-gray-800">{openPorts}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Remote Admin:</span>
              <span className="font-bold text-gray-800">{networkState?.data?.exposureOverview?.remoteAdminInterfaces ?? 0}</span>
            </div>
          </div>
        </div>
      </DashboardCard>
      <DashboardCard
        title="Services & CVEs" subtitle="Running services and vulnerabilities"
        infoText="Service enumeration and vulnerability assessment" isLoading={isLoading}
        onClick={() => navigate(`/company/network-security`)} cursorPointer
      >
        <div className="mt-2">
          <CardRow count={critHighCves} label="Critical/High CVEs" badge={critHighCves > 0 ? 'Critical' : false} />
          <div className="mt-2 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Outdated Services:</span>
              <span className="font-bold text-gray-800">{outdatedSvcs}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500">Legacy Protocols:</span>
              <span className="font-bold text-gray-800">{legacyProtos}</span>
            </div>
          </div>
        </div>
      </DashboardCard>
      <DashboardCard
        title="Network Security" subtitle="Overall posture assessment"
        label={critHighCves > 0 ? 'Critical' : outdatedSvcs > 0 ? 'High' : 'Safe'}
        infoText="Network security health status" isLoading={isLoading}
        onClick={() => navigate(`/company/network-security`)} cursorPointer
      >
        <div className="mt-1 space-y-0.5">
          <StatusRow label={`Live Hosts (${liveHosts})`} ok={liveHosts === 0} warn={liveHosts > 0} />
          <StatusRow label={`Open Ports (${openPorts})`} ok={openPorts < 20} warn={openPorts >= 20} />
          <StatusRow label={`Critical CVEs (${critHighCves})`} ok={critHighCves === 0} warn={critHighCves > 0} />
        </div>
        <div className="mt-2 text-xs text-gray-500">
          Services scanned: <span className="font-bold text-gray-800">{networkState?.data?.services?.length || 0}</span>
        </div>
      </DashboardCard>
    </div>
  );
}

/* ── Compliance section ─────────────────────────────────────────────────────── */
function ComplianceSection({ navigate, complianceState, complianceScoreObj, trendSource, hasData, historyRecords }) {
  const complianceScore = complianceScoreObj?.score ?? complianceScoreObj?.risk ?? null;
  const riskLevel = getScoreTier(null, complianceScoreObj);
  const frameworks = complianceState.frameworks || [];
  const activeFindings = complianceScoreObj?.active_findings ?? 0;

  if (!hasData) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <DashboardCard title="Compliance Score" subtitle="Not yet available" isLoading={complianceState.loading}>
          <div className="flex items-center justify-center py-6">
            <span className="text-xs text-gray-400">Run a compliance scan to generate your score.</span>
          </div>
        </DashboardCard>
        <DashboardCard title="Frameworks in Scope" subtitle="Mapped & evaluated controls" isLoading={complianceState.loading} onClick={() => navigate('/compliance')} cursorPointer>
          <div className="mt-2">
            <CardRow count={frameworks.length} label="Active Frameworks" badge={false} />
          </div>
        </DashboardCard>
        <DashboardCard title="Compliance Findings" subtitle="Active findings" isLoading={complianceState.loading} onClick={() => navigate('/compliance')} cursorPointer>
          <div className="mt-2">
            <CardRow count={0} label="Active Findings" badge={false} />
          </div>
        </DashboardCard>
        <DashboardCard title="Compliance Risk" subtitle="Exposure level" isLoading={complianceState.loading} onClick={() => navigate('/compliance')} cursorPointer>
          <div className="flex items-center justify-center py-6">
            <span className="text-xs text-gray-400">No compliance data available yet.</span>
          </div>
        </DashboardCard>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <ModuleScoreCard
        mod={MODULES[4]} score={complianceScore}
        higherIsBetter
        trendSource={trendSource}
        historyRecords={historyRecords}
        riskLevel={riskLevel}
        isLoading={complianceState.loading} onClick={() => navigate('/compliance')}
      />
      <DashboardCard
        title="Frameworks in Scope" subtitle="Mapped & evaluated controls"
        infoText="Compliance frameworks being monitored" isLoading={complianceState.loading}
        onClick={() => navigate('/compliance')} cursorPointer
      >
        <div className="mt-2">
          <CardRow count={frameworks.length} label="Active Frameworks" badge={false} />
          <div className="flex flex-wrap gap-1 mt-2">
            {frameworks.slice(0, 3).map(f => (
              <span key={f.key} className="text-[9px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-semibold">
                {f.framework}
              </span>
            ))}
            {frameworks.length > 3 && (
              <span className="text-[9px] text-gray-400 px-1 font-medium">+{frameworks.length - 3}</span>
            )}
          </div>
          <div className="mt-3 text-xs text-gray-500">
            Controls mapped: <span className="font-bold text-gray-800">{frameworks.reduce((s, f) => s + (f.control_count || 0), 0)}</span>
          </div>
        </div>
      </DashboardCard>
      <DashboardCard
        title="Compliance Findings" subtitle="Active findings"
        label={riskLevel || (activeFindings > 0 ? 'High' : 'Safe')}
        infoText="Non-compliant controls requiring attention" isLoading={complianceState.loading}
        onClick={() => navigate('/compliance')} cursorPointer
      >
        <div className="mt-2">
          <CardRow count={activeFindings} label="Active Findings" badge={activeFindings > 0 ? (riskLevel || 'High') : false} />
        </div>
      </DashboardCard>
      <DashboardCard
        title="Compliance Risk" subtitle="Exposure level"
        label={riskLevel}
        infoText="Aggregated compliance risk across all frameworks" isLoading={complianceState.loading}
        onClick={() => navigate('/compliance')} cursorPointer
      >
        <div className="mt-2">
          <div className="bp-gauge-wrap">
            <ScoreBar score={complianceScore} displayValue={complianceScore} riskLevel={riskLevel} />
          </div>
          {!complianceScore && (
            <p className="text-[13px] text-success italic text-center mt-2 mb-[-4px] leading-relaxed">
              All mapped compliance controls are passing.
            </p>
          )}
        </div>
      </DashboardCard>
    </div>
  );
}

/* ── Cloud Security section ─────────────────────────────────────────────────── */
function CloudSecuritySection({ navigate, companyId, cloudState, cloudRisk, cloudScoreObj, trendSource, historyRecords }) {
  const riskScore = cloudRisk ?? 0;
  const scanData = cloudState?.scanData ?? null;
  const isLoading = cloudState?.loading ?? false;
  const hasData = !!scanData;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <ModuleScoreCard
        mod={MODULES[5]} score={riskScore} isLoading={isLoading}
        trendSource={trendSource}
        historyRecords={historyRecords}
        riskLevel={getScoreTier(null, cloudScoreObj)}
        onClick={() => navigate(`/company/cloud-security`)}
      />
      <DashboardCard
        title="Cloud Accounts" subtitle="Connected cloud accounts"
        infoText="Cloud service providers connected" isLoading={isLoading}
        onClick={() => navigate(`/company/cloud-security`)} cursorPointer
      >
        <div className="mt-2">
          {hasData ? (
            <>
              <CardRow count={scanData?.accounts ?? 0} label="Connected Accounts" badge={false} />
              <div className="mt-2 text-xs text-gray-500">
                Providers: <span className="font-bold text-gray-800">{scanData?.providers?.join(', ') || 'N/A'}</span>
              </div>
            </>
          ) : (
            <div className="text-center py-4">
              <Cloud size={24} className="text-gray-300 mx-auto mb-2" />
              <p className="text-xs text-gray-400">No cloud accounts connected yet</p>
              <p className="text-[11px] text-gray-400 mt-1">Connect from Cloud Security page</p>
            </div>
          )}
        </div>
      </DashboardCard>
      <DashboardCard
        title="Scan Status" subtitle="Connection & scan state"
        infoText="Current cloud security scan status" isLoading={isLoading}
        onClick={() => navigate(`/company/cloud-security`)} cursorPointer
        label={cloudState?.status === 'completed' ? 'Safe' : cloudState?.status === 'running' ? 'info' : cloudState?.connectionId ? 'medium' : 'safe'}
      >
        <div className="mt-2">
          {cloudState?.connectionId ? (
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Provider:</span>
                <span className="font-bold text-gray-800 capitalize">{cloudState?.provider || 'Connected'}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-500">Scan status:</span>
                <span className={`font-bold capitalize ${cloudState?.status === 'completed' ? 'text-success' : cloudState?.status === 'running' ? 'text-medium' : 'text-gray-500'}`}>
                  {cloudState?.status || 'Pending'}
                </span>
              </div>
              {hasData && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Total findings:</span>
                  <span className={`font-bold ${(scanData?.total_findings ?? 0) > 0 ? 'text-high' : 'text-success'}`}>
                    {scanData?.total_findings ?? 0}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-2">
              <p className="text-xs text-gray-400">No cloud account connected</p>
              <button onClick={() => navigate(`/company/cloud-security`)} className="mt-2 text-xs text-primary font-semibold cursor-pointer bg-transparent border-none hover:underline">
                Connect now →
              </button>
            </div>
          )}
        </div>
      </DashboardCard>
      <DashboardCard
        title="Resource Inventory" subtitle="Cloud resources discovered"
        infoText="Assets and services in cloud environment" isLoading={isLoading}
        onClick={() => navigate(`/company/cloud-security`)} cursorPointer
      >
        <div className="mt-2">
          {hasData ? (
            <>
              <CardRow count={scanData?.total_resources ?? 0} label="Total Resources" badge={false} />
              <div className="mt-2 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">VMs/EC2:</span>
                  <span className="font-bold text-gray-800">{scanData?.vms ?? 0}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Storage:</span>
                  <span className="font-bold text-gray-800">{scanData?.storage ?? 0}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Databases:</span>
                  <span className="font-bold text-gray-800">{scanData?.databases ?? 0}</span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-4">
              <p className="text-xs text-gray-400 italic">No resources scanned</p>
            </div>
          )}
        </div>
      </DashboardCard>
    </div>
  );
}

/* ── Security Posture Radar ─────────────────────────────────────────────────── */
function SecurityPostureRadar({ scores, isLoading }) {
  // Strictly backend-driven: display raw risk scores directly.
  // No posture = 100 − risk or average calculations.
  const data = [
    { subject: 'Brand',      A: scores.brand      || 0 },
    { subject: 'Domain',     A: scores.domain     || 0 },
    { subject: 'AppSec',     A: scores.app        || 0 },
    { subject: 'Network',    A: scores.network    || 0 },
    { subject: 'Compliance', A: scores.compliance || 0 },
    { subject: 'Cloud',      A: scores.cloud      || 0 },
  ];

  return (
    <DashboardCard
      title="Security Posture Radar"
      subtitle="Risk score per module (lower = safer)"
      infoText="Raw risk scores from backend scoring. Lower values indicate safer posture."
      isLoading={isLoading}
    >
      <div className="relative mt-1">
        <ResponsiveContainer width="100%" height={195}>
          <RadarChart data={data} margin={{ top: 8, right: 28, bottom: 8, left: 28 }}>
            <PolarGrid stroke="#E2E8F0" />
            <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748B', fontWeight: 600 }} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
            <Radar dataKey="A" stroke="#6060A6" fill="#6060A6" fillOpacity={0.18} strokeWidth={2} dot={{ r: 3, fill: '#6060A6' }} />
            <Tooltip
              contentStyle={{ fontSize: 11, borderRadius: 8, border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.1)', padding: '6px 10px' }}
              formatter={(v) => [`${v}`, 'Risk']}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </DashboardCard>
  );
}

/* ── Threat Distribution Bar Chart ─────────────────────────────────────────── */
function ThreatDistributionChart({ severityCounts, isLoading }) {
  const data = [
    { name: 'Critical', count: severityCounts.Critical, fill: SEV_COLOR.critical },
    { name: 'High',     count: severityCounts.High,     fill: SEV_COLOR.high },
    { name: 'Medium',   count: severityCounts.Medium,   fill: SEV_COLOR.medium },
    { name: 'Low',      count: severityCounts.Low,      fill: SEV_COLOR.low },
  ];
  const total = data.reduce((s, d) => s + d.count, 0);

  return (
    <DashboardCard
      title="Threat Distribution"
      subtitle="Active findings by severity"
      textLabel={`${total} total`}
      infoText="Count of security findings grouped by severity across all modules."
      isLoading={isLoading}
    >
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -22 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ fontSize: 11, borderRadius: 8, border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.08)', padding: '6px 10px' }}
            cursor={{ fill: '#F8FAFC' }}
            formatter={(v, n, p) => [v, p.payload.name]}
          />
          <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={40}>
            {data.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="flex justify-between mt-2 px-1">
        {data.map(d => (
          <div key={d.name} className="text-center">
            <div className="text-sm font-bold" style={{ color: d.fill }}>{d.count}</div>
            <div className="text-[10px] text-gray-400">{d.name}</div>
          </div>
        ))}
      </div>
    </DashboardCard>
  );
}

/* ── Risk Surface Summary ─────────────────────────────────────────────────── */
function RiskSurfaceCard({ webScanState, brandState, navigate, companyId, isLoading }) {
  const liveSubdomains = webScanState.subdomainLiveness?.live_count || 0;
  const totalUrls      = (webScanState.contentActive?.urls_count || 0) + (webScanState.contentPassive?.urls_count || 0);
  const technologies   = webScanState.techDiscovery?.technologies?.length || 0;
  const totalCves      = webScanState.cveDetection?.total_cves || 0;
  const darkWebCount   = brandState.darkWeb?.length || 0;
  const impersonations = brandState.impersonations?.length || 0;

  const stats = [
    { label: 'Live Subdomains', value: liveSubdomains, icon: Globe,         tone: 'info',    nav: `application-security` },
    { label: 'URLs Found',      value: totalUrls,      icon: ExternalLink,  tone: 'primary', nav: `application-security` },
    { label: 'Technologies',    value: technologies,   icon: Zap,           tone: 'success', nav: `application-security` },
    { label: 'CVEs Found',      value: totalCves,      icon: AlertTriangle, tone: 'critical', nav: `application-security` },
    { label: 'Dark Web Hits',   value: darkWebCount,   icon: Shield,        tone: 'high',    nav: `brand-protection`     },
    { label: 'Domain Threats',  value: impersonations, icon: Building2,     tone: 'medium',  nav: `brand-protection`     },
  ];
  const toneMap = {
    info:    { bg: '#f3f4f6', border: '#6b728020', text: '#6b7280' },
    primary: { bg: '#f1f5f9', border: '#6060A620', text: '#6060A6' },
    success: { bg: '#dcfce7', border: '#16a34a20', text: '#16a34a' },
    critical:{ bg: '#fee2e2', border: '#b91c1c20', text: '#b91c1c' },
    high:    { bg: '#fee2e2', border: '#c1373720', text: '#c13737' },
    medium:  { bg: '#fef9c3', border: '#ca8a0420', text: '#ca8a04' },
  };

  return (
    <DashboardCard
      title="Risk Surface"
      subtitle="Exposed assets & threat indicators"
      infoText="Key attack surface metrics from all module scans."
      isLoading={isLoading}
    >
      <div className="grid grid-cols-3 gap-2 mt-3">
        {/* eslint-disable-next-line no-unused-vars */}
        {stats.map(({ label, value, icon: IconEl, tone, nav }) => {
          const t = toneMap[tone];
          return (
            <div
              key={label}
              onClick={() => navigate(`/company/${nav}`)}
              className="flex flex-col items-center p-3.5 rounded-xl cursor-pointer transition-all hover:scale-105 group"
              style={{ background: t.bg, border: `1px solid ${t.border}` }}
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-1.5" style={{ background: `${t.text}15`, color: t.text }}>
                <IconEl size={14} />
              </div>
              <div className="text-xl font-bold" style={{ color: value > 0 ? t.text : '#9CA3AF' }}>{value}</div>
              <div className="text-[9px] text-gray-500 text-center leading-tight mt-0.5">{label}</div>
            </div>
          );
        })}
      </div>
    </DashboardCard>
  );
}

/* ── Module Risk Bar Chart ───────────────────────────────────────────────────── */
function ModuleRiskBarChart({ scores, moduleScoreMap, navigate, companyId }) {
  const data = MODULES.map(mod => {
    const risk = scores[mod.key] || 0;
    const ms = moduleScoreMap?.[mod.key];
    const color = getTierColor(ms?.tier || ms?.risk_level || ms?.status_label);
    return {
      name: mod.label.replace(' Security', '').replace(' Protection', ''),
      risk,
      displayLabel: `Risk: ${risk}`,
      color,
      route: mod.external || `/company/${mod.route}`,
    };
  });

  return (
    <DashboardCard title="Module Risk Levels" subtitle="Risk score 0–100 (lower = safer, green = good)">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#4B5563', fontWeight: 500 }} axisLine={false} tickLine={false} width={72} />
          <Tooltip
            contentStyle={{ fontSize: 11, borderRadius: 8, border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.08)', padding: '6px 10px' }}
            cursor={{ fill: '#F8FAFC' }}
            formatter={(v, name, props) => [props.payload.displayLabel, props.payload.name]}
          />
          <Bar dataKey="risk" radius={[0, 4, 4, 0]} maxBarSize={14} onClick={(d) => navigate(d.route)} style={{ cursor: 'pointer' }}>
            {data.map((entry, i) => <Cell key={i} fill={entry.color} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </DashboardCard>
  );
}

/* ── Module Section Wrapper ─────────────────────────────────────────────────── */
function ModuleSection({ icon: SectionIcon, color, soft, title, subtitle, tier, trendSource, onViewAll, children, statusBanner }) {
  // Strictly backend-driven — use tier string from backend; no score-derived badges.
  const fromTier = tier ? getTierBadgeAndLabel(tier) : null;
  const badgeClass = fromTier ? fromTier.badge : 'info';
  const badgeLabel = fromTier ? fromTier.label : 'Unavailable';
  const showBadge  = true;

  return (
    <section className="mb-7">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: soft, color }}>
            <SectionIcon size={15} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-gray-900">{title}</h2>
              {showBadge && (
                <Badge label={badgeLabel} className={badgeClass} />
              )}
              {trendSource && <TrendIndicator source={trendSource} className="ml-1" />}
            </div>
            {subtitle && <p className="text-xs text-gray-500 mt-0">{subtitle}</p>}
          </div>
        </div>
        <button
          onClick={onViewAll}
          className="flex items-center gap-1 text-xs font-semibold hover:opacity-70 transition-opacity cursor-pointer bg-transparent border-none"
          style={{ color }}
        >
          View All <ChevronRight size={11} />
        </button>
      </div>
      {statusBanner}
      {children}
    </section>
  );
}

// Strictly backend-driven — warn prop controls state; no score threshold heuristics.
function StatusBannerInline({ okMsg, warnMsg, warn }) {
  const isOk = warn !== undefined ? !warn : false;
  const isCritical = warn !== undefined ? warn : false;
  return (
    <div className={`flex items-start gap-2.5 mb-3 px-3 py-2.5 rounded-lg border ${
      isOk
        ? 'bg-success-secondary border-success/30'
        : isCritical
          ? 'bg-critical-secondary border-critical/30'
          : 'bg-medium-secondary border-medium/30'
    }`}>
      <div className={`flex-shrink-0 mt-0.5 ${
        isOk ? 'text-success' : isCritical ? 'text-critical' : 'text-medium'
      }`}>
        {isOk ? <CheckCircle size={13} /> : <AlertTriangle size={13} />}
      </div>
      <p className={`text-xs leading-relaxed ${
        isOk ? 'text-success' : isCritical ? 'text-critical' : 'text-medium'
      }`}>
        {isOk ? okMsg : warnMsg}
      </p>
    </div>
  );
}

/* ── Dashboard Progress ─────────────────────────────────────────────────────── */
function DashboardProgress({ modules }) {
  const loadingModules = modules.filter(m => m.loading);
  const readyModules = modules.filter(m => !m.loading && m.hasData);
  const total = modules.length;
  const progress = total > 0 ? ((readyModules.length + loadingModules.length * 0.5) / total) * 100 : 0;

  if (loadingModules.length === 0 && readyModules.length === total) return null;

  return (
    <div className="rounded-lg border overflow-hidden flex bg-[#F8FAFC] border-primary/20 mb-4">
      <div className="flex items-start gap-3 px-4 py-3.5 flex-1 min-w-0">
        <div className="p-1.5 rounded-lg shrink-0 mt-0.5 bg-primary/10 border border-primary/20">
          <Activity size={16} className="text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide mb-0.5 text-primary">
            Loading Modules
          </p>
          <p className="text-[13px] text-gray-700 font-medium leading-relaxed m-0">
            {loadingModules.map(m => m.label).join(' · ')} loading…
            {readyModules.length > 0 && (
              <span className="text-gray-400">  |  {readyModules.length} of {total} ready</span>
            )}
          </p>
          <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   MAIN RESULTS DASHBOARD
══════════════════════════════════════════════════════════════════════════════ */
function ResultsDashboard() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // ── Centralized domain resolution ─────────────────────────────────────────
  const { domainId, domains, selectedDomain } = useResolvedDomain();
  const companyId = domainId; // navigation URLs expect "companyId"
  const companyState = useSelector(s => s.company?.company);
  // Company-wide risk — keyed by real company ID (not domain ID)
  const realCompanyId  = useSelector(s => s.company?.company?.id);
  const companyRiskRaw = useSelector(s => selectCompanyRisk(s, realCompanyId));
  const companyRiskLoading = useSelector(s => selectCompanyRiskLoading(s, realCompanyId));

  // ── Industry benchmark (peer comparison) ────────────────────────────────
  // Backend computes against latest CompanyRiskScore in the same industry.
  // Cache lives server-side (1h + event-busted) so we just fetch.
  const benchmarkData    = useSelector(s => selectBenchmark(s, realCompanyId));
  const benchmarkLoading = useSelector(s => selectBenchmarkLoading(s, realCompanyId));
  const benchmarkError   = useSelector(s => selectBenchmarkError(s, realCompanyId));

  // Normalize company risk into the shape AggregateScoreWidget expects
  const companyAggregateState = useMemo(() => {
    if (!companyRiskRaw) return null;
    return {
      data: {
        overallScore: companyRiskRaw.score?.org_risk_score ?? null,
        overallTier:  companyRiskRaw.score?.tier ?? null,
        tier:         companyRiskRaw.score?.tier ?? null,
      },
      loading: companyRiskLoading,
    };
  }, [companyRiskRaw, companyRiskLoading]);

  const brandState      = useSelector(s => s.brand);
  const domainState     = useSelector(s => s.domain);
  const webScanState    = useSelector(s => s.webScan);
  const complianceState = useSelector(s => s.compliance);
  const networkByDomain = useSelector(s => s.network.byDomainId);
  const cloudState      = useSelector(s => s.cloud);

  const networkState = useMemo(
    () => networkByDomain[domainId] || {
      loading: false, polling: false, scanStatus: null, jobId: null,
      error: null, rawData: null, data: null, lastFetched: null,
      completed: false, cached: false,
    },
    [networkByDomain, domainId]
  );

  // ── scanned_at is the authoritative gate for all data loading ────────────────
  // APIs must NEVER fire for domains that have not been assessed yet.
  const scannedAt = selectedDomain?.scanned_at ?? null;

  // ── Comprehensive page-level data loading (scanned domains only) ────────────
  // Pass D / Task 2b — Read-from-store-first contract.
  //
  // Each module slice exposes a `condition` guard on its fetch thunk(s)
  // (brand/domain/webScan/compliance use `loadedDomainId === domainId`;
  // network uses an in-flight/terminal job check; scoring uses
  // freshness-by-domain). When the assessment runner hydrated each slice
  // from /orchestrator/run, those guards already short-circuit every
  // dispatch below to a no-op, so the dashboard renders entirely from
  // Redux without re-hitting any module API.
  //
  // When data is missing (user navigated directly, slice empty, expired),
  // the guard returns false and the thunk DOES fetch — this is the
  // fall-back path the spec requires for direct-navigation hydration.
  //
  // Net effect:
  //   • cached + assessment-just-ran  → 0 network calls from the dashboard
  //   • direct-nav with no slice data → each module's GET runs once to hydrate
  //   • mid-session re-render         → 0 calls (condition guards short-circuit)
  useEffect(() => {
    if (!domainId || !scannedAt) return;
    // Brand Protection
    dispatch(fetchDomainDetails(domainId));
    dispatch(fetchDomainTypo(domainId));
    dispatch(fetchWhoisLookup(domainId));
    dispatch(fetchDomainGeneration(domainId));
    dispatch(fetchDarkWeb(domainId));
    dispatch(fetchDomainAbuse(domainId));
    // Domain Security
    dispatch(domainMailProvider(domainId));
    dispatch(domainSpfCheck(domainId));
    dispatch(domainDkimCheck(domainId));
    dispatch(domainDmarcCheck(domainId));
    dispatch(domainMTS(domainId));
    dispatch(domainSslScan(domainId));
    dispatch(domainMxRecords(domainId));
    // Application Security (key subset for dashboard widgets)
    dispatch(fetchSubdomainLiveness(domainId));
    dispatch(fetchSecurityHeaders(domainId));
    dispatch(fetchTechDiscovery(domainId));
    dispatch(fetchCveDetection(domainId));
    // Compliance
    dispatch(fetchComplianceData(domainId));
    // Network Security (condition guard skips if already running/completed)
    dispatch(startNetworkScan(domainId));
    // All module scoring (condition guard skips if data already cached)
    Object.values(SCORING_MODULES).forEach((moduleName) => {
      dispatch(fetchModuleScoring({ domainId, moduleName }));
    });
    // Company-level risk score
    if (realCompanyId) {
      dispatch(fetchCompanyRiskLatest({ companyId: realCompanyId }));
      // Industry benchmark — slice condition guard skips if already loaded
      dispatch(fetchBenchmark({ companyId: realCompanyId }));
    }
  }, [dispatch, domainId, realCompanyId, scannedAt]);

  // Refetch the benchmark when the company's own risk score updates —
  // gives users an immediate refresh after a rescan without waiting for
  // the cached payload to expire.
  useEffect(() => {
    if (!realCompanyId) return;
    if (!companyRiskRaw) return; // only refire after a real score is loaded
    dispatch(fetchBenchmark({ companyId: realCompanyId, force: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, realCompanyId, companyRiskRaw?.score?.generated_at]);

  // ── Poll network scan until terminal ─────────────────────────────────
  const networkJobId = networkState?.jobId ?? null;
  const networkJobStatus = networkState?.scanStatus ?? null;
  const TERMINAL_NET = new Set(['completed', 'failed', 'error']);
  useEffect(() => {
    if (!domainId || !networkJobId) return;
    if (TERMINAL_NET.has(networkJobStatus?.toLowerCase())) return;
    const timer = setInterval(() => {
      dispatch(pollNetworkJob({ jobId: networkJobId, domainId }));
    }, 5000);
    return () => clearInterval(timer);
  }, [dispatch, domainId, networkJobId, networkJobStatus]);

  const complianceDomainId = domainId;

  const scoringDomain = useSelector(s => selectScoringByDomain(s, domainId));
  const scoringLoading = useSelector(s => Object.values(s.scoring.byModule[domainId] ?? {}).some(m => m?.loading));

  const brandScoreObj   = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.brand));
  const domainScoreObj  = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.domain));
  const appScoreObj     = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.app));
  const networkScoreObj = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.network));
  const complianceScoreObj = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.compliance));
  const cloudScoreObj   = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.cloud));

  const brandHistory    = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.brand));
  const domainHistory   = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.domain));
  const appHistory      = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.app));
  const networkHistory  = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.network));
  const complianceHistory = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.compliance));
  const cloudHistory    = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.cloud));

  const brandFindings      = useSelector(s => selectModuleFindings(s, domainId, SCORING_MODULES.brand));
  const domainFindings     = useSelector(s => selectModuleFindings(s, domainId, SCORING_MODULES.domain));
  const appFindings        = useSelector(s => selectModuleFindings(s, domainId, SCORING_MODULES.app));
  const networkFindings    = useSelector(s => selectModuleFindings(s, domainId, SCORING_MODULES.network));
  const complianceFindings = useSelector(s => selectModuleFindings(s, domainId, SCORING_MODULES.compliance));
  const cloudFindings      = useSelector(s => selectModuleFindings(s, domainId, SCORING_MODULES.cloud));

  const brandScoringLoading   = useSelector(s => selectModuleScoringLoading(s, domainId, SCORING_MODULES.brand));
  const domainScoringLoading  = useSelector(s => selectModuleScoringLoading(s, domainId, SCORING_MODULES.domain));
  const appScoringLoading     = useSelector(s => selectModuleScoringLoading(s, domainId, SCORING_MODULES.app));
  const networkScoringLoading = useSelector(s => selectModuleScoringLoading(s, domainId, SCORING_MODULES.network));
  const complianceScoringLoading = useSelector(s => selectModuleScoringLoading(s, domainId, SCORING_MODULES.compliance));
  const cloudScoringLoading   = useSelector(s => selectModuleScoringLoading(s, domainId, SCORING_MODULES.cloud));

  const brandRisk   = getScoreValue(brandScoreObj, 0);
  const domainRisk  = getScoreValue(domainScoreObj, 0);
  const webRisk     = getScoreValue(appScoreObj, 0);
  const networkRisk = getScoreValue(networkScoreObj, 0);
  const complianceRisk = getScoreValue(complianceScoreObj, 0);
  const cloudRisk   = getScoreValue(cloudScoreObj, 0);

  // ── Synthetic scoring domain — built from per-module data when byDomain is not ──
  // ── populated (fetchModuleScoring path, which replaced the old generateScoring). ──
  const syntheticScoringData = useMemo(() => {
    if (scoringDomain) return scoringDomain;
    const moduleScores = {};
    if (brandScoreObj)      moduleScores[SCORING_MODULES.brand]      = brandScoreObj;
    if (domainScoreObj)     moduleScores[SCORING_MODULES.domain]     = domainScoreObj;
    if (appScoreObj)        moduleScores[SCORING_MODULES.app]        = appScoreObj;
    if (networkScoreObj)    moduleScores[SCORING_MODULES.network]    = networkScoreObj;
    if (complianceScoreObj) moduleScores[SCORING_MODULES.compliance] = complianceScoreObj;
    if (cloudScoreObj)      moduleScores[SCORING_MODULES.cloud]      = cloudScoreObj;
    if (Object.keys(moduleScores).length === 0) return null;
    const allFindings = [
      ...(brandFindings || []),
      ...(domainFindings || []),
      ...(appFindings || []),
      ...(networkFindings || []),
      ...(complianceFindings || []),
      ...(cloudFindings || []),
    ].sort((a, b) => (b.final_score ?? 0) - (a.final_score ?? 0));
    return {
      module_scores:   moduleScores,
      overall: {
        risk_score: companyAggregateState?.data?.overallScore ?? null,
        tier:       companyAggregateState?.data?.overallTier  ?? null,
      },
      scored_findings: allFindings,
      top_risks:       allFindings.slice(0, 20),
    };
  }, [scoringDomain, brandScoreObj, domainScoreObj, appScoreObj, networkScoreObj, complianceScoreObj, cloudScoreObj,
      brandFindings, domainFindings, appFindings, networkFindings, complianceFindings, cloudFindings, companyAggregateState]);

  const complianceScore = complianceScoreObj?.score ?? complianceScoreObj?.risk ?? null;
  const hasComplianceData = !!complianceScoreObj;

  const brandLoading = brandState.loadingDetails || brandState.loadingTypo || brandState.loadingGeneration || brandState.loadingDarkWeb || brandScoringLoading;
  const domainLoading = Object.values(domainState.loading || {}).some(Boolean) || domainScoringLoading;
  const webLoading = Object.values(webScanState.loading || {}).some(Boolean) || appScoringLoading;
  const networkLoading = networkState?.loading || networkScoringLoading;
  // Loading flag tracks ONLY in-flight thunks (slice + scoring). It must
  // NOT include `!hasComplianceData` — that conflates "no data" with
  // "still loading" and was the source of the dashboard's permanent
  // "Compliance loading…" banner whenever the scoring endpoint returned
  // 404 (which happens when the Azure scoring engine call failed and the
  // DomainScoringResult row is `status:'failed'`). With no data the
  // Compliance card renders its own empty/error state; the dashboard
  // progress banner should stop blocking the dashboard as a whole.
  const complianceLoading = scoringLoading || complianceScoringLoading;
  const cloudLoading = cloudState.loading || cloudScoringLoading;

  const moduleStatuses = [
    { key: 'brand', label: 'Brand Protection', loading: brandLoading, hasData: !!brandScoreObj },
    { key: 'domain', label: 'Domain Security', loading: domainLoading, hasData: !!domainScoreObj },
    { key: 'app', label: 'Application Security', loading: webLoading, hasData: !!appScoreObj },
    { key: 'network', label: 'Network Security', loading: networkLoading, hasData: !!networkScoreObj },
    { key: 'compliance', label: 'Compliance', loading: complianceLoading, hasData: hasComplianceData },
    { key: 'cloud', label: 'Cloud Security', loading: cloudLoading, hasData: !!cloudScoreObj },
  ];

  const overallInsight = syntheticScoringData?.overall?.executive_summary || null;
  const overallSeverity = getScoreTier(syntheticScoringData, syntheticScoringData?.overall) || 'Unavailable';

  const scores = {
    brand: brandRisk,
    domain: domainRisk,
    app: webRisk,
    network: networkRisk,
    compliance: complianceScore,
    cloud: cloudRisk,
  };

  const moduleScoreMap = {
    brand: brandScoreObj,
    domain: domainScoreObj,
    app: appScoreObj,
    network: networkScoreObj,
    compliance: complianceScoreObj,
    cloud: cloudScoreObj,
  };


  // ── Module → route / icon / color helpers ────────────────────────────────────
  const MOD_CONF = {
    brand_protection:     { label: 'Brand',       icon: Shield,    color: '#8B5CF6', nav: () => '/company/brand-protection' },
    domain_security:      { label: 'Domain',      icon: Mail,      color: '#2563EB', nav: () => '/company/domain-security' },
    application_security: { label: 'App Sec',     icon: Code,      color: '#0891B2', nav: () => '/company/application-security' },
    network_security:     { label: 'Network',     icon: Globe,     color: '#059669', nav: () => '/company/network-security' },
    compliance:           { label: 'Compliance',  icon: Clipboard, color: '#D97706', nav: () => '/compliance' },
    cloud_security:       { label: 'Cloud',       icon: Cloud,     color: '#4F46E5', nav: () => '/company/cloud-security' },
  };

  // ── allIssues — driven entirely by backend top_risks ─────────────────────────
  const allIssues = useMemo(() => {
    const risks = syntheticScoringData?.top_risks ?? [];
    return risks.map(f => {
      const mod = f.source_module || f.module || '';
      const conf = MOD_CONF[mod] || { label: mod, icon: Shield, color: '#6b7280', nav: () => '#' };
      return {
        severity:  f.severity,
        module:    conf.label,
        icon:      conf.icon,
        color:     conf.color,
        title:     f.title,
        desc:      f.description,
        nav:       conf.nav(companyId),
        finding_key: f.finding_key,
        final_score: f.final_score,
      };
    });
  }, [syntheticScoringData, companyId]);

  // ── severityCounts — summed from syntheticScoringData.module_scores ────────────────
  const severityCounts = useMemo(() => {
    const counts = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    const ms = syntheticScoringData?.module_scores;
    if (!ms) return counts;
    Object.values(ms).forEach(m => {
      if (!m?.severity_breakdown) return;
      counts.Critical += m.severity_breakdown.critical ?? 0;
      counts.High     += m.severity_breakdown.high     ?? 0;
      counts.Medium   += m.severity_breakdown.medium   ?? 0;
      counts.Low      += m.severity_breakdown.low      ?? 0;
    });
    return counts;
  }, [syntheticScoringData]);

  // ── Unscanned domain — show idle state instead of the full dashboard ────────
  // This must come AFTER all hooks/memos so React rules-of-hooks are satisfied.
  if (domainId && selectedDomain && !scannedAt) {
    return (
      <MainContent title="Results Dashboard" description="Security posture cross-module overview">
        <div className="flex flex-col items-center justify-center py-28 text-center">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-5">
            <Shield className="w-8 h-8 text-gray-300" />
          </div>
          <h3 className="text-base font-semibold text-gray-700 mb-2"
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
            No Assessment Data Yet
          </h3>
          <p className="text-sm text-gray-400 mb-6 max-w-xs">
            This domain hasn’t been assessed. Run a security assessment to populate the dashboard.
          </p>
          <button
            onClick={() => navigate('/company/assessment')}
            className="px-6 py-2.5 bg-primary text-white rounded-full text-sm font-medium hover:opacity-90 transition-colors flex items-center gap-2"
            style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
          >
            <ArrowUpRight className="w-4 h-4" />
            Start Assessment
          </button>
        </div>
      </MainContent>
    );
  }

  return (
    <MainContent title="Results Dashboard" description="Security posture cross-module overview">

      <DashboardProgress modules={moduleStatuses} />

      {overallInsight && (
        <div className="mb-4">
          <InsightBanner
            message={overallInsight}
            severity={overallSeverity}
            isLoading={scoringLoading}
          />
        </div>
      )}

      {/* ── ACTIVE FINDINGS (DashboardCard + Badge) ── */}
      <DashboardCard
        title="Active Findings"
        subtitle="Findings by severity across all modules"
        textLabel={`${severityCounts.Critical + severityCounts.High + severityCounts.Medium + severityCounts.Low} total`}
      >
        <div className="flex items-center justify-between flex-wrap gap-3 mt-2">
          <div className="flex flex-wrap items-center gap-2">
            {severityCounts.Critical > 0 && (
              <Badge label={`Critical ${severityCounts.Critical}`} className="critical" />
            )}
            {severityCounts.High > 0 && (
              <Badge label={`High ${severityCounts.High}`} className="high" />
            )}
            {severityCounts.Medium > 0 && (
              <Badge label={`Medium ${severityCounts.Medium}`} className="medium" />
            )}
            {severityCounts.Low > 0 && (
              <Badge label={`Low ${severityCounts.Low}`} className="low" />
            )}
            {severityCounts.Critical + severityCounts.High + severityCounts.Medium + severityCounts.Low === 0 && (
              <Badge label="No active findings" className="safe" />
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => navigate('/reports')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-gray-600 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
            >
              <Download size={11} /> Export
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-gray-600 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors">
              <GitCompare size={11} /> Compare
            </button>
            <button
              onClick={() => navigate('/reports')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-gray-600 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
            >
              <FileText size={11} /> Reports
            </button>
          </div>
        </div>
      </DashboardCard>

      {/* ── TOP SUMMARY CARDS (Masonry) ── */}
      <MasonryGrid className="mb-6 mt-4">
        <AggregateScoreWidget
          aggregateState={companyAggregateState}
          backendOverallRisk={companyAggregateState?.data?.overallScore ?? getOverallScoreValue(syntheticScoringData, null)}
          backendTrend={syntheticScoringData?.overall?.trend}
          backendTrendDelta={syntheticScoringData?.overall?.trend_delta}
          isLoading={companyRiskLoading || scoringLoading}
        />
        <OverallRiskGradeKPI scores={scores} overallRisk={getOverallScoreValue(syntheticScoringData, 0)} scoringDomain={syntheticScoringData} isLoading={scoringLoading} />
        <IndustryBenchmarkCard
          data={benchmarkData}
          isLoading={benchmarkLoading}
          error={benchmarkError}
        />
        <RiskSurfaceCard webScanState={webScanState} brandState={brandState} navigate={navigate} companyId={companyId} isLoading={scoringLoading} />
        <ThreatDistributionChart severityCounts={severityCounts} isLoading={scoringLoading} />
        <PortfolioSummaryCard scores={scores} moduleScoreMap={moduleScoreMap} navigate={navigate} companyId={companyId} isLoading={scoringLoading} />
        {/*
          Inert spacer at masonry index 6 (col 0, row 3 on desktop).
          MasonryGrid distributes children round-robin via `i % cols`.
          Without this slot-holder, SecurityPostureRadar would land in
          col 0 (the original layout the user found unbalanced). With
          this spacer it lands in col 1 — directly below
          ThreatDistributionChart. Hidden via display:none so it
          contributes no height and no flex gap.
        */}
        <div style={{ display: 'none' }} aria-hidden="true" />
        <SecurityPostureRadar scores={scores} isLoading={scoringLoading} />
      </MasonryGrid>

      {/* ── RISK PRIORITY MATRIX + TOP ISSUES (balanced layout) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <ScoringMatrixCard scoring={syntheticScoringData} isLoading={scoringLoading} />
        <TopIssuesCard allIssues={allIssues} navigate={navigate} />
      </div>

      {/* ── TEMPORARILY HIDDEN SECTIONS ───────────────────────────────
      <RecentlyAddedDomainsWidget companyState={companyState} currentDomainId={domainId} navigate={navigate} onSelectDomain={(id) => dispatch(setSelectedDomainId(id))} />
      <RecentDomainsCard brandState={brandState} domainState={domainState} companyState={companyState} navigate={navigate} companyId={companyId} />
      <DashboardCard title="Recent Alerts" textLabel={`Live`}>...</DashboardCard>
      <ModuleRiskBarChart scores={scores} navigate={navigate} companyId={companyId} />
      ── */}

      {/* ── BRAND PROTECTION ── */}
      <ModuleSection
        icon={Shield} color="#8B5CF6" soft="#F3E8FF"
        title="Brand Protection" subtitle="Impersonations · fake domains · dark-web exposure"
        tier={brandScoreObj?.tier} trendSource={getTrendSource(scoringDomain, brandScoreObj, brandHistory)}
        onViewAll={() => navigate(`/company/brand-protection`)}
        statusBanner={
          <StatusBannerInline
            warn={((brandScoreObj?.active_findings ?? 0) > 0) || ((brandState.impersonations?.length || 0) + (brandState.fakeDomains?.length || 0) + (brandState.darkWeb?.length || 0)) > 0}
            okMsg="No impersonations, fake domains, or leaked credentials found."
            warnMsg={`${(brandState.impersonations?.length || 0) + (brandState.fakeDomains?.length || 0)} suspicious domains · ${brandState.darkWeb?.length || 0} leaked credentials detected.`}
          />
        }
      >
        <BrandProtectionSection
          navigate={navigate} companyId={companyId}
          brandState={brandState} brandRisk={brandRisk} brandLoading={brandLoading} brandScoreObj={brandScoreObj}
          trendSource={getTrendSource(scoringDomain, brandScoreObj, brandHistory)}
          historyRecords={brandHistory}
        />
      </ModuleSection>

      {/* ── DOMAIN SECURITY ── */}
      <ModuleSection
        icon={Mail} color="#2563EB" soft="#DBEAFE"
        title="Domain Security" subtitle="Email authentication · mail transport · TLS posture"
        tier={domainScoreObj?.tier} trendSource={getTrendSource(scoringDomain, domainScoreObj, domainHistory)}
        onViewAll={() => navigate(`/company/domain-security`)}
        statusBanner={
          <StatusBannerInline
            warn={(domainScoreObj?.active_findings ?? 0) > 0}
            okMsg="All email authentication and transport security checks are properly configured."
            warnMsg="DMARC, SPF, DKIM, MTA-STS, TLS-RPT, and/or SSL/TLS need attention."
          />
        }
      >
        <DomainSecuritySection
          navigate={navigate} companyId={companyId}
          domainState={domainState} domainRisk={domainRisk} domainLoading={domainLoading} domainScoreObj={domainScoreObj}
          trendSource={getTrendSource(scoringDomain, domainScoreObj, domainHistory)}
          historyRecords={domainHistory}
        />
      </ModuleSection>

      {/* ── APPLICATION SECURITY ── */}
      <ModuleSection
        icon={Code} color="#0891B2" soft="#CFFAFE"
        title="Application Security" subtitle="Attack surface · web headers · known CVEs"
        tier={appScoreObj?.tier} trendSource={getTrendSource(scoringDomain, appScoreObj, appHistory)}
        onViewAll={() => navigate(`/company/application-security`)}
        statusBanner={
          <StatusBannerInline
            warn={(appScoreObj?.active_findings ?? 0) > 0 || (webScanState.cveDetection?.total_cves ?? 0) > 0}
            okMsg="No critical security headers missing and no exposed vulnerabilities detected."
            warnMsg={`${Object.values(webScanState.securityHeaders?.headers || {}).filter(h => h.status === 'missing').length} critical headers missing · ${webScanState.sriCheck?.items?.filter(i => i.status?.toLowerCase() === 'missing').length || 0} SRI violations · ${webScanState.cveDetection?.total_cves || 0} CVEs.`}
          />
        }
      >
        <ApplicationSecuritySection
          navigate={navigate} companyId={companyId}
          webScanState={webScanState} webRisk={webRisk} webLoading={webLoading} appScoreObj={appScoreObj}
          trendSource={getTrendSource(scoringDomain, appScoreObj, appHistory)}
          historyRecords={appHistory}
        />
      </ModuleSection>

      {/* ── NETWORK SECURITY ── */}
      <ModuleSection
        icon={Globe} color="#059669" soft="#D1FAE5"
        title="Network Security" subtitle="Public attack surface · services · known vulnerabilities"
        tier={networkScoreObj?.tier} trendSource={getTrendSource(scoringDomain, networkScoreObj, networkHistory)}
        onViewAll={() => navigate(`/company/network-security`)}
        statusBanner={
          <StatusBannerInline
            warn={(networkScoreObj?.active_findings ?? 0) > 0 || (networkState?.data?.servicesSummary?.criticalHighCves ?? 0) > 0}
            okMsg="No significant risk factors detected on the public network."
            warnMsg={`${networkState?.data?.servicesSummary?.criticalHighCves ?? 0} critical/high CVEs · ${(networkState?.data?.services || []).filter(s => s.outdated).length} outdated services · ${(networkState?.data?.legacyProtocols || []).length} legacy protocols.`}
          />
        }
      >
        <NetworkSecuritySection navigate={navigate} companyId={companyId} networkState={networkState} networkRisk={networkRisk} networkScoreObj={networkScoreObj} trendSource={getTrendSource(scoringDomain, networkScoreObj, networkHistory)} historyRecords={networkHistory} />
      </ModuleSection>

      {/* ── COMPLIANCE ── */}
      <ModuleSection
        icon={Clipboard} color="#D97706" soft="#FEF3C7"
        title="Compliance" subtitle="Live mapping across frameworks for your organization"
        tier={complianceScoreObj?.tier}
        trendSource={getTrendSource(scoringDomain, complianceScoreObj, complianceHistory)}
        onViewAll={() => navigate('/compliance')}
        statusBanner={
          hasComplianceData ? (
            <StatusBannerInline
              warn={(complianceScoreObj?.active_findings ?? 0) > 0}
              okMsg="All compliance controls are passing."
              warnMsg={`Action Required. ${complianceScoreObj?.active_findings ?? 0} compliance controls are currently failing across your profile.`}
            />
          ) : null
        }
      >
        <ComplianceSection
          navigate={navigate}
          complianceState={complianceState}
          complianceScoreObj={complianceScoreObj}
          trendSource={getTrendSource(scoringDomain, complianceScoreObj, complianceHistory)}
          historyRecords={complianceHistory}
          hasData={hasComplianceData}
        />
      </ModuleSection>

      {/* ── CLOUD SECURITY ── */}
      <ModuleSection
        icon={Cloud} color="#4F46E5" soft="#E0E7FF"
        title="Cloud Security" subtitle="Misconfigurations & CSPM"
        tier={cloudScoreObj?.tier} trendSource={getTrendSource(scoringDomain, cloudScoreObj, cloudHistory)}
        onViewAll={() => navigate(`/company/cloud-security`)}
        statusBanner={
          <StatusBannerInline
            warn={(cloudScoreObj?.active_findings ?? 0) > 0 || !!cloudState?.scanData}
            okMsg="No cloud misconfigurations detected."
            warnMsg={cloudState?.scanData ? 'Misconfigurations detected across connected accounts.' : 'Connect a cloud account from the Cloud Security page to start scanning.'}
          />
        }
      >
        <CloudSecuritySection navigate={navigate} companyId={companyId} cloudState={cloudState} cloudRisk={cloudRisk} cloudScoreObj={cloudScoreObj} trendSource={getTrendSource(scoringDomain, cloudScoreObj, cloudHistory)} historyRecords={cloudHistory} />
      </ModuleSection>

      {/* ── BOTTOM: RECENT ALERTS + MODULE RISK OVERVIEW (TEMPORARILY HIDDEN) ──
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-2">
        <DashboardCard title="Recent Alerts" textLabel={`Live`}>...</DashboardCard>
        <ModuleRiskBarChart scores={scores} moduleScoreMap={moduleScoreMap} navigate={navigate} companyId={companyId} />
      </div>
      ── */}
    </MainContent>
  );
}

export default ResultsDashboard;



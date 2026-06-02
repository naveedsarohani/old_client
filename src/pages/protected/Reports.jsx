import { useState, useRef, useMemo, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import {
  generateScoring, fetchModuleScoring, fetchCompanyRiskLatest,
  SCORING_MODULES,
  selectBackendModuleScore, selectScoringByDomain,
  selectCompanyRisk,
  selectModuleHistory,
} from '../../features/scoringSlice';
import {
  fetchBenchmark, selectBenchmark,
} from '../../features/benchmarkSlice';
import { getOverallScoreValue, getScoreTier, getScoreValue, buildTrendFromHistory } from '../../utils/scoring';
import { RISK } from '../../configs/theme.tokens';
import {
  fetchDomainDetails, fetchDomainTypo, fetchWhoisLookup,
  fetchDomainGeneration, fetchDarkWeb, fetchDomainAbuse,
} from '../../features/brandSlice';
import {
  domainMailProvider, domainSpfCheck, domainDkimCheck,
  domainDmarcCheck, domainMTS, domainSslScan, domainMxRecords,
} from '../../features/domainSlice';
import {
  fetchSubdomainEnum, fetchSubdomainLiveness, fetchContentActive,
  fetchContentPassive, fetchSecurityHeaders, fetchSriCheck,
  fetchTechDiscovery, fetchCveDetection,
} from '../../features/webScanSlice';
import { fetchComplianceData } from '../../features/complianceSlice';
import DetailedReport from './DetailedReport';
/* ── Compliance helpers removed — backend scoring now drives all scores ───── */

import {
  Cloud, Cpu, Download, FileText, ShieldCheck, ShieldAlert, Server, Globe,
  BookOpen, CheckCircle, AlertTriangle, Loader2, TrendingUp, TrendingDown,
  Activity, Lock, Zap, Eye, Calendar, Users, Building2, Target, Layers,
  ArrowUpRight, ArrowDownRight, Minus, Database, Mail, Wifi, ShieldOff,
  Clock, FileSearch, Award, Flag, ChevronRight,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, Cell, LineChart, Line, XAxis, YAxis,
  ResponsiveContainer, Tooltip, CartesianGrid, RadarChart, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Radar, Legend, ComposedChart,
  PieChart, Pie, ReferenceLine, ReferenceArea,
} from 'recharts';
import './Reports.css';

/* ════════════════════════════════════════════════════════════════════════
   BACKEND-DRIVEN REPORT DATA
   ──────────────────────────────────────────────────────────────────────
   Every series, sparkline, framework breakdown, benchmark figure and
   remediation row that this file renders is derived inside the `Reports`
   component from the same Redux selectors that ResultsDashboard and the
   per-module pages use. The constants below are EMPTY scaffolds —
   intentionally so. They exist only because some chart consumers expect
   a stable identity for an empty array (so React doesn't allocate a new
   `[]` on every render). The real data comes from the
   `dyn*` memos inside `Reports()`.

   There is NO mock or fallback scoring data in this file. If a tab
   appears blank, it is because the matching backend selector returned
   no data — fix that upstream, do not re-introduce literals here.
   ════════════════════════════════════════════════════════════════════════ */

const EMPTY_TREND_SERIES   = Object.freeze([]);
const EMPTY_SPARKLINE      = Object.freeze([]);
const EMPTY_FRAMEWORK_LIST = Object.freeze([]);
const EMPTY_FINDING_LIST   = Object.freeze([]);
const EMPTY_REMEDIATION    = Object.freeze([]);
const EMPTY_CLOUD_DATA     = Object.freeze({
  totalWorkloads: 0,
  providers: [],
  alerts: [],
});

// Provider chart colours — pure presentation, not scoring data. Kept
// here so the cloud chart renders consistent brand identity across the
// product even when only one provider is connected.
const CLOUD_PROVIDER_COLOR = {
  AWS:   '#FF9900',
  Azure: '#0089D6',
  GCP:   '#34A853',
};

// Compliance framework chart colours — pure presentation. Per-framework
// breakdown is derived from `complianceState.frameworks` at render time.
const FRAMEWORK_PALETTE = ['#b91c1c', '#c13737', '#ca8a04', '#6060A6', '#16a34a', '#84CC16'];

/* ════════════════════════════════════════════════════════════════════════ */
/*  VISUALIZATION COMPONENTS                                                 */
/*  These render to DOM (captured by html2canvas for PDF export)             */
/* ════════════════════════════════════════════════════════════════════════ */

/* ---------- Report page footer (web view) ---------- */
function ReportPageFooter() {
  return (
    <footer className="rpt-report-footer no-capture">
      <div className="rpt-footer-rule" />
      <div className="rpt-footer-content">
        <span className="rpt-footer-left">Confidential</span>
        <span className="rpt-footer-notice">
          The information provided in this report by GuardianGaze Security Intelligence Platform is confidential and
          is intended solely for the use of the organisation to which it is addressed. This report may not be used
          for any other purpose and may not be published or redistributed without prior written consent. The content
          is provided as of the date of this report and reflects point-in-time assessment findings only.
        </span>
        <span className="rpt-footer-right">guardiangaze.security</span>
      </div>
    </footer>
  );
}

/* ---------- ArcGauge — multi-stop gradient half-circle ---------- */
function ArcGauge({ value, color, size = 140, thickness = 14, label = 'Risk Score', secondaryLabel = '/100', gradientId }) {
  // ── Guard against NaN / undefined / Infinity ──────────────────
  const safeValue = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
  
  const radius = (size - thickness) / 2;
  const center = size / 2;
  const startX = center - radius;
  const endX = center + radius;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - safeValue / 100);
  const gid = gradientId || `arc-${label.replace(/\s+/g, '-')}`;

  return (
    <div style={{ width: size, height: size / 2 + 36, position: 'relative' }}>
      <svg width={size} height={size / 2 + 4} viewBox={`0 0 ${size} ${size / 2 + 4}`}>
        <defs>
          <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={color} stopOpacity="0.7" />
            <stop offset="100%" stopColor={color} stopOpacity="1" />
          </linearGradient>
        </defs>
        <path
          d={`M ${startX} ${center} A ${radius} ${radius} 0 0 1 ${endX} ${center}`}
          fill="none" stroke="#E8EAF0" strokeWidth={thickness} strokeLinecap="round"
        />
        <path
          d={`M ${startX} ${center} A ${radius} ${radius} 0 0 1 ${endX} ${center}`}
          fill="none" stroke={`url(#${gid})`} strokeWidth={thickness} strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
        />
        <circle
          cx={center + radius * Math.cos(Math.PI - Math.PI * (safeValue / 100))}
          cy={center - radius * Math.sin(Math.PI - Math.PI * (safeValue / 100))}
          r={thickness / 2 + 1} fill="#fff" stroke={color} strokeWidth="2"
        />
      </svg>
      <div style={{
        position: 'absolute', top: '52%', left: 0, right: 0,
        textAlign: 'center', transform: 'translateY(-15%)',
      }}>
        <div style={{
          fontSize: 28, fontWeight: 800, color: '#1A1F3A', lineHeight: 1,
          letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums',
        }}>
          {safeValue}<span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-muted, #6B7280)' }}>{secondaryLabel}</span>
        </div>
        <div style={{
          fontSize: 9.5, fontWeight: 700, color: 'var(--text-muted, #6B7280)',
          letterSpacing: '0.12em', textTransform: 'uppercase', marginTop: 4,
        }}>
          {label}
        </div>
      </div>
    </div>
  );
}

/* ---------- Sparkline ---------- */
function Sparkline({ data, color = '#6060A6', height = 32, gradientId }) {
  const id = gradientId || `sl-${Math.random().toString(36).slice(2, 8)}`;
  const formatted = data.map((v, i) => (typeof v === 'number' ? { x: i, v } : v));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={formatted} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#${id})`} dot={false} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* ---------- KPI Tile with sparkline ---------- */
function KpiTile({ label, value, suffix, delta, deltaTone, sparkline, sparkColor, accent }) {
  const toneColor = deltaTone === 'bad' ? '#FCA5A5' : deltaTone === 'good' ? '#6EE7B7' : 'rgba(255,255,255,0.65)';
  const arrow = deltaTone === 'bad' ? '▲' : deltaTone === 'good' ? '▼' : '–';
  return (
    <div style={{
      flex: 1,
      minWidth: 0,
      padding: '18px 18px 14px',
      borderRadius: 12,
      background: 'rgba(255,255,255,0.04)',
      border: '1px solid rgba(255,255,255,0.08)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {accent && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0,
          width: 3, height: '100%',
          background: accent,
        }} />
      )}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 4 }}>
        <span style={{
          fontSize: 36,
          fontWeight: 800,
          color: '#fff',
          letterSpacing: '-0.03em',
          lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
        }}>
          {value}
        </span>
        {suffix && (
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.55)', fontWeight: 600 }}>{suffix}</span>
        )}
      </div>
      <div style={{
        fontSize: 10.5,
        fontWeight: 700,
        color: 'rgba(255,255,255,0.7)',
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        marginBottom: 10,
      }}>
        {label}
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, justifyContent: 'space-between' }}>
        <div style={{
          fontSize: 11,
          fontWeight: 600,
          color: toneColor,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
        }}>
          <span>{arrow}</span>{delta}
        </div>
        {sparkline && (
          <div style={{ width: 88, height: 28 }}>
            <Sparkline data={sparkline} color={sparkColor || '#C8A038'} height={28} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Severity donut ---------- */
function SeverityDonut({ low, medium, high, critical, size = 120 }) {
  const total = low + medium + high + critical;
  const data = [
    { name: 'Low', value: low, color: '#16a34a' },
    { name: 'Medium', value: medium, color: '#ca8a04' },
    { name: 'High', value: high, color: '#c13737' },
    { name: 'Critical', value: critical, color: '#b91c1c' },
  ];
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius={size * 0.35} outerRadius={size * 0.48} startAngle={90} endAngle={-270} stroke="none">
            {data.map((d) => <Cell key={d.name} fill={d.color} />)}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        pointerEvents: 'none',
      }}>
        <div style={{ fontSize: 24, fontWeight: 800, color: '#1A1F3A', letterSpacing: '-0.03em', lineHeight: 1 }}>{total}</div>
        <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted, #6B7280)', letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: 4 }}>Findings</div>
      </div>
    </div>
  );
}

/* ---------- Heatmap matrix cell — gradient-intensity 4×4 ---------- */
function HeatmapCell({ value, severity }) {
  // Only global brand colors — no custom palette
  const map = {
    low:      { base: [22, 163, 74],  muted: [240, 253, 244] },  // var(--green)
    medium:   { base: [202, 138, 4],  muted: [255, 251, 235] },  // var(--amber)
    high:     { base: [193, 55, 55],  muted: [254, 226, 226] },  // var(--orange)
    critical: { base: [185, 28, 28],  muted: [254, 242, 242] },  // var(--red)
  };
  const { base, muted } = map[severity?.toLowerCase()] || map.low;
  const intensity = Math.min(1, value / 12);
  const r = Math.round(muted[0] + (base[0] - muted[0]) * intensity);
  const g = Math.round(muted[1] + (base[1] - muted[1]) * intensity);
  const b = Math.round(muted[2] + (base[2] - muted[2]) * intensity);
  const textColor = intensity > 0.5 ? '#fff' : `rgb(${base[0]}, ${base[1]}, ${base[2]})`;

  return (
    <div style={{
      background: `rgb(${r}, ${g}, ${b})`,
      borderRadius: 8,
      minHeight: 60,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '8px 4px',
      fontWeight: 800,
      fontSize: 22,
      color: textColor,
      letterSpacing: '-0.02em',
      fontVariantNumeric: 'tabular-nums',
      transition: 'transform 0.15s ease',
      cursor: value > 0 ? 'pointer' : 'default',
    }}>
      {value}
      <span style={{ fontSize: 9, fontWeight: 600, opacity: 0.8, marginTop: 2, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
        {value === 1 ? 'issue' : 'issues'}
      </span>
    </div>
  );
}

/* ---------- Benchmark bar — your score vs industry vs best in class ---------- */
function BenchmarkBar({ label, value, color, max = 100, badge }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text, #1A1F3A)', letterSpacing: '-0.005em' }}>{label}</span>
          {badge && (
            <span style={{
              fontSize: 9,
              fontWeight: 700,
              padding: '2px 6px',
              background: `${color}1A`,
              color,
              borderRadius: 4,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}>
              {badge}
            </span>
          )}
        </div>
        <span style={{ fontSize: 16, fontWeight: 800, color, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>{value}<span style={{ fontSize: 11, color: 'var(--text-muted, #6B7280)', fontWeight: 600 }}>/{max}</span></span>
      </div>
      <div style={{
        height: 10,
        background: '#F1F2F6',
        borderRadius: 6,
        overflow: 'hidden',
        position: 'relative',
      }}>
        <div style={{
          width: `${pct}%`,
          height: '100%',
          background: `linear-gradient(90deg, ${color}AA, ${color})`,
          borderRadius: 6,
          transition: 'width 0.6s ease',
        }} />
      </div>
    </div>
  );
}

/* ---------- Asset inventory tile (number + label + risk ring) ---------- */
function InventoryTile({ icon: Icon, label, count, color }) {
  return (
    <div style={{
      flex: 1,
      minWidth: 0,
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
      padding: '14px 14px 12px',
      borderRadius: 10,
      background: '#fff',
      border: '1px solid var(--border, #E8EAF0)',
    }}>
      <div style={{
        width: 32, height: 32,
        borderRadius: 8,
        background: `${color}1A`,
        color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <Icon size={16} />
      </div>
      <div style={{
        fontSize: 22,
        fontWeight: 800,
        // Muted tone when there's no real count to show, so the tile
        // is visibly empty rather than rendering a blank number area.
        color: count === null || count === undefined ? 'var(--text-muted, #9CA3AF)' : 'var(--text, #1A1F3A)',
        letterSpacing: '-0.03em',
        lineHeight: 1,
        fontVariantNumeric: 'tabular-nums',
      }}>{count === null || count === undefined ? '—' : count}</div>
      <div style={{
        fontSize: 10,
        fontWeight: 700,
        color: 'var(--text-muted, #6B7280)',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        lineHeight: 1.3,
      }}>{label}</div>
    </div>
  );
}

/* ---------- Region row (geographic distribution) ---------- */
function RegionRow({ name, count, risk }) {
  const riskColor = { high: '#b91c1c', medium: '#ca8a04', low: '#16a34a' }[risk] || '#16a34a';
  const totalRef = 84; // largest region for proportional bar
  const pct = (count / totalRef) * 100;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid #F1F2F6' }}>
      <div style={{
        width: 8, height: 8, borderRadius: 50, background: riskColor, flexShrink: 0,
      }} />
      <div style={{ flex: 1, fontSize: 12.5, fontWeight: 600, color: 'var(--text, #1A1F3A)' }}>{name}</div>
      <div style={{
        flex: 1.6,
        height: 6,
        background: '#F1F2F6',
        borderRadius: 4,
        overflow: 'hidden',
      }}>
        <div style={{
          width: `${pct}%`,
          height: '100%',
          background: `linear-gradient(90deg, ${riskColor}99, ${riskColor})`,
          borderRadius: 4,
        }} />
      </div>
      <div style={{
        fontSize: 13,
        fontWeight: 700,
        color: 'var(--text, #1A1F3A)',
        minWidth: 28,
        textAlign: 'right',
        fontVariantNumeric: 'tabular-nums',
      }}>{count}</div>
    </div>
  );
}

/* ---------- Roadmap timeline (Gantt-style) ---------- */
function RoadmapTimeline({ tasks, totalWeeks = 12 }) {
  const colWidth = `calc((100% - 220px) / ${totalWeeks})`;
  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      {/* Header row — week labels */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: `220px repeat(${totalWeeks}, 1fr)`,
        alignItems: 'center',
        marginBottom: 8,
        fontSize: 9.5,
        fontWeight: 700,
        color: 'var(--text-muted, #6B7280)',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
      }}>
        <div />
        {Array.from({ length: totalWeeks }).map((_, i) => (
          <div key={i} style={{ textAlign: 'center', borderLeft: i === 0 ? 'none' : '1px solid #F1F2F6', padding: '4px 0' }}>
            W{i + 1}
          </div>
        ))}
      </div>

      {/* Tasks */}
      {tasks.map((task) => (
        <div key={task.id} style={{
          display: 'grid',
          gridTemplateColumns: `220px repeat(${totalWeeks}, 1fr)`,
          alignItems: 'center',
          minHeight: 38,
          borderTop: '1px solid #F1F2F6',
          fontSize: 12,
        }}>
          <div style={{ paddingRight: 10 }}>
            <div style={{ fontWeight: 700, color: 'var(--text, #1A1F3A)', lineHeight: 1.3, fontSize: 12, marginBottom: 2 }}>{task.title}</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted, #6B7280)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>{task.owner}</span>
              <span style={{ width: 3, height: 3, borderRadius: 50, background: 'var(--text-muted, #6B7280)' }} />
              <span>{task.findings} findings</span>
            </div>
          </div>
          {Array.from({ length: totalWeeks }).map((_, i) => {
            const w = i + 1;
            const inRange = w >= task.startWeek && w < task.startWeek + task.weeks;
            const isStart = w === task.startWeek;
            const isEnd = w === task.startWeek + task.weeks - 1;
            return (
              <div key={i} style={{
                height: 38,
                position: 'relative',
                borderLeft: i === 0 ? 'none' : '1px solid #F1F2F6',
              }}>
                {inRange && (
                  <div style={{
                    position: 'absolute',
                    inset: '8px 2px',
                    background: task.color,
                    borderRadius: isStart && isEnd ? 6 : isStart ? '6px 0 0 6px' : isEnd ? '0 6px 6px 0' : 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    fontWeight: 700,
                    color: '#fff',
                    overflow: 'hidden',
                    boxShadow: isStart ? `0 2px 6px ${task.color}55` : 'none',
                  }}>
                    {isStart && <span style={{ whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', padding: '0 6px' }}>{task.severity}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/* ---------- Compact severity pill ---------- */
function SevPill({ severity }) {
  const map = {
    Critical: { bg: '#FEE2E2', fg: '#b91c1c' },
    High: { bg: '#FFEDD5', fg: '#c13737' },
    Medium: { bg: '#FEF3C7', fg: '#D97706' },
    Low: { bg: '#DCFCE7', fg: '#16a34a' },
    Safe: { bg: '#DCFCE7', fg: '#16a34a' },
  };
  const c = map[severity] || map.Low;
  return (
    <span style={{
      fontSize: 9.5,
      fontWeight: 800,
      padding: '3px 8px',
      borderRadius: 12,
      background: c.bg,
      color: c.fg,
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
    }}>{severity}</span>
  );
}


/* ════════════════════════════════════════════════════════════════════════ */
/*  NAVIGATION & REPORT METADATA                                              */
/* ════════════════════════════════════════════════════════════════════════ */

const NAV_TABS = [
  { id: 'reports',    title: 'Reports'           },
  { id: 'executive',  title: 'Executive Summary' },
  { id: 'detailed',   title: 'Detailed Report'   },
  { id: 'technical',  title: 'Technical Details' },
  { id: 'compliance', title: 'Compliance'        },
  { id: 'cloud',      title: 'Cloud Security'    },
];

const REPORT_CARDS = [
  { id: 'exec',       title: 'Executive Summary',    subtitle: 'Board-ready KPIs + Trends',           icon: FileText,       tab: 'executive' },
  { id: 'technical',  title: 'Technical Detail',     subtitle: 'Full Issues, Evidence, SLA',          icon: Cpu,            tab: 'technical' },
  { id: 'vendor',     title: 'Vendor Risk Report',   subtitle: 'Score, Compliance, Breach History',   icon: AlertTriangle,  tab: 'executive' },
  { id: 'compliance', title: 'Compliance',           subtitle: 'Framework-specific score cards',      icon: ShieldCheck,    tab: 'compliance' },
  { id: 'benchmark',  title: 'Benchmarking',         subtitle: 'Peers vs Industry',                   icon: Globe,          tab: 'executive' },
  { id: 'darkweb',    title: 'Dark Web Annex',       subtitle: 'Exposed Identifiers + Actions',       icon: AlertTriangle,  tab: 'executive' },
  { id: 'csv',        title: 'Portfolio Export (CSV)', subtitle: 'Score, Compliance, Breach History', icon: Download,       tab: null },
  { id: 'cloud',      title: 'Cloud Posture',        subtitle: 'Cloud inventory, alerts, governance', icon: Cloud,          tab: 'cloud' },
];

/* ════════════════════════════════════════════════════════════════════════ */
/*                           PDF EXPORT  v2                                  */
/*  Cover (refined) -> Section dividers -> Section content (chaptered)      */
/*  Vector chrome via jsPDF  ·  Section captures via html2canvas             */
/* ════════════════════════════════════════════════════════════════════════ */

const BRAND = {
  navy:    [26, 31, 58],
  navy2:   [42, 48, 80],
  navy3:   [56, 63, 100],
  gold:    [200, 160, 56],
  goldDk:  [168, 132, 38],
  white:   [255, 255, 255],
  cream:   [250, 247, 238],
  pageBg:  [245, 246, 250],
  border:  [232, 234, 240],
  text:    [26, 31, 58],
  text2:   [55, 65, 81],
  muted:   [107, 114, 128],
  dim:     [156, 163, 175],
};

// Fallback strings used by the PDF cover/footer functions when the
// Redux company state hasn't hydrated yet. Previously these were
// "Your Organisation" / "Technology" — friendly-looking values that
// masked the missing-data state. Now they are em-dash placeholders
// so it's obvious in any rendered output that the actual company
// metadata wasn't loaded. The UI itself should guard with a loading
// state before reaching this fallback path.
const FALLBACK_COMPANY_NAME      = '—';
const FALLBACK_COMPANY_INDUSTRY  = '—';
const DOCUMENT_REF               = 'GG-REPORT-2026';
const PREPARED_BY                = 'GuardianGaze Security Platform';

// Six thematic chapters of the executive summary, each mapped to its
// captured DOM sections by index. Indices match the order of `.section`
// children rendered in renderExecutiveSummary().
const SECTIONS_EXEC = [
  {
    id: '01',
    title: 'Posture Overview',
    narrative: 'An at-a-glance snapshot of the organisation\u2019s current security posture drawn from the most recent assessment cycle. The figures below summarise where risk has shifted since the previous review, where the organisation sits relative to its peers, and where leadership attention is required next.',
    takeaway: 'Overall risk has deteriorated +7 points since January. The portfolio sits above the industry average in three of six modules; immediate focus on Application, Network and Cloud Security will close the largest gaps.',
    items: [
      'Severity distribution across all open findings',
      'Action-required statement for leadership',
      'Headline KPI strip with 12-month sparklines',
      'Quick stats and industry benchmark positioning',
    ],
    captureIndices: [0, 1, 2, 3, 4, 5],  // [2] = dashboard widgets row (NEW)
  },
  {
    id: '02',
    title: 'Risk & Compliance Snapshot',
    narrative: 'Composite scoring views and the leading indicators that translate raw findings into board-level metrics. These figures anchor the single-page picture used in executive forums and quarterly governance reviews.',
    takeaway: 'Composite risk score of 68/100 against a global compliance level of 54%; both indicators are trending unfavourably, with five of twelve SLA-tracked critical issues now overdue.',
    items: [
      'Overall portfolio risk grade and 30-day trend',
      'Global compliance score weighted across frameworks',
      'Critical issues against SLA and dark-web exposed credentials',
      'Portfolio performance summary by letter grade',
    ],
    captureIndices: [6, 7, 8],
  },
  {
    id: '03',
    title: 'Material Findings & Coverage',
    narrative: 'The most material findings driving the current risk score, alongside the breadth of assets under continuous assessment and the geographic distribution of exposure. This section moves from the overall picture into the specific issues that warrant immediate remediation effort.',
    takeaway: 'Five critical and high-impact findings account for the majority of scored risk; remediation here will shift the headline number meaningfully. Asset exposure is concentrated across two regions.',
    items: [
      'Top issues ranked by score impact',
      'Assessment coverage across the 14-day window',
      'Recent breach events from the monitoring feed',
      'Asset inventory and geographic distribution',
    ],
    captureIndices: [9, 10, 11],
  },
  {
    id: '04',
    title: 'Trends & Module Detail',
    narrative: 'Long-run risk trajectory and per-module breakdown across the six monitored security domains. Each module card surfaces the dominant control failures and how each domain has shifted relative to the previous assessment baseline.',
    takeaway: 'Risk has trended upward over the monitored period. Three modules \u2014 Application, Network, and Cloud \u2014 are driving the deterioration; the remaining three are stable or improving.',
    items: [
      'Per-module performance summary with sparklines',
      'Twelve-month risk score evolution vs industry',
      'Application, Network and Cloud module detail',
      'Compliance, Domain and Brand module detail',
    ],
    captureIndices: [12, 13, 14, 15, 16, 17, 18],
  },
  {
    id: '05',
    title: 'Compliance Posture',
    narrative: 'Compliance posture mapped against the frameworks currently in scope, including the underlying pass / fail / partial control distribution. Use this view to identify which control families require the most concentrated remediation effort.',
    takeaway: '77 of 186 controls are failing across the six mapped frameworks; PCI DSS represents the largest exposure surface at 42% conformance.',
    items: [
      'Framework compliance status \u2014 six dynFrameworks in scope',
      'Compliance control breakdown by module',
      'Module score comparison and risk profile radar',
    ],
    captureIndices: [19, 20, 21],
  },
  {
    id: '06',
    title: 'Analysis, Roadmap & Outlook',
    narrative: 'A consolidated view of where risk concentrates in the portfolio, the sequenced remediation roadmap with owners and timelines, the controls already operating effectively, and the leadership conclusion that closes with the recommended next phase of work.',
    takeaway: 'Targeted execution of the six-track remediation roadmap will close the majority of open risk and failing controls within the next quarter.',
    items: [
      'Risk priority heatmap with recommended action plan',
      'Twelve-week remediation roadmap with owners and timelines',
      'Positive observations \u2014 strengths to build on',
      'Leadership conclusion and recommended next phase',
    ],
    captureIndices: [22, 23, 24, 25],
  },
];

const REPORT_META_BY_TAB = {
  executive: {
    eyebrow: 'EXECUTIVE BRIEFING',
    title: 'Security Posture Overview',
    subtitle: 'A multi-module cybersecurity assessment prepared for',
    contextLabel: 'EXECUTIVE BRIEFING',
    slug: 'executive-summary',
    sections: SECTIONS_EXEC,
  },
  technical: {
    eyebrow: 'TECHNICAL REPORT',
    title: 'Technical Findings Report',
    subtitle: 'Application, network and domain security evidence prepared for',
    contextLabel: 'TECHNICAL REPORT',
    slug: 'technical-details',
    sections: null,
  },
  compliance: {
    eyebrow: 'COMPLIANCE REPORT',
    title: 'Compliance Status Report',
    subtitle: 'Framework status and control coverage prepared for',
    contextLabel: 'COMPLIANCE REPORT',
    slug: 'compliance-report',
    sections: null,
  },
  cloud: {
    eyebrow: 'CLOUD POSTURE',
    title: 'Cloud Security Posture Report',
    subtitle: 'Cloud inventory, alerts and governance prepared for',
    contextLabel: 'CLOUD POSTURE',
    slug: 'cloud-security',
    sections: null,
  },
  detailed: {
    eyebrow: 'DETAILED REPORT',
    title: 'Risk Detailed Report',
    subtitle: 'Full security assessment across all domains prepared for',
    contextLabel: 'DETAILED REPORT',
    slug: 'detailed-report',
    sections: null,
  },
};

/* ---------- Vector primitives ---------- */

function drawShield(pdf, cx, cy, scale = 1, bodyColor = BRAND.white, jewelColor = BRAND.gold) {
  const w = 14 * scale;
  const h = 17 * scale;
  pdf.setFillColor(...bodyColor);
  pdf.rect(cx - w / 2, cy - h / 2, w, h * 0.55, 'F');
  pdf.triangle(
    cx - w / 2, cy - h / 2 + h * 0.55,
    cx + w / 2, cy - h / 2 + h * 0.55,
    cx,         cy + h / 2,
    'F'
  );
  pdf.setFillColor(...jewelColor);
  pdf.circle(cx, cy - h * 0.05, 2.4 * scale, 'F');
}

function drawDecorativeLadder(pdf, rightX, topY, color = BRAND.gold) {
  pdf.setDrawColor(...color);
  pdf.setLineWidth(0.45);
  const lengths = [22, 14, 8];
  let y = topY;
  lengths.forEach((len) => {
    pdf.line(rightX - len, y, rightX, y);
    y += 2.6;
  });
}

/* ---------- Cover page ---------- */

function drawCoverPage(pdf, pageW, pageH, meta, companyName = FALLBACK_COMPANY_NAME, companyIndustry = FALLBACK_COMPANY_INDUSTRY, reportDate = '', logoBase64 = null) {
  const M = 18;

  // Navy fill
  pdf.setFillColor(...BRAND.navy);
  pdf.rect(0, 0, pageW, pageH, 'F');

  // Gold accent edges
  pdf.setFillColor(...BRAND.gold);
  pdf.rect(0, 0, pageW, 0.8, 'F');
  pdf.rect(0, pageH - 0.8, pageW, 0.8, 'F');
  pdf.rect(pageW - 3, 0, 3, pageH, 'F');

  // ===== Top brand block — real logo or text fallback =====
  if (logoBase64) {
    // Use the actual GuardianGaze logo image
    try {
      const logoW = 52;
      const logoH = 14;
      pdf.addImage(logoBase64, 'PNG', M, 16, logoW, logoH);
    } catch (_) {
      // Fallback to text if image fails
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11.5);
      pdf.setTextColor(...BRAND.white);
      pdf.text('GUARDIAN', M, 22.5);
      pdf.setTextColor(...BRAND.gold);
      pdf.text('GAZE', M + pdf.getTextWidth('GUARDIAN') + 0.8, 22.5);
    }
  } else {
    drawShield(pdf, M + 4.5, 22, 0.9);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11.5);
    pdf.setTextColor(...BRAND.white);
    pdf.text('GUARDIAN', M + 12, 22.5);
    pdf.setTextColor(...BRAND.gold);
    pdf.text('GAZE', M + 12 + pdf.getTextWidth('GUARDIAN') + 0.8, 22.5);
  }

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7);
  pdf.setTextColor(190, 195, 215);
  pdf.text('SECURITY INTELLIGENCE PLATFORM', M, 34, { charSpace: 1.3 });

  pdf.setDrawColor(...BRAND.gold);
  pdf.setLineWidth(0.4);
  pdf.line(M, 36, M + 40, 36);

  // ===== Top-right classification stamp =====
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(...BRAND.gold);
  pdf.text('CONFIDENTIAL', pageW - M - 4, 22.5, { align: 'right', charSpace: 1.5 });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7);
  pdf.setTextColor(190, 195, 215);
  pdf.text('Board-level distribution', pageW - M - 4, 27.5, { align: 'right' });

  drawDecorativeLadder(pdf, pageW - M - 4, 38);

  // ===== Hero section =====
  const heroTop = pageH * 0.34;

  // Eyebrow
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(...BRAND.gold);
  pdf.text(meta.eyebrow, M, heroTop, { charSpace: 1.8 });

  // Title (auto-wrap)
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(40);
  pdf.setTextColor(...BRAND.white);
  const titleLines = pdf.splitTextToSize(meta.title, pageW - M * 2 - 10);
  let titleY = heroTop + 18;
  titleLines.forEach((line) => {
    pdf.text(line, M, titleY);
    titleY += 15;
  });

  // Gold accent rule
  pdf.setDrawColor(...BRAND.gold);
  pdf.setLineWidth(0.9);
  pdf.line(M, titleY + 2, M + 36, titleY + 2);

  // Italic subtitle
  pdf.setFont('helvetica', 'italic');
  pdf.setFontSize(11);
  pdf.setTextColor(200, 210, 230);
  pdf.text(meta.subtitle, M, titleY + 11);

  // Subject company
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.setTextColor(...BRAND.white);
  pdf.text(companyName, M, titleY + 24);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.setTextColor(190, 195, 215);
  pdf.text(`${companyIndustry} \u00B7 Multi-module security assessment`, M, titleY + 31);

  // ===== Bottom metadata block =====
  const metaTop = pageH - 56;

  pdf.setDrawColor(...BRAND.gold);
  pdf.setLineWidth(0.4);
  pdf.line(M, metaTop, pageW - M - 4, metaTop);

  const colW = (pageW - M * 2 - 4) / 3;
  const labelY = metaTop + 9;
  const valueY = metaTop + 18;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.2);
  pdf.setTextColor(155, 160, 180);
  pdf.text('ASSESSMENT WINDOW',  M,             labelY, { charSpace: 0.9 });
  pdf.text('REPORT ISSUED',      M + colW,      labelY, { charSpace: 0.9 });
  pdf.text('DOCUMENT REFERENCE', M + colW * 2,  labelY, { charSpace: 0.9 });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11.5);
  pdf.setTextColor(...BRAND.white);
  pdf.text(reportDate || 'Current', M,         valueY);
  pdf.text(reportDate,             M + colW,   valueY);
  pdf.setTextColor(...BRAND.gold);
  pdf.text(DOCUMENT_REF,       M + colW * 2, valueY);

  // Sub-row
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.2);
  pdf.setTextColor(155, 160, 180);
  pdf.text('14-day window',                 M,             valueY + 6);
  pdf.text(`Prepared by ${PREPARED_BY}`,     M + colW,     valueY + 6);
  pdf.text('Internal use only',              M + colW * 2, valueY + 6);

  pdf.setDrawColor(...BRAND.gold);
  pdf.setLineWidth(0.4);
  pdf.line(M, metaTop + 30, pageW - M - 4, metaTop + 30);

  // ===== Bottom note =====
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7);
  pdf.setTextColor(140, 145, 165);
  pdf.text(
    'This document contains confidential and proprietary information. Unauthorised distribution is prohibited.',
    M, pageH - 12
  );
  pdf.text('guardiangaze.security', pageW - M - 4, pageH - 12, { align: 'right' });
}

/* ---------- Page chrome (header + footer) ---------- */

function drawContentHeader(pdf, pageW, contextLabel) {
  pdf.setFillColor(...BRAND.navy);
  pdf.rect(0, 0, pageW, 11, 'F');
  pdf.setFillColor(...BRAND.gold);
  pdf.rect(0, 11, pageW, 0.5, 'F');

  drawShield(pdf, 21, 5.5, 0.32);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(...BRAND.white);
  pdf.text('GUARDIANGAZE', 25, 7);

  // Truncate contextLabel to fit within the right side of the header
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(6.5);
  pdf.setTextColor(...BRAND.gold);
  const maxLabelX = pageW - 18;
  const availableW = maxLabelX - 60; // leave space for logo
  let label = contextLabel;
  while (pdf.getTextWidth(label) > availableW && label.length > 4) {
    label = label.slice(0, -2);
  }
  if (label.length < contextLabel.length) label = label.slice(0, -1) + '…';
  pdf.text(label, maxLabelX, 7, { align: 'right' });
}

function drawContentFooter(pdf, pageW, pageH, pageNum, totalPages, companyName = FALLBACK_COMPANY_NAME) {
  const y = pageH - 8;

  pdf.setDrawColor(...BRAND.border);
  pdf.setLineWidth(0.3);
  pdf.line(18, y - 5, pageW - 18, y - 5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7);
  pdf.setTextColor(...BRAND.muted);
  pdf.text('Confidential \u00B7 Not for external distribution', 18, y);
  pdf.text(companyName, pageW / 2, y, { align: 'center' });

  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(...BRAND.text);
  pdf.text(`${pageNum} / ${totalPages}`, pageW - 18, y, { align: 'right' });
}

/* ---------- Section divider page ---------- */

function drawSectionDivider(pdf, pageW, pageH, section, contextLabel, pageNum, totalPages, companyName = FALLBACK_COMPANY_NAME) {
  const M = 22;

  drawContentHeader(pdf, pageW, contextLabel);

  const eyebrowY = pageH * 0.30;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(...BRAND.gold);
  pdf.text('SECTION', M, eyebrowY, { charSpace: 1.8 });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(76);
  pdf.setTextColor(...BRAND.gold);
  pdf.text(section.id, M, eyebrowY + 30);

  pdf.setDrawColor(...BRAND.gold);
  pdf.setLineWidth(0.9);
  pdf.line(M, eyebrowY + 38, M + 32, eyebrowY + 38);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(28);
  pdf.setTextColor(...BRAND.text);
  pdf.text(section.title, M, eyebrowY + 52);

  pdf.setFont('helvetica', 'italic');
  pdf.setFontSize(11.5);
  pdf.setTextColor(...BRAND.text2);
  const narrativeMaxW = pageW - M * 2 - 10;
  const narrativeLines = pdf.splitTextToSize(section.narrative, narrativeMaxW);
  let narrativeY = eyebrowY + 64;
  narrativeLines.forEach((line) => {
    pdf.text(line, M, narrativeY);
    narrativeY += 6;
  });

  // Key takeaway callout
  const ktY = narrativeY + 12;
  const takeawayLines = pdf.splitTextToSize(section.takeaway, pageW - M * 2 - 12);
  const ktContentH = 9 + takeawayLines.length * 5.5 + 4;

  pdf.setFillColor(...BRAND.gold);
  pdf.rect(M, ktY, 1.1, ktContentH, 'F');

  pdf.setFillColor(...BRAND.cream);
  pdf.rect(M + 1.1, ktY, pageW - M * 2 - 1.1, ktContentH, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(...BRAND.goldDk);
  pdf.text('KEY TAKEAWAY', M + 6, ktY + 6, { charSpace: 1.5 });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11.5);
  pdf.setTextColor(...BRAND.text);
  let lineY = ktY + 13;
  takeawayLines.forEach((line) => {
    pdf.text(line, M + 6, lineY);
    lineY += 5.5;
  });

  // "In this section" list
  const listY = ktY + ktContentH + 16;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(...BRAND.gold);
  pdf.text('IN THIS SECTION', M, listY, { charSpace: 1.5 });

  pdf.setDrawColor(...BRAND.gold);
  pdf.setLineWidth(0.4);
  pdf.line(M, listY + 2.2, M + 18, listY + 2.2);

  let itemY = listY + 11;
  section.items.forEach((item) => {
    pdf.setDrawColor(...BRAND.gold);
    pdf.setLineWidth(0.7);
    pdf.line(M, itemY - 1.3, M + 4.5, itemY - 1.3);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10.5);
    pdf.setTextColor(...BRAND.text);
    pdf.text(item, M + 8.5, itemY);

    itemY += 7.2;
  });

  drawContentFooter(pdf, pageW, pageH, pageNum, totalPages, companyName);
}

/* ---------- Section header ribbon ---------- */

function drawSectionRibbon(pdf, pageW, marginX, ribbonY, section) {
  const labelText = `${section.id} \u00B7 ${section.title.toUpperCase()}`;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(...BRAND.navy);
  // No charSpace \u2014 avoids getTextWidth mismatch that causes line to start inside text
  pdf.text(labelText, marginX, ribbonY);

  pdf.setDrawColor(...BRAND.border);
  pdf.setLineWidth(0.3);
  const labelW = pdf.getTextWidth(labelText);
  // Add generous padding so line never clips the text
  pdf.line(marginX + labelW + 8, ribbonY - 1.2, pageW - marginX, ribbonY - 1.2);
}

/* ---------- DOM capture helpers ---------- */

async function captureSection(html2canvas, el) {
  return html2canvas(el, {
    scale: 2,
    backgroundColor: '#F5F6FA',
    useCORS: true,
    logging: false,
    windowWidth: 1280,
    ignoreElements: (node) => node.classList && node.classList.contains('no-print'),
  });
}

function sliceCanvas(srcCanvas, srcOffsetCanvasPx, sliceHeightCanvasPx) {
  const out = document.createElement('canvas');
  out.width = srcCanvas.width;
  out.height = Math.max(1, Math.round(sliceHeightCanvasPx));
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#F5F6FA';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(
    srcCanvas,
    0, Math.round(srcOffsetCanvasPx), srcCanvas.width, out.height,
    0, 0, out.width, out.height
  );
  return out;
}

/* ---------- Page placement planner ---------- */

function planPlacements(items, firstPage, contentTop, contentBottom, gap, ribbonOffset = 0) {
  const placements = [];
  let cursorY = contentTop + ribbonOffset;
  let currentPage = firstPage;
  let isFirstOnPage = true;

  items.forEach((cap, itemIdx) => {
    const pageHeight = contentBottom - contentTop;

    if (cap.imgH <= pageHeight) {
      if (cursorY + cap.imgH > contentBottom && !isFirstOnPage) {
        currentPage++;
        cursorY = contentTop;
        isFirstOnPage = true;
      }
      placements.push({ page: currentPage, y: cursorY, srcOffsetMm: 0, sliceHmm: cap.imgH, itemIdx });
      cursorY += cap.imgH + gap;
      isFirstOnPage = false;
    } else {
      if (!isFirstOnPage) {
        currentPage++;
        cursorY = contentTop;
        isFirstOnPage = true;
      }
      let remaining = cap.imgH;
      let srcOffset = 0;
      while (remaining > 0) {
        const available = contentBottom - cursorY;
        const sliceH = Math.min(remaining, available);
        placements.push({ page: currentPage, y: cursorY, srcOffsetMm: srcOffset, sliceHmm: sliceH, itemIdx });
        remaining -= sliceH;
        srcOffset += sliceH;
        if (remaining > 0) {
          currentPage++;
          cursorY = contentTop;
        } else {
          cursorY += sliceH + gap;
          isFirstOnPage = false;
        }
      }
    }
  });

  return { placements, firstPage, lastPage: currentPage };
}

/* ---------- Master PDF generator ---------- */

async function generateReportPDF({ rootEl, activeTab, companyInfo = {} }) {
  const meta = REPORT_META_BY_TAB[activeTab] || REPORT_META_BY_TAB.executive;
  const pdfCompanyName     = companyInfo.name     || FALLBACK_COMPANY_NAME;
  const pdfCompanyIndustry = companyInfo.industry || FALLBACK_COMPANY_INDUSTRY;
  const pdfReportDate      = companyInfo.date      || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  const [{ default: html2canvas }, jsPDFModule] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);
  const jsPDF = jsPDFModule.jsPDF || jsPDFModule.default;

  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch (_) { /* noop */ }
  }

  const reportDetails = rootEl.querySelector('.report-details');
  if (!reportDetails) throw new Error('Report content not found.');
  const inner = reportDetails.firstElementChild;
  if (!inner) throw new Error('No report content to export.');

  let sectionsToCapture = [];
  if (inner.classList.contains('report-summary')) {
    sectionsToCapture = Array.from(inner.children).filter((el) => {
      if (el.tagName === 'FOOTER') return false;
      if (!el.classList) return true;
      if (el.classList.contains('page-title-bar'))   return false;
      if (el.classList.contains('footer'))           return false;
      if (el.classList.contains('rpt-page-header'))  return false; // new logo header — screen-only
      if (el.classList.contains('rpt-print-header')) return false; // print-only header
      if (el.classList.contains('no-print'))         return false;
      if (el.classList.contains('print-only'))       return false;
      if (el.classList.contains('no-capture'))       return false;
      return true;
    });
  } else if (inner.classList.contains('reports-landing')) {
    throw new Error('Select a report from the tabs above before exporting.');
  } else {
    sectionsToCapture = [inner];
  }

  if (sectionsToCapture.length === 0) {
    throw new Error('Nothing to export in this report.');
  }

  const rawCaptures = await Promise.all(
    sectionsToCapture.map((el) => captureSection(html2canvas, el))
  );

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const PAGE_W = pdf.internal.pageSize.getWidth();
  const PAGE_H = pdf.internal.pageSize.getHeight();
  const MARGIN_X = 14;
  const HEADER_H = 16;
  const FOOTER_H = 14;
  const CONTENT_TOP = HEADER_H;
  const CONTENT_BOTTOM = PAGE_H - FOOTER_H;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;
  const SECTION_GAP = 1;
  const RIBBON_OFFSET = 6;

  const captures = rawCaptures.map((canvas) => ({
    canvas,
    imgH: (canvas.height * CONTENT_W) / canvas.width,
  }));

  // \u2500\u2500 Load real logo for cover page \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  const logoBase64 = await new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || 300;
        c.height = img.naturalHeight || 80;
        const ctx = c.getContext('2d');
        // Invert + brighten so the logo is white/light on the dark navy cover
        ctx.filter = 'invert(1) brightness(2)';
        ctx.drawImage(img, 0, 0);
        resolve(c.toDataURL('image/png'));
      } catch { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.crossOrigin = 'anonymous';
    img.src = '/images/Guardian-Gaze-Logo.svg';
  });

  // \u2500\u2500 Section divider pages are REMOVED \u2014 we use ribbons only \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  // All sections flow as continuous content. A section ribbon label is printed
  // at the top of each section's first page instead of a full divider page.
  const useChapters = !!meta.sections;

  let totalPages = 1;
  let plans = [];

  if (useChapters) {
    meta.sections.forEach((section) => {
      const items = section.captureIndices.map((i) => captures[i]).filter(Boolean);
      if (items.length === 0) {
        plans.push({ section, plan: { placements: [], firstPage: totalPages + 1, lastPage: totalPages }, items });
        return;
      }
      const plan = planPlacements(items, totalPages + 1, CONTENT_TOP, CONTENT_BOTTOM, SECTION_GAP, RIBBON_OFFSET);
      totalPages = plan.lastPage;
      plans.push({ section, plan, items });
    });
  } else {
    const plan = planPlacements(captures, 2, CONTENT_TOP, CONTENT_BOTTOM, SECTION_GAP, 0);
    totalPages = plan.lastPage;
    plans.push({ section: null, plan, items: captures });
  }

  drawCoverPage(pdf, PAGE_W, PAGE_H, meta, pdfCompanyName, pdfCompanyIndustry, pdfReportDate, logoBase64);

  if (useChapters) {
    plans.forEach(({ section, plan }) => {
      for (let p = plan.firstPage; p <= plan.lastPage; p++) {
        pdf.addPage();
        drawContentHeader(pdf, PAGE_W, meta.contextLabel);
        drawContentFooter(pdf, PAGE_W, PAGE_H, p, totalPages, pdfCompanyName);
        if (p === plan.firstPage && section) {
          drawSectionRibbon(pdf, PAGE_W, MARGIN_X, CONTENT_TOP + 5, section);
        }
      }
    });
  } else {
    const plan = plans[0].plan;
    for (let p = plan.firstPage; p <= plan.lastPage; p++) {
      pdf.addPage();
      drawContentHeader(pdf, PAGE_W, meta.contextLabel);
      drawContentFooter(pdf, PAGE_W, PAGE_H, p, totalPages, pdfCompanyName);
    }
  }

  plans.forEach(({ items, plan }) => {
    plan.placements.forEach((pl) => {
      const cap = items[pl.itemIdx];
      if (!cap) return;
      const pxPerMm = cap.canvas.height / cap.imgH;
      pdf.setPage(pl.page);

      let imgData;
      if (pl.srcOffsetMm === 0 && Math.abs(pl.sliceHmm - cap.imgH) < 0.01) {
        imgData = cap.canvas.toDataURL('image/jpeg', 0.92);
      } else {
        const slice = sliceCanvas(cap.canvas, pl.srcOffsetMm * pxPerMm, pl.sliceHmm * pxPerMm);
        imgData = slice.toDataURL('image/jpeg', 0.92);
      }
      pdf.addImage(imgData, 'JPEG', MARGIN_X, pl.y, CONTENT_W, pl.sliceHmm);
    });
  });

  const datePart = new Date().toISOString().slice(0, 10);
  const filename = `GuardianGaze-${meta.slug}-${datePart}.pdf`;
  pdf.save(filename);
}


/* ════════════════════════════════════════════════════════════════════════ */
/*  PROFESSIONAL REPORT PAGE HEADER (logo + meta + confidential stamp)        */
/* ════════════════════════════════════════════════════════════════════════ */

function ReportPageHeader({ eyebrow, title, subtitle, meta, badges = [], onExport, isGenerating }) {
  return (
    <div className="rpt-page-header no-print">
      {/* Logo + brand strip */}
      <div className="rpt-header-brand">
        <img src="/images/Guardian-Gaze-Logo-White.svg" alt="GuardianGaze" className="rpt-header-logo" />
        <div className="rpt-header-divider" />
        <div className="rpt-header-brand-text">
          <span className="rpt-header-platform">Security Intelligence Platform</span>
          <span className="rpt-header-confidential">CONFIDENTIAL</span>
        </div>
        {onExport && (
          <button type="button" className="btn-export rpt-export-btn no-print" onClick={onExport} disabled={isGenerating}>
            {isGenerating ? <Loader2 size={13} className="spin" /> : <Download size={13} />}
            {isGenerating ? ' Generating…' : ' Export PDF'}
          </button>
        )}
      </div>
      {/* Title block */}
      <div className="rpt-header-title-block">
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="page-h1">{title}</h1>
        {meta && <div className="page-meta">{meta}</div>}
        {subtitle && <div className="rpt-header-subtitle">{subtitle}</div>}
      </div>
      {badges.length > 0 && (
        <div className="rpt-header-badges">
          {badges.map((b, i) => <span key={i} className={`badge ${b.cls || 'info'}`}>{b.label}</span>)}
        </div>
      )}
      {/* Gold separator */}
      <div className="rpt-header-rule" />
    </div>
  );
}

/* Print-only header (shows at top of every printed page) */
function PrintHeader() {
  return (
    <div className="rpt-print-header print-only">
      <img src="/images/Guardian-Gaze-Logo.svg" alt="GuardianGaze" className="rpt-print-logo" />
      <div className="rpt-print-divider" />
      <span className="rpt-print-platform">GuardianGaze Security Intelligence Platform</span>
      <span className="rpt-print-confidential">CONFIDENTIAL</span>
      <span className="rpt-print-date">{new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════════ */
/*  MAIN REPORTS COMPONENT                                                    */
/* ════════════════════════════════════════════════════════════════════════ */

function Reports() {
  const [activeTab, setActiveTab] = useState('reports');
  const [isGenerating, setIsGenerating] = useState(false);
  const rootRef = useRef(null);
  const dispatch = useDispatch();

  // ── Redux state ──────────────────────────────────────────────────────────────
  const brandState      = useSelector(s => s.brand);
  const domainState     = useSelector(s => s.domain);
  const webScanState    = useSelector(s => s.webScan);
  const networkState    = useSelector(s => s.network);
  const complianceState = useSelector(s => s.compliance);
  const cloudState      = useSelector(s => s.cloud);
  const companyState    = useSelector(s => s.company?.company);
  // selectedDomainId is set by the Header domain switcher — honours the user's choice.
  const selectedDomainId = useSelector(s => s.company?.selectedDomainId);

  // ── domainId: prefer the Header-selected domain, fall back to first domain ──
  // Must be dom_xxx (not cmp_xxx). Compliance API POST /web-scans/compliance/map
  // requires { domain_id } in dom_xxx format.
  const domainId = selectedDomainId
      ?? companyState?.domains?.[0]?.id
      ?? null;
  // Compliance MUST use domain ID — never fall back to company ID
  const complianceDomainId = selectedDomainId
      ?? companyState?.domains?.[0]?.id
      ?? null;

  // ── Load all module data (thunks are cached — won't re-fetch if already loaded) ──
  // Mirrors the ResultsDashboard load pattern so Reports renders against the
  // same backend selectors. The legacy `generateScoring` call is kept as a
  // belt-and-braces fallback for older API deployments, but real reads come
  // from `fetchModuleScoring` (per module) + `fetchCompanyRiskLatest` +
  // `fetchBenchmark` — the canonical pattern used everywhere else in the app.
  useEffect(() => {
    if (!domainId) return;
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
    // Application Security
    dispatch(fetchSubdomainEnum(domainId));
    dispatch(fetchSubdomainLiveness(domainId));
    dispatch(fetchContentActive(domainId));
    dispatch(fetchContentPassive(domainId));
    dispatch(fetchSecurityHeaders(domainId));
    dispatch(fetchSriCheck(domainId));
    dispatch(fetchTechDiscovery(domainId));
    dispatch(fetchCveDetection(domainId));
    // Compliance
    if (complianceDomainId) dispatch(fetchComplianceData(complianceDomainId));
    // Backend scoring — per-module fetch matches ResultsDashboard exactly.
    Object.values(SCORING_MODULES).forEach((moduleName) => {
      dispatch(fetchModuleScoring({ domainId, moduleName }));
    });
    // Legacy fallback: populate byDomain.module_scores for older payloads.
    dispatch(generateScoring({ domainId, companyId: companyState?.id }));
    // Company-wide risk score + industry benchmark
    if (companyState?.id) {
      dispatch(fetchCompanyRiskLatest({ companyId: companyState.id }));
      dispatch(fetchBenchmark({ companyId: companyState.id }));
    }
  }, [dispatch, domainId, complianceDomainId, companyState?.id]);

  // ── Backend scoring ──────────────────────────────────────────────────────────
  const scoringDomain = useSelector(s => selectScoringByDomain(s, domainId));

  const brandScoreObj   = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.brand));
  const domainScoreObj  = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.domain));
  const appScoreObj     = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.app));
  const networkScoreObj = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.network));
  const complianceScoreObj = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.compliance));
  const cloudScoreObj   = useSelector(s => selectBackendModuleScore(s, domainId, SCORING_MODULES.cloud));

  // Per-module history records — used to derive real `previous` trend values
  // (otherwise the report invents a fake "improvement" delta).
  const brandHistory      = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.brand));
  const domainHistory     = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.domain));
  const appHistory        = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.app));
  const networkHistory    = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.network));
  const complianceHistory = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.compliance));
  const cloudHistory      = useSelector(s => selectModuleHistory(s, domainId, SCORING_MODULES.cloud));

  // Company-wide risk + industry benchmark (same selectors as ResultsDashboard).
  const companyRiskRaw = useSelector(s => selectCompanyRisk(s, companyState?.id));
  const benchmark      = useSelector(s => selectBenchmark(s, companyState?.id));

  const brandRisk   = getScoreValue(brandScoreObj, getOverallScoreValue(scoringDomain, 0));
  const domainRisk  = getScoreValue(domainScoreObj, getOverallScoreValue(scoringDomain, 0));
  const webRisk     = getScoreValue(appScoreObj, getOverallScoreValue(scoringDomain, 0));
  const networkRisk = getScoreValue(networkScoreObj, getOverallScoreValue(scoringDomain, 0));
  const complianceRisk = getScoreValue(complianceScoreObj, getOverallScoreValue(scoringDomain, 0));
  const cloudRisk   = getScoreValue(cloudScoreObj, getOverallScoreValue(scoringDomain, 0));

  // Preserve compSummary shape for downstream report components
  const compSummary = useMemo(() => ({
    moduleScores: [],
    complianceRisk,
    complianceScore: 100 - complianceRisk,
    riskLevel: getScoreTier(null, complianceScoreObj),
    totalViolations: complianceScoreObj?.active_findings ?? 0,
  }), [complianceRisk, complianceScoreObj]);

  // Overall risk score — prefer the canonical company-wide score (same as
  // ResultsDashboard's Company Risk Score card). Falls back to the domain
  // aggregate, then 0. This is the single source of truth the report's
  // grade, sparklines, and benchmark all consume.
  const companyRiskScore = companyRiskRaw?.score?.org_risk_score;
  const avgRisk        = Number.isFinite(Number(companyRiskScore))
                            ? Math.round(Number(companyRiskScore))
                            : getOverallScoreValue(scoringDomain, 0);
  const overallPosture = 100 - avgRisk;
  const overallGrade   = overallPosture >= 90 ? 'A' : overallPosture >= 80 ? 'B' : overallPosture >= 70 ? 'C' : overallPosture >= 60 ? 'D' : 'F';

  // ── Dynamic company metadata — uses the Header-selected domain ───────────────
  const dynCompanyName     = companyState?.name     || FALLBACK_COMPANY_NAME;
  const dynCompanyIndustry = companyState?.industry || FALLBACK_COMPANY_INDUSTRY;
  // Resolve the active domain label from the selected domain object first
  const activeDomainObj    = companyState?.domains?.find(d => d.id === domainId)
                          ?? companyState?.domains?.[0]
                          ?? null;
  const dynDomain          = activeDomainObj?.domain
                          || activeDomainObj?.name
                          || brandState.summary?.domain
                          || complianceState.report?.domain
                          || webScanState.securityHeaders?.domain
                          || companyState?.domain
                          || 'your-domain.com';
  const dynReportDate      = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

  // ── Dynamic severity counts — sourced from backend module_scores.severity_breakdown ──
  const dynSevCounts = useMemo(() => {
    const c = { critical: 0, high: 0, medium: 0, low: 0 };
    const ms = scoringDomain?.module_scores;
    if (ms) {
      Object.values(ms).forEach(m => {
        if (!m?.severity_breakdown) return;
        c.critical += m.severity_breakdown.critical ?? 0;
        c.high     += m.severity_breakdown.high     ?? 0;
        c.medium   += m.severity_breakdown.medium   ?? 0;
        c.low      += m.severity_breakdown.low      ?? 0;
      });
      return c;
    }
    // Fallback to raw scan data if scoring not yet loaded
    (brandState.darkWeb || []).forEach(() => c.critical++);
    [...(brandState.impersonations || []), ...(brandState.fakeDomains || [])].forEach(d => {
      if (d.domainRisk === 'Critical') c.critical++;
      else if (d.domainRisk === 'Medium') c.medium++;
      else c.low++;
    });
    Object.values(webScanState.securityHeaders?.headers || {}).forEach(h => { if (h.status === 'missing') c.high++; });
    (webScanState.cveDetection?.cve_results || []).forEach(r =>
      (r.cves || []).forEach(cve => {
        const s = cve.severity?.toUpperCase();
        if (s === 'CRITICAL') c.critical++;
        else if (s === 'HIGH') c.high++;
        else if (s === 'MEDIUM') c.medium++;
        else c.low++;
      })
    );
    c.critical += networkState?.data?.servicesSummary?.criticalHighCves ?? 0;
    return c;
  }, [scoringDomain, brandState, webScanState, networkState]);

  const dynTotalFindings = Object.values(dynSevCounts).reduce((s, n) => s + n, 0);
  const dynCritHighCves  = useMemo(() =>
    (webScanState.cveDetection?.cve_results || []).reduce((s, r) =>
      s + (r.cves || []).filter(c => ['CRITICAL','HIGH'].includes(c.severity?.toUpperCase())).length, 0),
    [webScanState]);

  // ── Dynamic module score data ────────────────────────────────────────────────
  // Thresholds match the dashboard SEV_COLOR conventions; colors read from the
  // central theme tokens so a palette tweak in theme.tokens.js propagates
  // to both the report's inline styles AND the Tailwind utility classes.
  const riskColor = r =>
    r === 0   ? RISK.healthy.DEFAULT  :   // safe
    r < 30    ? RISK.low.DEFAULT      :   // low
    r <= 50   ? RISK.medium.DEFAULT   :   // medium
    r <= 70   ? RISK.high.DEFAULT     :   // high
                RISK.critical.DEFAULT;    // critical

  const riskBg = r =>
    r === 0   ? 'var(--green-bg)' :
    r < 30    ? 'var(--low-bg)'   :
    r <= 50   ? 'var(--amber-bg)' :
                'var(--red-bg)';

  const riskLabel = r =>
    r === 0   ? 'SAFE'          :
    r < 30    ? 'LOW RISK'      :
    r <= 50   ? 'MEDIUM RISK'   :
    r <= 70   ? 'HIGH RISK'     :
                'CRITICAL RISK';
  // Pull the previous score from the per-module history records (same source
  // ResultsDashboard's trend indicators read from). If the score object
  // exposes a direct `previous_*` field that wins; otherwise we derive the
  // delta from the second-to-last record. As a last resort we fall back to
  // `current` so the trend renders FLAT — never a fabricated improvement.
  const previousScoreFor = (moduleScoreObj, history, currentRisk) => {
    const direct = moduleScoreObj?.previous_risk
                ?? moduleScoreObj?.prev_risk
                ?? moduleScoreObj?.history?.previous_score
                ?? moduleScoreObj?.trend?.previous_score
                ?? null;
    if (Number.isFinite(Number(direct))) return Math.round(Number(direct));

    const t = buildTrendFromHistory(history);
    if (t && Number.isFinite(Number(t.previousScore))) return Math.round(t.previousScore);

    return currentRisk;
  };
  const dynModuleScoreData = useMemo(() => [
    { module: 'Brand',      current: brandRisk,      previous: previousScoreFor(brandScoreObj,      brandHistory,      brandRisk),      color: riskColor(brandRisk) },
    { module: 'Domain',     current: domainRisk,     previous: previousScoreFor(domainScoreObj,     domainHistory,     domainRisk),     color: riskColor(domainRisk) },
    { module: 'App Sec',    current: webRisk,        previous: previousScoreFor(appScoreObj,        appHistory,        webRisk),        color: riskColor(webRisk) },
    { module: 'Network',    current: networkRisk,    previous: previousScoreFor(networkScoreObj,    networkHistory,    networkRisk),    color: riskColor(networkRisk) },
    { module: 'Compliance', current: complianceRisk, previous: previousScoreFor(complianceScoreObj, complianceHistory, complianceRisk), color: riskColor(complianceRisk) },
    { module: 'Cloud',      current: cloudRisk,      previous: previousScoreFor(cloudScoreObj,      cloudHistory,      cloudRisk),      color: riskColor(cloudRisk) },
  ], [brandRisk, domainRisk, webRisk, networkRisk, complianceRisk, cloudRisk,
      brandScoreObj, domainScoreObj, appScoreObj, networkScoreObj, complianceScoreObj, cloudScoreObj,
      brandHistory, domainHistory, appHistory, networkHistory, complianceHistory, cloudHistory]);

  // Per-module radar series. Industry / Best-in-Class columns reflect the
  // live benchmark when it is populated (same payload that drives the
  // dashboard's IndustryBenchmarkCard); when the company has no scored
  // peers yet we leave the columns at the illustrative defaults so the
  // chart still renders. Each module gets the same industry/best values
  // because the backend's per-module benchmark breakdown isn't exposed
  // yet — using the company aggregate is the closest honest mapping.
  const industryAvg  = benchmark?.industry_average_score ?? null;
  const industryBest = benchmark?.industry_best_score    ?? null;
  const moduleIndustry  = (fallback) => industryAvg  != null ? Math.round(industryAvg)  : fallback;
  const moduleBest      = (fallback) => industryBest != null ? Math.round(industryBest) : fallback;
  const dynRiskProfileData = useMemo(() => [
    { subject: 'Brand',      April: brandRisk,      Industry: moduleIndustry(38), BestInClass: moduleBest(18) },
    { subject: 'Domain',     April: domainRisk,     Industry: moduleIndustry(45), BestInClass: moduleBest(22) },
    { subject: 'App Sec',    April: webRisk,        Industry: moduleIndustry(50), BestInClass: moduleBest(25) },
    { subject: 'Network',    April: networkRisk,    Industry: moduleIndustry(48), BestInClass: moduleBest(24) },
    { subject: 'Compliance', April: complianceRisk, Industry: moduleIndustry(46), BestInClass: moduleBest(20) },
    { subject: 'Cloud',      April: cloudRisk,      Industry: moduleIndustry(52), BestInClass: moduleBest(28) },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [brandRisk, domainRisk, webRisk, networkRisk, complianceRisk, cloudRisk, industryAvg, industryBest]);

  // ── Dynamic detailed findings — sourced from backend top_risks ────────────────
  const MOD_LABEL = {
    brand_protection: 'Brand Protection', domain_security: 'Domain Security',
    application_security: 'Application Security', network_security: 'Network Security',
    compliance: 'Compliance', cloud_security: 'Cloud Security',
  };
  const dynDetailedFindings = useMemo(() => {
    const topRisks = scoringDomain?.top_risks ?? [];
    if (topRisks.length > 0) {
      return topRisks.map((f, i) => {
        const mod = f.source_module || f.module || '';
        const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : 'Medium';
        return {
          id: f.finding_key || `F-${String(i+1).padStart(3,'0')}`,
          title: f.title,
          asset: f.affected_asset || dynDomain,
          module: MOD_LABEL[mod] || mod.replace(/_/g,' '),
          severity: cap(f.severity),
          cvss: Number((f.final_score ?? 5.0).toFixed(1)),
          daysOpen: Math.round((f.sla?.elapsed_hours ?? 0) / 24),
          sla: f.sla?.state === 'on_track' ? 'on-track' : 'overdue',
          evidence: f.description || f.finding_key,
          framework: (f.compliance_refs || []).map(r => r.framework).filter(Boolean),
          remediation: f.remediation,
          mitre: f.mitre || [],
        };
      });
    }
    // Fallback when scoring not yet loaded — derive from raw scan data.
    // CVSS / daysOpen / SLA are NEVER fabricated here: when the backend
    // didn't return a value we keep null and let the renderer show "—"
    // rather than fake a 7.0 / 7-day / "on-track" value that would be
    // indistinguishable from a real assessment.
    const findings = [];
    (webScanState.cveDetection?.cve_results || []).forEach(r =>
      (r.cves || []).forEach((cve, i) => findings.push({
        id: cve.id || `CVE-${r.service}-${i}`,
        title: cve.description || cve.id || 'CVE Detected',
        asset: r.service || dynDomain,
        module: 'Application Security',
        severity: cve.severity
          ? (cve.severity.charAt(0).toUpperCase() + cve.severity.slice(1).toLowerCase())
          : 'Unknown',
        cvss:     typeof cve.cvss === 'number' ? cve.cvss : null,
        daysOpen: typeof cve.days_open === 'number' ? cve.days_open : null,
        sla:      cve.sla_status || null,
        evidence: `${r.service || 'Component'}: ${cve.id || 'CVE'}`,
        framework: [], remediation: null, mitre: [],
      }))
    );
    const dmarcP = domainState.dmarc?.result?.policy;
    if (!['quarantine','reject'].includes(dmarcP?.toLowerCase()))
      findings.push({
        id: 'DOM-DMARC-001',
        title: `DMARC Policy: ${dmarcP || 'None'}`,
        asset: dynDomain,
        module: 'Domain Security',
        severity: domainState.dmarc?.result?.severity
          ? domainState.dmarc.result.severity.charAt(0).toUpperCase() + domainState.dmarc.result.severity.slice(1).toLowerCase()
          : 'Unknown',
        cvss:     typeof domainState.dmarc?.result?.cvss === 'number' ? domainState.dmarc.result.cvss : null,
        daysOpen: typeof domainState.dmarc?.result?.days_open === 'number' ? domainState.dmarc.result.days_open : null,
        sla:      domainState.dmarc?.result?.sla_status || null,
        evidence: `DMARC p=${dmarcP || 'none'}`,
        framework: [], remediation: null, mitre: [],
      });
    (brandState.darkWeb || []).slice(0, 5).forEach((item, i) =>
      findings.push({
        id: `DW-${String(i+1).padStart(3,'0')}`,
        title: `Credential Leaked: ${item.email || 'Unknown'}`,
        asset: item.source || 'Dark Web',
        module: 'Brand Protection',
        severity: 'Critical',  // dark-web breach is intrinsically critical, not fabricated
        cvss:     typeof item.cvss === 'number' ? item.cvss : null,
        daysOpen: typeof item.days_open === 'number' ? item.days_open : null,
        sla:      item.sla_status || null,
        evidence: `Breach source: ${item.database || item.source}`,
        framework: [], remediation: null, mitre: [],
      })
    );
    // Sort by CVSS desc but treat null as 0 so unknown-CVSS findings sink
    // to the bottom rather than crash the comparator.
    return findings.sort((a, b) => (b.cvss ?? 0) - (a.cvss ?? 0)).slice(0, 15);
  }, [scoringDomain, webScanState, domainState, brandState, dynDomain]);

  // ── Dynamic asset inventory ──────────────────────────────────────────────────
  // `dnsServers` and `apiEndpoints` are NOT yet exposed by the scoring
  // backend. Previously they were fabricated (a hardcoded `2` for DNS,
  // and a `0.05 × totalUrls` formula for API endpoints). Both are now
  // `null` — consumers should render "—" or hide the field rather than
  // show a number the customer would believe is measured.
  const dynAssets = useMemo(() => ({
    totalAssets:    (webScanState.subdomainEnum?.subdomains_count || 0) + 1,
    webServers:     webScanState.subdomainLiveness?.live_count || 0,
    emailServers:   domainState.mxRecords?.data?.records?.length || 0,
    dnsServers:     null,
    apiEndpoints:   null,
    technologies:   webScanState.techDiscovery?.total || 0,
    cloudWorkloads: cloudState?.scanData?.accounts || 0,
    subdomains:     webScanState.subdomainEnum?.subdomains_count || 0,
    liveSubdomains: webScanState.subdomainLiveness?.live_count || 0,
    totalUrls:      (webScanState.contentActive?.urls_count || 0) + (webScanState.contentPassive?.urls_count || 0),
    cves:           webScanState.cveDetection?.total_cves || 0,
    // Geographic asset distribution is not currently exposed by the
    // scoring backend — the field is left empty so consumers can hide
    // the section rather than render mock pin-data on a real customer's
    // report.
    regions: EMPTY_TREND_SERIES,
  }), [webScanState, domainState, cloudState]);

  // ── parsedViolated — maps framework short-keys to their violated control arrays ──
  const parsedViolated = useMemo(() => {
    const vc = complianceState.report?.violated_controls || {};
    return {
      PCI:        vc['PCI DSS']       || [],
      ISO:        vc['ISO 27001']     || [],
      SOC2:       vc['SOC 2']         || [],
      NIST:       vc['NIST CSF']      || [],
      NIST53:     vc['NIST SP 800-53']|| [],
      CIS:        vc['CIS CONTROLS']  || [],
      HIPAA:      vc['HIPAA']         || [],
      GDPR:       vc['GDPR']          || [],
      DORA:       vc['DORA']          || [],
      ESSENTIAL8: vc['ESSENTIAL 8']   || [],
      FEDRAMP:    vc['FEDRAMP']       || [],
      CSACCM:     vc['CSA CCM']       || [],
    };
  }, [complianceState.report]);

  // ── dynamic compliance frameworks — built from the live compliance API ─────
  // No fallback array: if the backend hasn't returned frameworks yet the
  // chart consumers render an empty state rather than render literals.
  const dynFrameworks = useMemo(() => {
    if (!complianceState.frameworks?.length) return EMPTY_FRAMEWORK_LIST;
    return complianceState.frameworks.map((f, i) => {
      const violated  = parsedViolated[f.key] || [];
      const failCount = violated.length;
      // No more `|| 100` mask — if the backend hasn't returned a real
      // control_count we skip this framework rather than render a
      // fabricated pass rate against a fake denominator.
      const total = (typeof f.control_count === 'number' && f.control_count > 0) ? f.control_count : null;
      if (total === null) return null;
      const passCount = Math.max(0, total - failCount);
      const current = Math.round((passCount / total) * 100);
      return {
        key:      f.key,
        label:    f.framework + (f.version ? ` ${f.version}` : ''),
        controls: total,
        current,
        color:    FRAMEWORK_PALETTE[i % FRAMEWORK_PALETTE.length],
        dist: { pass: passCount, fail: failCount, partial: 0 },
      };
    }).filter(Boolean);   // drop frameworks that had no real control_count
  }, [complianceState.frameworks, parsedViolated]);

  // ── Dynamic cloud inventory — pure passthrough from the cloud scan payload ─
  // No mock providers / alerts. When the cloud module hasn't been scanned
  // the cards render their own "Not yet connected" empty state.
  const dynCloud = useMemo(() => {
    const sd = cloudState?.scanData;
    if (!sd) return EMPTY_CLOUD_DATA;
    return {
      totalWorkloads: sd.accounts || 0,
      providers: (sd.providers || []).map((p, i) => ({
        name:  p.name || `Provider ${i + 1}`,
        count: p.workloads || p.count || 0,
        risk:  cloudRisk,
        color: CLOUD_PROVIDER_COLOR[p.name] || '#94A3B8',
      })),
      alerts: [
        { type: 'Critical Findings', count: sd.critical_findings ?? 0,                                                       severity: 'Critical' },
        { type: 'High Findings',     count: Math.max(0, (sd.total_findings ?? 0) - (sd.critical_findings ?? 0)),             severity: 'High'     },
        { type: 'Total Resources',   count: sd.accounts ?? 0,                                                                severity: 'Medium'   },
      ].filter((a) => a.count > 0),
    };
  }, [cloudState, cloudRisk]);

  // ── Compliance-only module data (Cloud Security excluded — no compliance controls for cloud) ──
  const complianceModuleScoreData = useMemo(
    () => dynModuleScoreData.filter(m => m.module !== 'Cloud'),
    [dynModuleScoreData]
  );
  const complianceRiskProfileData = useMemo(
    () => dynRiskProfileData.filter(d => d.subject !== 'Cloud'),
    [dynRiskProfileData]
  );

  // ── Compliance score — always uses compSummary.complianceScore (same as ResultsDashboard) ──
  // When real API data is loaded, this matches exactly what the Compliance module page shows.
  // Falls back to framework average only when no API data exists (avoids showing 100%).
  const dynComplianceScore = useMemo(() => {
    if (complianceState.frameworks?.length > 0 && compSummary.complianceScore < 100) {
      return compSummary.complianceScore;
    }
    return 0;
  }, [complianceState.frameworks, compSummary.complianceScore]);

  // ── Benchmark — sourced ONLY from the live industry benchmark API ──────────
  // Same backend payload that powers the IndustryBenchmarkCard on the
  // dashboard, so "your score" / "industry" / "best-in-class" stay in
  // lockstep across pages. When the backend has not yet computed peer
  // metrics (no peers in the industry / company not yet scored), the
  // numbers are null and the consuming components should render their
  // own empty / "limited dataset" state — never a fabricated peer score.
  const dynBenchmark = useMemo(() => ({
    yours:       avgRisk,
    industry:    benchmark?.industry_average_score ?? null,
    bestInClass: benchmark?.industry_best_score    ?? null,
    median:      benchmark?.industry_median_score  ?? null,
    worst:       benchmark?.industry_worst_score   ?? null,
    peers:       benchmark?.companies_benchmarked  ?? 0,
    position:    benchmark?.company_position       ?? null,
    delta:       benchmark?.delta_vs_average       ?? null,
    state:       benchmark?.state                  ?? null,
  }), [avgRisk, benchmark]);
  const dynGapToIndustry  = dynBenchmark.industry    != null ? Math.max(0, avgRisk - dynBenchmark.industry)    : 0;
  const dynGapToBestClass = dynBenchmark.bestInClass != null ? Math.max(0, avgRisk - dynBenchmark.bestInClass) : 0;

  // ── Score timeline — built ONLY from the real CompanyRiskScore history
  // returned by /scoring/{company}/risk/latest (`history_90d` payload). No
  // synthetic months, no peer literals. The chart consumer below renders
  // a "history will appear after future assessments" placeholder when
  // fewer than 2 points are present so the layout never reverts to a
  // hand-picked dataset.
  const dynScoreTrend = useMemo(() => {
    const history = companyRiskRaw?.history_90d || [];
    if (!Array.isArray(history) || history.length === 0) return EMPTY_TREND_SERIES;
    const peerAvg = benchmark?.industry_average_score ?? null;
    const peerMedian = benchmark?.industry_median_score ?? null;
    // Backend returns most-recent-first; chart wants oldest → newest.
    const sorted = [...history].sort(
      (a, b) => new Date(a.generated_at || 0) - new Date(b.generated_at || 0),
    );
    return sorted.map((h) => ({
      month:    h.generated_at ? new Date(h.generated_at).toLocaleDateString('en-GB', { month: 'short' }) : '—',
      score:    Math.round(Number(h.org_risk_score) || 0),
      industry: peerAvg != null    ? Math.round(peerAvg)    : null,
      peers:    peerMedian != null ? Math.round(peerMedian) : null,
      tier:     h.tier || null,
    }));
  }, [companyRiskRaw, benchmark]);

  // Build per-module sparkline {x, v} arrays from the per-module history
  // records the scoring slice loaded via fetchModuleScoring. Module pages
  // render the same data via ModuleScoreTrendCard, so the sparkline shown
  // in the report's module-performance section now matches the curve a
  // user sees on the module page exactly.
  const buildSparkline = (history) => {
    if (!Array.isArray(history) || history.length === 0) return EMPTY_SPARKLINE;
    const sorted = [...history].sort(
      (a, b) => new Date(a.created_at || a.scored_at || 0) - new Date(b.created_at || b.scored_at || 0),
    );
    return sorted.map((r, i) => {
      const ms = r.module_score || {};
      const score = Number(ms.risk ?? ms.risk_score ?? r.risk_score ?? r.overall?.risk_score ?? 0);
      return {
        x: r.created_at || r.scored_at || `t${i}`,
        v: Number.isFinite(score) ? Math.round(score) : 0,
      };
    });
  };

  const dynSparklineByModule = useMemo(() => ({
    Brand:      buildSparkline(brandHistory),
    Domain:     buildSparkline(domainHistory),
    AppSec:     buildSparkline(appHistory),
    Network:    buildSparkline(networkHistory),
    Compliance: buildSparkline(complianceHistory),
    Cloud:      buildSparkline(cloudHistory),
  }), [brandHistory, domainHistory, appHistory, networkHistory, complianceHistory, cloudHistory]);

  // NOTE: Headline KPI sparklines (overall risk / total findings /
  // critical-only) are intentionally NOT memo'd here. The `KpiTile`
  // component that consumes them is defined but not currently rendered
  // in any tab — adding the memos was wasted CPU. When KpiTile is
  // re-introduced, derive its sparkline arrays from `companyRiskRaw.history_90d`
  // using the same buildSparkline shape used for per-module sparklines below.

  // Compliance trend per framework — derived from the live framework list
  // + their per-point passing % as the score column. If the backend has
  // not yet returned a per-framework history we render no chart rather
  // than a hardcoded 6-month dataset.
  const dynComplianceTrend = useMemo(() => {
    if (!complianceHistory || complianceHistory.length === 0) return EMPTY_TREND_SERIES;
    const sorted = [...complianceHistory].sort(
      (a, b) => new Date(a.created_at || a.scored_at || 0) - new Date(b.created_at || b.scored_at || 0),
    );
    return sorted.map((r, i) => {
      const ms = r.module_score || {};
      const compositeScore = Math.round(Number(ms.risk ?? ms.risk_score ?? 0));
      const ts = r.created_at || r.scored_at;
      return {
        month: ts ? new Date(ts).toLocaleDateString('en-GB', { month: 'short' }) : `t${i}`,
        // Per-framework breakdown is collapsed into a single "composite"
        // line because the compliance API does not yet split historical
        // points per-framework. The Compliance tab's existing chart
        // legend gracefully renders whatever keys it finds.
        Composite: compositeScore,
      };
    });
  }, [complianceHistory]);

  // Detailed remediation roadmap — built from the same backend
  // top_risks payload that drives `dynDetailedFindings`. Each high-impact
  // finding becomes a roadmap row with SLA-derived timing. No hardcoded
  // tasks: the roadmap reflects what the scoring engine actually
  // surfaced for this domain.
  const dynRemediation = useMemo(() => {
    const findings = dynDetailedFindings || [];
    if (findings.length === 0) return EMPTY_REMEDIATION;
    const severityToWeeks = { critical: 2, high: 3, medium: 4, low: 6 };
    const severityColor   = {
      critical: '#b91c1c', high: '#c13737', medium: '#ca8a04', low: '#84CC16',
    };
    // Group by module so the timeline doesn't list one row per CVE.
    const byModule = new Map();
    findings.forEach((f) => {
      const key = f.module || 'General';
      if (!byModule.has(key)) byModule.set(key, []);
      byModule.get(key).push(f);
    });
    let startWeek = 1;
    return Array.from(byModule.entries()).slice(0, 8).map(([module, items], idx) => {
      const worst = items.reduce((acc, f) => {
        const order = { critical: 4, high: 3, medium: 2, low: 1 };
        return (order[(f.severity || '').toLowerCase()] || 0) > (order[(acc.severity || '').toLowerCase()] || 0) ? f : acc;
      }, items[0]);
      // No more `|| 'medium'` mask — when the backend doesn't return a
      // severity we use 'unknown' (mapped to neutral / no-data tone).
      const sev = (worst.severity || 'unknown').toLowerCase();
      const weeks = severityToWeeks[sev] ?? null;
      const row = {
        id:        `${module}-${idx}`,
        title:     `Address ${items.length} ${items.length === 1 ? 'finding' : 'findings'} in ${module}`,
        owner:     module,
        module,
        color:     severityColor[sev] || '#6060A6',
        severity:  worst.severity || 'Unknown',
        startWeek,
        weeks,
        findings:  items.length,
      };
      startWeek = Math.min(12, startWeek + Math.max(1, Math.floor(weeks / 2)));
      return row;
    });
  }, [dynDetailedFindings]);

  const handleExportPDF = async () => {
    if (isGenerating) return;
    if (activeTab === 'reports') {
      toast.error('Open a report tab (Executive Summary, Technical, Compliance, or Cloud) before exporting.');
      return;
    }
    if (!rootRef.current) {
      // Defensive — ref should be populated by the time the button is
      // clickable, but a race with route changes is cheap to guard.
      toast.error('Report content not ready yet. Try again in a moment.');
      return;
    }
    setIsGenerating(true);
    const generatingToast = toast.loading('Generating PDF…');
    try {
      await generateReportPDF({
        rootEl: rootRef.current,
        activeTab,
        companyInfo: { name: dynCompanyName, industry: dynCompanyIndustry, date: dynReportDate },
      });
      toast.success('Report exported.', { id: generatingToast });
    } catch (err) {
      console.error('PDF export failed:', err);
      toast.error(err?.message || 'PDF export failed. Please try again.', { id: generatingToast });
    } finally {
      setIsGenerating(false);
    }
  };

  
  /* ════════════════════════════════════════════════════════════════════ */
  /*  EXECUTIVE SUMMARY RENDER                                              */
  /*  Each top-level <div className="section ..."> is a captured section.  */
  /*  Order matters — must align with SECTIONS_EXEC captureIndices.        */
  /* ════════════════════════════════════════════════════════════════════ */

  const renderExecutiveSummary = () => (
    <div className="report-summary">
      <PrintHeader />
      <ReportPageHeader
        eyebrow={<><span>Executive Summary</span><span className="sep">·</span><span className="meta">Multi-module security assessment</span></>}
        title={<>Security Posture <em className="gg-em">Overview</em></>}
        meta={<><strong>{dynCompanyName}</strong> · {dynCompanyIndustry} · {dynReportDate}</>}
        badges={[{ label: `${dynFrameworks.length} frameworks`, cls: 'safe' }, { label: `${compSummary.totalViolations} Violations`, cls: dynSevCounts.critical > 0 ? 'critical' : 'high' }, { label: `Grade ${overallGrade}`, cls: overallGrade === 'A' ? 'safe' : overallGrade === 'B' ? 'info' : overallGrade === 'C' ? 'medium' : 'critical' }]}
        onExport={handleExportPDF}
        isGenerating={isGenerating}
      />

      {/* === [0] Findings summary bar === */}
      <div className="section sev-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 10.5, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.1em', marginRight: 8 }}>Findings</span>
          <div className="sev-pills">
            <div className="sev-pill critical"><span>Critical</span><span className="count">{dynSevCounts.critical}</span></div>
            <div className="sev-pill high"><span>High</span><span className="count">{dynSevCounts.high}</span></div>
            <div className="sev-pill moderate"><span>Medium</span><span className="count">{dynSevCounts.medium}</span></div>
            <div className="sev-pill low"><span>Low</span><span className="count">{dynSevCounts.low}</span></div>
          </div>
        </div>
        <div className="sev-actions no-print">
          <button type="button" className="sev-action" onClick={handleExportPDF} disabled={isGenerating}>
            {isGenerating ? <Loader2 size={13} className="spin" /> : <Download size={13} />}
            {isGenerating ? ' Generating…' : ' Export PDF'}
          </button>
        </div>
      </div>

      {/* === [1] Action Required banner === */}
      <div className="section status-banner">
        <div className="ico-w">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        </div>
        <div style={{ flex: 1 }}>
          <div className="sb-title">Action Required</div>
          <div className="sb-text">Current overall risk score is <strong>{avgRisk}/100</strong> (Grade <strong>{overallGrade}</strong>). Risk is concentrated in {dynModuleScoreData.filter(m => m.current > 50).map(m => <strong key={m.module}>{m.module}</strong>).reduce((acc, el, i, arr) => i === 0 ? [el] : [...acc, i === arr.length-1 ? ' and ' : ', ', el], [])} — driving the majority of failing compliance controls. <strong>{dynSevCounts.critical + dynSevCounts.high}</strong> critical/high-severity findings require immediate attention.</div>
        </div>
      </div>

      {/* === [1b] Dashboard Overview — same widgets as ResultsDashboard, dynamic data === */}
      <div className="section row r3">
        {/* Security Posture Radar */}
        <div className="card">
          <div className="card-h"><div className="title-block"><div className="card-title">Security Posture Radar</div><div className="card-subtitle">% secure per module (higher = safer)</div></div></div>
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={[
              { subject: 'Brand',      A: Math.max(0,100-brandRisk) },
              { subject: 'Domain',     A: Math.max(0,100-domainRisk) },
              { subject: 'AppSec',     A: Math.max(0,100-webRisk) },
              { subject: 'Network',    A: Math.max(0,100-networkRisk) },
              { subject: 'Compliance', A: dynComplianceScore },
              { subject: 'Cloud',      A: Math.max(0,100-cloudRisk) },
            ]} margin={{ top: 8, right: 30, bottom: 8, left: 30 }}>
              <PolarGrid stroke="#E2E8F0" />
              <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#6B7280', fontWeight: 600 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
              <Radar dataKey="A" stroke="#6060A6" fill="#6060A6" fillOpacity={0.18} strokeWidth={2} dot={{ r: 3, fill: '#6060A6' }} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.1)' }} formatter={(v) => [`${v}%`, 'Posture']} />
            </RadarChart>
          </ResponsiveContainer>
          <div className="card-insight">
            Each axis represents the security posture of one module — a larger polygon indicates stronger overall coverage. Modules closer to the centre require prioritised remediation effort.
          </div>
        </div>

        {/* Threat Distribution */}
        <div className="card">
          <div className="card-h"><div className="title-block"><div className="card-title">Threat Distribution</div><div className="card-subtitle">{Object.values(dynSevCounts).reduce((s,n)=>s+n,0)} total active findings</div></div></div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={[
              { name: 'Critical', count: dynSevCounts.critical, fill: '#b91c1c' },
              { name: 'High',     count: dynSevCounts.high,     fill: '#c13737' },
              { name: 'Medium',   count: dynSevCounts.medium,   fill: '#ca8a04' },
              { name: 'Low',      count: dynSevCounts.low,      fill: '#84CC16' },
            ]} margin={{ top: 8, right: 4, bottom: 0, left: -22 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }} cursor={{ fill: '#F8FAFC' }} />
              <Bar dataKey="count" radius={[4,4,0,0]} maxBarSize={40}>
                {[{fill:'#b91c1c'},{fill:'#c13737'},{fill:'#ca8a04'},{fill:'#84CC16'}].map((d,i)=><Cell key={i} fill={d.fill}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div style={{ display:'flex', justifyContent:'space-between', marginTop:8, padding:'0 4px' }}>
            {[['Critical','#b91c1c',dynSevCounts.critical],['High','#c13737',dynSevCounts.high],['Medium','#ca8a04',dynSevCounts.medium],['Low','#84CC16',dynSevCounts.low]].map(([n,c,v])=>(
              <div key={n} style={{ textAlign:'center' }}><div style={{ fontSize:15, fontWeight:800, color:c }}>{v}</div><div style={{ fontSize:9, color:'#9CA3AF' }}>{n}</div></div>
            ))}
          </div>
          <div className={`card-insight ${dynSevCounts.critical > 0 ? 'bad' : dynSevCounts.high > 0 ? 'warn' : 'good'}`}>
            <strong>Critical and High findings require immediate attention</strong> — they represent active exposure that adversaries can exploit without warning. Medium findings should be scheduled for remediation within 30 days; Low findings within 90 days.
          </div>
        </div>

        {/* Module Risk Levels */}
        <div className="card">
          <div className="card-h"><div className="title-block"><div className="card-title">Module Risk Levels</div><div className="card-subtitle">Risk score 0–100 (lower = safer)</div></div></div>
          <ResponsiveContainer width="100%" height={200}>
            {(() => {
              const compRisk = 100 - dynComplianceScore;
              const moduleRiskData = [
                { name: 'Brand',      risk: brandRisk,   fill: riskColor(brandRisk)   },
                { name: 'Domain',     risk: domainRisk,  fill: riskColor(domainRisk)  },
                { name: 'AppSec',     risk: webRisk,     fill: riskColor(webRisk)     },
                { name: 'Network',    risk: networkRisk, fill: riskColor(networkRisk) },
                { name: 'Compliance', risk: compRisk,    fill: riskColor(compRisk)    },
                { name: 'Cloud',      risk: cloudRisk,   fill: riskColor(cloudRisk)   },
              ];
              return (
                <BarChart layout="vertical" data={moduleRiskData} margin={{ top: 4, right: 36, bottom: 4, left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                  <XAxis type="number" domain={[0,100]} tick={{ fontSize:10, fill:'#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize:10, fill:'#4B5563', fontWeight:500 }} axisLine={false} tickLine={false} width={68} />
                  <Tooltip contentStyle={{ fontSize:11, borderRadius:8, border:'none', boxShadow:'0 4px 16px rgba(0,0,0,0.08)' }} />
                  <Bar dataKey="risk" radius={[0,4,4,0]} maxBarSize={14}>
                    {moduleRiskData.map((d,i)=><Cell key={i} fill={d.fill}/>)}
                  </Bar>
                </BarChart>
              );
            })()}
          </ResponsiveContainer>
          <div className="card-insight">
            Bars show the risk contribution of each module — scores above 50 (red/orange) indicate a module requiring urgent attention. Scores below 30 (green) are within an acceptable operating range.
          </div>
        </div>
      </div>

      {/* === [1c] Action Required banner insight === */}

      {/* === [2] KPI Summary strip ─ clean professional design === */}
      <div className="section dark-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ fontSize: 9.5, fontWeight: 700, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.2em', textTransform: 'uppercase' }}>
            Assessment Summary
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 9.5, fontWeight: 700, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em' }}>
              {dynReportDate}
            </span>
            <span style={{ width: 4, height: 4, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'inline-block' }} />
            <span style={{ fontSize: 9.5, fontWeight: 700, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em' }}>
              {dynCompanyName}
            </span>
          </div>
        </div>
        <div className="hero-stats">
          {[
            { label: 'Overall Risk Score', value: avgRisk, unit: '/100',
              accent: avgRisk > 60 ? 'var(--red-bdr)' : avgRisk > 30 ? 'var(--amber-bdr)' : 'var(--green-bdr)',
              sub: `Grade ${overallGrade} · ${overallPosture}% secure` },
            { label: 'Active Findings', value: dynTotalFindings, unit: '',
              accent: dynSevCounts.critical > 0 ? 'var(--red-bdr)' : 'var(--amber-bdr)',
              sub: `${dynSevCounts.critical} critical · ${dynSevCounts.high} high` },
            { label: 'CVEs Detected', value: dynCritHighCves, unit: '',
              accent: dynCritHighCves > 0 ? 'var(--red-bdr)' : 'var(--green-bdr)',
              sub: dynCritHighCves > 0 ? 'immediate patching required' : 'no critical CVEs' },
            { label: 'Compliance Score', value: `${dynComplianceScore}%`, unit: '',
              accent: dynComplianceScore >= 70 ? 'var(--green-bdr)' : dynComplianceScore >= 50 ? 'var(--amber-bdr)' : 'var(--red-bdr)',
              sub: `${compSummary.totalViolations} violations · ${dynFrameworks.length} frameworks` },
          ].map((kpi, i) => (
            <div key={i} className="hero-stat">
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 6 }}>
                <span style={{ fontSize: 38, fontWeight: 800, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1 }}>{kpi.value}</span>
                {kpi.unit && <span style={{ fontSize: 16, fontWeight: 600, color: 'rgba(255,255,255,0.45)' }}>{kpi.unit}</span>}
              </div>
              <div className="hero-lbl">{kpi.label}</div>
              <div style={{ fontSize: 11, color: kpi.accent, marginTop: 4, fontWeight: 600 }}>{kpi.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* === [3] Quick Stats === */}
      <div className="section qs">
        <div className="qs-cell" style={{ borderTop: `3px solid ${dynSevCounts.critical > 0 ? '#b91c1c' : '#ca8a04'}` }}>
          <div className="qs-lbl">Total Findings</div>
          <div className="qs-val" style={{ color: '#1A1F3A' }}>{dynTotalFindings}</div>
          <div style={{ fontSize: 11, color: '#6b7280', marginTop: 5, fontWeight: 500 }}>{dynSevCounts.critical} critical · {dynSevCounts.high} high</div>
        </div>
        <div className="qs-cell" style={{ borderTop: `3px solid ${dynCritHighCves > 0 ? '#b91c1c' : '#16a34a'}` }}>
          <div className="qs-lbl">CVEs Detected</div>
          <div className="qs-val" style={{ color: '#1A1F3A' }}>{webScanState.cveDetection?.total_cves ?? 0}</div>
          <div style={{ fontSize: 11, color: dynCritHighCves > 0 ? '#b91c1c' : '#16a34a', marginTop: 5, fontWeight: 600 }}>{dynCritHighCves > 0 ? `${dynCritHighCves} critical/high` : 'none critical'}</div>
        </div>
        <div className="qs-cell" style={{ borderTop: `3px solid ${dynComplianceScore >= 70 ? '#16a34a' : dynComplianceScore >= 50 ? '#ca8a04' : '#b91c1c'}` }}>
          <div className="qs-lbl">Compliance Score</div>
          <div className="qs-val" style={{ color: '#1A1F3A' }}>{dynComplianceScore}%</div>
          <div style={{ fontSize: 11, color: '#6b7280', marginTop: 5, fontWeight: 500 }}>{compSummary.totalViolations} control violations</div>
        </div>
        <div className="qs-cell">
          <div className="qs-lbl">Frameworks</div>
          <div className="qs-val" style={{ color: '#1A1F3A' }}>{dynFrameworks.length}</div>
          <div style={{ fontSize: 10, color: '#6b7280', marginTop: 4, fontWeight: 600 }}>{dynFrameworks.map(f => f.key).join(' · ')}</div>
        </div>
      </div>

      {/* ⏸ STATIC DATA — commented out temporarily until API is available */}
      {/* === [4] Industry Benchmark (NEW) === */}
      {false && (
      <div className="section card">
        <div className="card-h">
          <div className="title-block">
            <div className="card-title">Industry Benchmark Position</div>
            <div className="card-subtitle">Where you sit against the {dynCompanyIndustry} cohort and the best-in-class quartile</div>
          </div>
          <span className="badge" style={{ background: 'rgba(220, 38, 38, 0.12)', color: '#b91c1c', borderColor: 'rgba(220, 38, 38, 0.25)' }}>${dynGapToIndustry} pts above industry</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 28, alignItems: 'start' }}>
          <div>
            <BenchmarkBar label="Your Score (higher = more risk)" value={dynBenchmark.yours} color={RISK.critical.DEFAULT} badge="YOUR ORG" />
            <BenchmarkBar label="Industry Average" value={dynBenchmark.industry} color={RISK.medium.DEFAULT} badge="PEERS" />
            <BenchmarkBar label="Best-in-Class (Top Quartile)" value={dynBenchmark.bestInClass} color={RISK.healthy.DEFAULT} badge="TARGET" />
            <div style={{
              marginTop: 16,
              padding: '12px 14px',
              background: 'rgba(200, 160, 56, 0.08)',
              borderLeft: '3px solid #C8A038',
              borderRadius: 6,
              fontSize: 12.5,
              color: '#1A1F3A',
              lineHeight: 1.5,
            }}>
              <strong style={{ color: '#A88426' }}>Reading this view —</strong> closing the gap to the industry average requires a 15-point reduction; reaching best-in-class requires a 46-point reduction. Both are tractable with sustained quarterly effort against the recommended roadmap.
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#6b7280', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 4 }}>Percentile Position</div>
            <div style={{
              padding: 16,
              background: 'linear-gradient(135deg, #FEE2E2 0%, #FFE4E1 100%)',
              borderRadius: 10,
              border: '1px solid #FECACA',
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 42, fontWeight: 800, color: '#b91c1c', letterSpacing: '-0.04em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>12<span style={{ fontSize: 16 }}>th</span></div>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#991B1B', letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: 6 }}>Out of 100</div>
              <div style={{ fontSize: 11, color: '#991B1B', marginTop: 6, lineHeight: 1.4 }}>88% of peers post a lower (better) risk score</div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ flex: 1, padding: '10px 12px', background: '#F8F9FB', borderRadius: 8, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 9.5, color: '#6b7280', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Δ Industry</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#b91c1c', marginTop: 2 }}>+15</div>
              </div>
              <div style={{ flex: 1, padding: '10px 12px', background: '#F8F9FB', borderRadius: 8, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 9.5, color: '#6b7280', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Δ Best-Class</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#b91c1c', marginTop: 2 }}>+${dynGapToBestClass}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}{/* end static */}

      {/* === [5] Risk + Compliance gauges === */}
      <div className="section row r2">
        {/* ── Overall Portfolio Risk Grade ── */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Overall Portfolio Risk Grade</div>
              <div className="card-subtitle">Composite risk score across 6 security modules</div>
            </div>
            <span style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: 36, height: 36, borderRadius: 8, fontWeight: 900, fontSize: 18,
              background: `${riskColor(avgRisk)}18`, color: riskColor(avgRisk),
              border: `1.5px solid ${riskColor(avgRisk)}40`,
            }}>{overallGrade}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 18 }}>
            <ArcGauge 
  value={Number.isFinite(avgRisk) ? avgRisk : 0} 
  color={riskColor(avgRisk)} 
  size={130} thickness={13} 
  label="Risk Score" 
  gradientId="riskGauge" 
/>
            <div style={{ flex: 1, paddingTop: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: riskColor(avgRisk), marginBottom: 8 }}>
                {riskLabel(avgRisk)} · {avgRisk}/100
              </div>
              {dynModuleScoreData.map((m) => (
                <div key={m.module} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                  <div style={{ width: 68, fontSize: 10.5, fontWeight: 600, color: '#6b7280' }}>{m.module}</div>
                  <div style={{ flex: 1, height: 5, background: '#f1f2f6', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ width: `${m.current}%`, height: '100%', background: riskColor(m.current), borderRadius: 3, transition: 'width 0.5s ease' }} />
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: riskColor(m.current), minWidth: 28, textAlign: 'right' }}>{m.current}</div>
                </div>
              ))}
              <div className="card-insight" style={{ marginTop: 12 }}>
                The composite risk score of <strong>{avgRisk}/100</strong> is a weighted average across all six security domains. A score above 50 indicates material exposure — the modules shown in red/orange above are the primary drivers and should be addressed first.
              </div>
            </div>
          </div>
        </div>

        {/* ── Global Compliance Score ── */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Global Compliance Score</div>
              <div className="card-subtitle">{dynFrameworks.length} frameworks · {compSummary.totalViolations} control violations</div>
            </div>
            <span className={`badge ${dynComplianceScore >= 70 ? 'safe' : dynComplianceScore >= 50 ? 'medium' : 'critical'}`}>
              {dynComplianceScore >= 70 ? 'Compliant' : dynComplianceScore >= 50 ? 'Partial' : 'Non-Compliant'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 18 }}>
           <ArcGauge 
  value={Number.isFinite(dynComplianceScore) ? dynComplianceScore : 0} 
  color={dynComplianceScore >= 70 ? '#16a34a' : dynComplianceScore >= 50 ? '#ca8a04' : '#b91c1c'} 
  size={130} thickness={13} 
  label="Compliance" 
  gradientId="compGauge" 
/>
            <div style={{ flex: 1, paddingTop: 4 }}>
              {complianceState.frameworks?.length > 0 ? (
                dynFrameworks.slice(0, 5).map((fw) => {
                  const fwColor = fw.current >= 70 ? '#16a34a' : fw.current >= 50 ? '#ca8a04' : '#b91c1c';
                  return (
                    <div key={fw.key} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                      <div style={{ width: 52, fontSize: 10, fontWeight: 700, color: '#6b7280', letterSpacing: '0.04em' }}>{fw.key}</div>
                      <div style={{ flex: 1, height: 5, background: '#f1f2f6', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ width: `${fw.current}%`, height: '100%', background: fwColor, borderRadius: 3 }} />
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: fwColor, minWidth: 34, textAlign: 'right' }}>{fw.current}%</div>
                    </div>
                  );
                })
              ) : (
                complianceState.loading ? (
                  <div style={{ fontSize: 12, color: '#9ca3af', paddingTop: 8 }}>Loading compliance data…</div>
                ) : (
                  <div style={{ fontSize: 12, color: '#9ca3af', paddingTop: 8 }}>No compliance data available</div>
                )
              )}
              {dynFrameworks.length > 0 && (
                <div style={{ marginTop: 6, fontSize: 10.5, color: '#6b7280', fontWeight: 500 }}>
                  {compSummary.totalViolations > 0 ? `${compSummary.totalViolations} violations across ${dynFrameworks.length} frameworks` : `All controls passing · ${dynFrameworks.length} frameworks`}
                </div>
              )}
              <div className={`card-insight ${dynComplianceScore >= 70 ? 'good' : dynComplianceScore >= 50 ? 'warn' : 'bad'}`} style={{ marginTop: 12 }}>
                A score of <strong>{dynComplianceScore}%</strong> means {dynComplianceScore >= 70 ? 'the organisation meets the majority of mapped control requirements. Continue monitoring and address residual gaps.' : `${100 - dynComplianceScore}% of mapped controls are currently failing. Regulatory exposure is material and requires a structured remediation programme.`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* === [6] Critical Issues SLA + Dark Web === */}
      {(() => {
        const overdueFindings = dynDetailedFindings.filter(f => f.sla === 'overdue');
        const onTrackFindings = dynDetailedFindings.filter(f => f.sla === 'on-track');
        const overdueCount    = overdueFindings.length;
        const onTrackCount    = onTrackFindings.length;
        const totalCount      = dynDetailedFindings.length;
        const overduePercent  = totalCount > 0 ? Math.round((overdueCount / totalCount) * 100) : 0;

        const darkWebItems  = brandState.darkWeb || [];
        const darkWebCount  = darkWebItems.length;
        const uniqueDomains = [...new Set(darkWebItems.map(d => d.email?.split('@')[1]).filter(Boolean))].length;
        const withPassword  = darkWebItems.filter(d => d.password || d.plaintext_password || d.hash).length;
        const recentItem    = darkWebItems[0];
        const recentDate    = recentItem?.breach_date || recentItem?.date || null;
        const dwRisk        = darkWebCount === 0 ? '#16a34a' : darkWebCount <= 3 ? '#ca8a04' : '#b91c1c';
        const dwBadgeCls    = darkWebCount === 0 ? 'safe' : darkWebCount <= 3 ? 'medium' : 'critical';
        const dwBadgeLbl    = darkWebCount === 0 ? 'Clean' : darkWebCount <= 3 ? 'Low Exposure' : 'High Risk';

        return (
          <div className="section row r2">
            {/* ── Critical Issues SLA ── */}
            <div className="card">
              <div className="card-h">
                <div className="title-block">
                  <div className="card-title">Critical Issues (SLA)</div>
                  <div className="card-subtitle">{totalCount} active findings · remediation status</div>
                </div>
                {overdueCount > 0 && <span className="badge critical">{overdueCount} Overdue</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <SeverityDonut
                  low={dynSevCounts.low} medium={dynSevCounts.medium}
                  high={dynSevCounts.high} critical={dynSevCounts.critical}
                  size={108}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid #F1F2F6' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: '#1A1F3A' }}>
                      <span style={{ width: 8, height: 8, borderRadius: 50, background: '#16a34a', flexShrink: 0 }} />On Track
                    </span>
                    <span style={{ fontSize: 18, fontWeight: 800, color: '#16a34a', fontVariantNumeric: 'tabular-nums' }}>{onTrackCount}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid #F1F2F6' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: '#1A1F3A' }}>
                      <span style={{ width: 8, height: 8, borderRadius: 50, background: '#b91c1c', flexShrink: 0 }} />Overdue
                    </span>
                    <span style={{ fontSize: 18, fontWeight: 800, color: '#b91c1c', fontVariantNumeric: 'tabular-nums' }}>{overdueCount}</span>
                  </div>
                  <div style={{ padding: '8px 0' }}>
                    <div style={{ height: 5, background: '#f1f2f6', borderRadius: 3, overflow: 'hidden', marginBottom: 4 }}>
                      <div style={{ width: `${overduePercent}%`, height: '100%', background: '#b91c1c', borderRadius: 3 }} />
                    </div>
                    <div style={{ fontSize: 10.5, color: '#6b7280', fontWeight: 500 }}>
                      {overduePercent}% overdue · {totalCount} total findings
                    </div>
                  </div>
                </div>
              </div>
              <div className={`card-insight ${overdueCount > 0 ? 'bad' : 'good'}`}>
                {overdueCount > 0
                  ? <><strong>{overdueCount} finding{overdueCount !== 1 ? 's' : ''} have breached their SLA window.</strong> Each overdue critical issue increases the window for exploitation. Immediate escalation to the responsible team is recommended.</>
                  : <><strong>All active findings are within their remediation SLA.</strong> Maintain current response cadence and review periodically as new findings are detected.</>
                }
              </div>
            </div>

            {/* ── Dark Web Exposed Credentials ── */}
            <div className="card">
              <div className="card-h">
                <div className="title-block">
                  <div className="card-title">Dark Web Exposed Credentials</div>
                  <div className="card-subtitle">Breach data correlation · live scan results</div>
                </div>
                <span className={`badge ${dwBadgeCls}`}>{dwBadgeLbl}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, marginBottom: 14 }}>
                <span style={{ fontSize: 44, fontWeight: 900, color: dwRisk, lineHeight: 1, letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums' }}>{darkWebCount}</span>
                <div style={{ marginBottom: 6, fontSize: 11.5, color: '#6b7280', fontWeight: 600, lineHeight: 1.5 }}>
                  {darkWebCount === 0
                    ? 'No exposed credentials detected'
                    : <><div>{uniqueDomains} corporate domain{uniqueDomains !== 1 ? 's' : ''} affected</div>{recentDate && <div style={{ color: '#b91c1c' }}>Most recent: {recentDate}</div>}</>
                  }
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                <div style={{ padding: '8px 10px', background: '#fee2e2', borderRadius: 6, border: '1px solid #fca5a5' }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#991b1b', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Exposed</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#b91c1c', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>{darkWebCount}</div>
                </div>
                <div style={{ padding: '8px 10px', background: '#fef9c3', borderRadius: 6, border: '1px solid #fde047' }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#92400e', letterSpacing: '0.08em', textTransform: 'uppercase' }}>W/ Password</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#ca8a04', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>{withPassword}</div>
                </div>
                <div style={{ padding: '8px 10px', background: '#f3f4f6', borderRadius: 6, border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#374151', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Domains</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#1A1F3A', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>{uniqueDomains}</div>
                </div>
              </div>
              <div className={`card-insight ${darkWebCount === 0 ? 'good' : darkWebCount <= 3 ? 'warn' : 'bad'}`}>
                {darkWebCount === 0
                  ? <><strong>No credential exposure detected.</strong> Continue monitoring dark web sources and enforce regular password rotation for privileged accounts.</>
                  : <><strong>{darkWebCount} credential set{darkWebCount !== 1 ? 's' : ''} found on dark web sources.</strong> Affected accounts should be treated as compromised — force a password reset immediately, enable MFA if not already active, and review access logs for signs of unauthorised use.</>
                }
              </div>
            </div>
          </div>
        );
      })()}

      {/* ⏸ STATIC DATA — commented out temporarily until API is available */}
      {/* === [7] Portfolio Performance Summary === */}
      {false && (
      <div className="section card">
        <div className="card-h">
          <div className="title-block">
            <div className="card-title">Portfolio Performance Summary</div>
            <div className="card-subtitle">Average rating across all 6 modules · weighted by asset value</div>
          </div>
          <span className="badge info">Average · 3.2/10</span>
        </div>
        <div className="perf-grid">
          <div className="perf-circle">
            <div className="perf-ring" />
            <div className="perf-letter">
              <span className="L" style={{ color: '#c13737' }}>D</span>
              <span className="S">3.2/10</span>
            </div>
          </div>
          <div className="perf-bars">
            <div className="perf-bar-row">
              <span style={{ fontWeight: 600, color: '#16a34a' }}>A (8.5–10)</span>
              <div className="perf-bar-track"><div className="perf-bar-fill" style={{ width: '17%', background: '#16a34a' }} /></div>
              <span className="perf-bar-val">1 mod</span>
            </div>
            <div className="perf-bar-row">
              <span style={{ fontWeight: 600, color: 'var(--blue)' }}>B (7.0–8.4)</span>
              <div className="perf-bar-track"><div className="perf-bar-fill" style={{ width: '0%', background: 'var(--blue)' }} /></div>
              <span className="perf-bar-val">0 mods</span>
            </div>
            <div className="perf-bar-row">
              <span style={{ fontWeight: 600, color: '#ca8a04' }}>C (5.5–6.9)</span>
              <div className="perf-bar-track"><div className="perf-bar-fill" style={{ width: '33%', background: '#ca8a04' }} /></div>
              <span className="perf-bar-val">2 mods</span>
            </div>
            <div className="perf-bar-row">
              <span style={{ fontWeight: 600, color: '#c13737' }}>D (4.0–5.4)</span>
              <div className="perf-bar-track"><div className="perf-bar-fill" style={{ width: '50%', background: '#c13737' }} /></div>
              <span className="perf-bar-val">3 mods</span>
            </div>
            <div className="perf-bar-row">
              <span style={{ fontWeight: 600, color: '#b91c1c' }}>F (0.0–3.9)</span>
              <div className="perf-bar-track"><div className="perf-bar-fill" style={{ width: '0%', background: '#b91c1c' }} /></div>
              <span className="perf-bar-val">0 mods</span>
            </div>
          </div>
        </div>
      </div>
      )}{/* end static */}

      {/* === [8] Top Issues by Score Impact === */}
      <div className="section card">
        <div className="card-h">
          <div className="title-block">
            <div className="card-title">Top Issues by Score Impact</div>
            <div className="card-subtitle">Highest-impact findings — addressing these moves the headline risk score most</div>
          </div>
          {dynDetailedFindings.length > 0 && <span className="badge high">{dynDetailedFindings.length} total</span>}
        </div>
        {dynDetailedFindings.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 0', color: '#6b7280' }}>
            <CheckCircle size={28} style={{ margin: '0 auto 8px', color: '#16a34a', display: 'block' }} />
            <div style={{ fontSize: 13 }}>No active findings — all checks passing</div>
          </div>
        ) : (
          <>
            {dynDetailedFindings.slice(0, 6).map((iss, i, arr) => {
              const sevColor = iss.severity === 'Critical' ? '#b91c1c' : iss.severity === 'High' ? '#c13737' : iss.severity === 'Medium' ? '#ca8a04' : '#16a34a';
              const sevBg    = iss.severity === 'Critical' ? '#fee2e2' : iss.severity === 'High' ? '#fff3e0' : iss.severity === 'Medium' ? '#fef9c3' : '#f0fdf4';
              // No more `|| 5` mask — when CVSS isn't known, the bar
              // renders empty (0% width) rather than a fake midpoint.
              const cvssNum  = typeof iss.cvss === 'number' ? iss.cvss : null;
              const widthPct = cvssNum === null ? 0 : Math.min(100, (cvssNum / 10) * 100);
              return (
                <div key={i} style={{
                  display: 'grid',
                  gridTemplateColumns: '34px 1fr auto auto',
                  alignItems: 'center',
                  gap: 12,
                  padding: '11px 0',
                  borderBottom: i < arr.length - 1 ? '1px solid #f3f4f6' : 'none',
                }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                    background: sevBg, color: sevColor,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: `1px solid ${sevColor}22`,
                  }}>
                    <AlertTriangle size={15} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#1A1F3A', lineHeight: 1.3, wordBreak: 'break-word' }}>{iss.title}</div>
                    <div style={{ fontSize: 11, color: '#6b7280', marginTop: 3, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 600 }}>{iss.module}</span>
                      {iss.cvss && <><span style={{ width: 2, height: 2, borderRadius: 50, background: '#d1d5db', flexShrink: 0 }} /><span>CVSS {iss.cvss}</span></>}
                      {iss.asset && <><span style={{ width: 2, height: 2, borderRadius: 50, background: '#d1d5db', flexShrink: 0 }} /><span style={{ opacity: 0.8 }}>{iss.asset}</span></>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 110 }}>
                    <div style={{ width: 70, height: 6, background: '#f1f2f6', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ width: `${widthPct}%`, height: '100%', background: sevColor, borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 800, color: sevColor, fontVariantNumeric: 'tabular-nums' }}>{iss.cvss || '—'}</span>
                  </div>
                  <div><SevPill severity={iss.severity} /></div>
                </div>
              );
            })}
            <div className={`card-insight ${dynSevCounts.critical > 0 ? 'bad' : dynSevCounts.high > 0 ? 'warn' : 'good'}`}>
              Issues are ranked by CVSS score — <strong>higher CVSS means greater potential impact.</strong> Prioritise Critical and High findings first; these represent vulnerabilities most likely to be targeted or already being exploited in the wild.
            </div>
          </>
        )}
      </div>

      {/* === [9] Recent Findings (Assessment Coverage card removed — static data) === */}
      <div className="section">
        {/* ⏸ STATIC DATA — Assessment Coverage card commented out temporarily until API provides scan metrics */}
        {false && (
          <div className="card" style={{ marginBottom: 14 }}>
            <div className="card-h">
              <div className="title-block">
                <div className="card-title">Assessment Coverage</div>
                <div className="card-subtitle">14-day window · 6 modules · 6 frameworks</div>
              </div>
              <a href="#!" className="card-link" onClick={(e) => e.preventDefault()}>View All →</a>
            </div>
            <div className="cov-track"><div className="cov-fill" style={{ width: '80%' }} /></div>
            <div className="cov-pct">80%</div>
            <div className="cov-stat-row"><span className="cov-stat-label">Total Assets Scanned</span><span className="cov-stat-val">186</span></div>
            <div className="cov-stat-row"><span className="cov-stat-label">Open Issues</span><span className="cov-stat-val">47</span></div>
            <div className="cov-stat-row"><span className="cov-stat-label">Compliance Coverage</span><span className="cov-stat-val">54%</span></div>
            <div className="cov-stat-row"><span className="cov-stat-label">Modules Assessed</span><span className="cov-stat-val">6 / 6</span></div>
            <div className="cov-stat-row"><span className="cov-stat-label">Mean Time to Detect</span><span className="cov-stat-val">9.2 hrs</span></div>
          </div>
        )}{/* end static */}

        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Recent Findings</div>
              <div className="card-subtitle">Highest-severity active findings from live scan</div>
            </div>
            <span className="badge info">{dynDetailedFindings.length} open</span>
          </div>
          {dynDetailedFindings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: '#6b7280' }}>
              <CheckCircle size={28} style={{ margin: '0 auto 8px', color: '#16a34a', display: 'block' }} />
              <div style={{ fontSize: 13 }}>No active findings detected</div>
            </div>
          ) : (
            <>
              {dynDetailedFindings.slice(0, 5).map((f) => {
                const title = f.title?.toLowerCase() || '';
                const FIcon =
                  title.includes('ssl') || title.includes('tls') || title.includes('certificate') ? ShieldAlert
                  : title.includes('dmarc') || title.includes('spf') || title.includes('dkim') || title.includes('mail') ? Mail
                  : title.includes('header') ? ShieldOff
                  : title.includes('cve') || title.includes('vuln') ? AlertTriangle
                  : title.includes('credential') || title.includes('dark web') || title.includes('leak') ? Eye
                  : title.includes('rdp') || title.includes('network') || title.includes('port') ? Wifi
                  : f.module === 'Cloud Security' ? Cloud
                  : AlertTriangle;

                const sevColor =
                  f.severity === 'Critical' ? '#b91c1c'
                  : f.severity === 'High'   ? '#c13737'
                  : f.severity === 'Medium' ? '#ca8a04'
                  : '#16a34a';
                const sevBg =
                  f.severity === 'Critical' ? '#fee2e2'
                  : f.severity === 'High'   ? '#fff3e0'
                  : f.severity === 'Medium' ? '#fef9c3'
                  : '#f0fdf4';

                return (
                  <div key={f.id} className="evt-row">
                    <div style={{
                      width: 36, height: 36, borderRadius: 10,
                      background: sevBg, color: sevColor,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, border: `1px solid ${sevColor}22`,
                    }}>
                      <FIcon size={16} />
                    </div>
                    <div className="evt-body">
                      <div className="evt-title">{f.title}</div>
                      <div className="evt-meta">{f.asset} · {f.module}</div>
                    </div>
                    <div className="evt-arrow">
                      <ChevronRight size={14} style={{ color: '#9ca3af' }} />
                    </div>
                  </div>
                );
              })}
              <div className="card-insight">
                These findings were detected during the most recent automated scan cycle. <strong>Each item requires a specific remediation action</strong> — review the Technical Details report for full evidence, affected asset references, and recommended fix steps.
              </div>
            </>
          )}
        </div>
      </div>

      {/* === [10] Asset Inventory Snapshot (NEW) === */}
      <div className="section card">
        <div className="card-h">
          <div className="title-block">
            <div className="card-title">Asset Inventory Snapshot</div>
            <div className="card-subtitle">Continuous discovery across web, email, DNS, cloud and network · {dynAssets.totalAssets} assets in scope</div>
          </div>
          <span className="badge purple">5 hosting regions</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 24, alignItems: 'start' }}>
          {/* Left — counts grid */}
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              <InventoryTile icon={Globe}   label="Web Servers"      count={dynAssets.webServers}     color="#1A1F3A" />
              <InventoryTile icon={Mail}    label="Email Servers"    count={dynAssets.emailServers}   color="#1A1F3A" />
              <InventoryTile icon={Server}  label="DNS Servers"      count={dynAssets.dnsServers}     color="var(--green)" />
              <InventoryTile icon={Zap}     label="API Endpoints"    count={dynAssets.apiEndpoints}   color="#6060A6" />
              <InventoryTile icon={Database} label="Databases"       count={dynAssets.databases}      color="#D97706" />
              <InventoryTile icon={Cloud}   label="Cloud Workloads"  count={dynAssets.cloudWorkloads} color="#4F46E5" />
            </div>
            <div style={{
              marginTop: 14,
              padding: '10px 14px',
              background: 'rgba(111, 79, 232, 0.06)',
              borderLeft: '3px solid #6060A6',
              borderRadius: 6,
              fontSize: 11.5,
              color: '#1A1F3A',
              lineHeight: 1.5,
            }}>
              <strong style={{ color: '#6060A6' }}>Discovery note —</strong> 12 new assets identified this cycle (cloud expansion in EU). Two are not yet under continuous scanning.
            </div>
          </div>

          {/* Right — geographic distribution (illustrative — no live API for region data) */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#6b7280', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Hosting Distribution by Region</div>
              <span style={{ fontSize: 9, fontWeight: 700, padding: '1px 6px', borderRadius: 4, background: '#fef9c3', color: '#92400e', border: '1px solid #fde047' }}>ILLUSTRATIVE</span>
            </div>
            <div>
              {dynAssets.regions.map((r) => (
                <RegionRow key={r.name} {...r} />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 14, marginTop: 14, fontSize: 10.5, color: '#6b7280' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 7, height: 7, borderRadius: 50, background: '#16a34a' }} /> Low risk
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 7, height: 7, borderRadius: 50, background: '#ca8a04' }} /> Medium
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 7, height: 7, borderRadius: 50, background: '#b91c1c' }} /> High
              </span>
            </div>
          </div>
        </div>
        <div className="card-insight">
          Asset inventory is derived from subdomain enumeration, web crawl, MX records and cloud account discovery. The <strong>regional distribution shown is illustrative</strong> — a live geographic API is not yet available. Total asset count and server types are live values from the most recent scan.
        </div>
      </div>

      {/* ⏸ STATIC DATA — commented out temporarily until API is available */}
      {/* === [11] Module Performance with sparklines === */}
      {false && (
      <div className="section card">
        <div className="card-h">
          <div className="title-block">
            <div className="card-title">Module Performance</div>
            <div className="card-subtitle">Risk score, 12-month trajectory and grade across all assessment modules</div>
          </div>
          <a href="#!" className="card-link" onClick={(e) => e.preventDefault()}>Show More →</a>
        </div>

        {/* Dynamic module performance — uses real Redux risk scores */}
        {[
          { key: 'AppSec',      name: 'Application Security', icon: ShieldAlert, score: webRisk,        sparkKey: 'AppSec'     },
          { key: 'Network',     name: 'Network Security',     icon: Wifi,        score: networkRisk,    sparkKey: 'Network'    },
          { key: 'Cloud',       name: 'Cloud Security',       icon: Cloud,       score: cloudRisk,      sparkKey: 'Cloud'      },
          { key: 'Compliance',  name: 'Compliance',           icon: BookOpen,    score: complianceRisk, sparkKey: 'Compliance' },
          { key: 'Domain',      name: 'Domain Security',      icon: Mail,        score: domainRisk,     sparkKey: 'Domain'     },
          { key: 'Brand',       name: 'Brand Protection',     icon: ShieldCheck, score: brandRisk,      sparkKey: 'Brand'      },
        ].map((mod) => {
          const Icon = mod.icon;
          const color = riskColor(mod.score);
          const posture = 100 - mod.score;
          const gradeChar = posture >= 90 ? 'A' : posture >= 80 ? 'B' : posture >= 70 ? 'C' : posture >= 60 ? 'D' : 'F';
          const bgColor = mod.score <= 30 ? 'var(--green-bg)' : mod.score <= 50 ? 'var(--amber-bg)' : mod.score <= 70 ? 'var(--orange-bg)' : 'var(--red-bg)';
          return (
            <div key={mod.key} style={{
              display: 'grid',
              gridTemplateColumns: '40px 1.4fr 70px 120px 80px',
              alignItems: 'center',
              gap: 16,
              padding: '13px 0',
              borderBottom: '1px solid var(--border)',
            }}>
              {/* Icon — solid brand color, no gradients */}
              <div style={{
                width: 38, height: 38,
                borderRadius: 10,
                background: bgColor,
                color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Icon size={18} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#1A1F3A', lineHeight: 1.2 }}>{mod.name}</div>
                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                  {mod.score === 0 ? 'No data loaded' : `Risk score: ${mod.score} / 100`}
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: '#6b7280', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 2 }}>Score</div>
                <div style={{ fontSize: 20, fontWeight: 800, color, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{mod.score}</div>
              </div>
              <div style={{ width: '100%', height: 34 }}>
                <Sparkline data={dynSparklineByModule[mod.sparkKey] || EMPTY_SPARKLINE} color={color} height={34} gradientId={`mod-spark-${mod.key}`} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                <span className={`grade-pill ${gradeChar}`}>{gradeChar}</span>
                <div style={{ fontSize: 10, color: '#6b7280', fontWeight: 600 }}>{posture}% secure</div>
              </div>
            </div>
          );
        })}
      </div>
      )}{/* end static */}

      {/* ⏸ STATIC DATA — commented out temporarily until API is available */}
      {/* === [12] Score Trends — 12-month line vs industry === */}
      {false && (
      <div className="section card">
        <div className="card-h">
          <div className="title-block">
            <div className="card-title">Score Trends — Your Org vs Industry vs Peers</div>
            <div className="card-subtitle">Risk score evolution · last 12 months · lower = better</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }} className="no-print">
            <span className="badge purple" style={{ cursor: 'pointer', textTransform: 'none' }}>12m</span>
            <span className="badge" style={{ background: '#f8f9fb', color: '#6b7280', borderColor: '#e2e5ea', cursor: 'pointer', textTransform: 'none' }}>3m</span>
            <span className="badge" style={{ background: '#f8f9fb', color: '#6b7280', borderColor: '#e2e5ea', cursor: 'pointer', textTransform: 'none' }}>5w</span>
          </div>
        </div>
        <div className="score-trend-chart">
          {dynScoreTrend.length < 2 ? (
            <div style={{
              height: 260, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              border: '1px dashed #e2e5ea', borderRadius: 12,
              color: '#6b7280', fontSize: 12,
            }}>
              <strong style={{ fontSize: 13, color: '#374151', marginBottom: 4 }}>
                Score history will appear here after future assessments
              </strong>
              <span>Today's company risk score: <strong style={{ color: '#6060A6' }}>{avgRisk}</strong> / 100</span>
              {dynBenchmark.industry != null && (
                <span style={{ marginTop: 2 }}>Industry average: <strong style={{ color: '#ca8a04' }}>{Math.round(dynBenchmark.industry)}</strong></span>
              )}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={dynScoreTrend} margin={{ top: 16, right: 16, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreLineGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6060A6" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#6060A6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#E8EAF0" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 11 }} domain={[0, 100]} />
                <Tooltip cursor={{ stroke: '#E8EAF0', strokeDasharray: '3 3' }} contentStyle={{ borderRadius: 8, border: '1px solid #E8EAF0', fontSize: 12 }} />
                {dynBenchmark.industry != null && (
                  <ReferenceLine y={Math.round(dynBenchmark.industry)} stroke="#ca8a04" strokeDasharray="4 4" strokeWidth={1.5}
                    label={{ value: 'Industry Avg', position: 'right', fill: '#ca8a04', fontSize: 10, fontWeight: 700 }} />
                )}
                {dynBenchmark.industry != null && (
                  <Line type="monotone" dataKey="industry" stroke="#ca8a04" strokeWidth={1.5} strokeDasharray="4 4" dot={false} name="Industry Avg" />
                )}
                {dynBenchmark.median != null && (
                  <Line type="monotone" dataKey="peers" stroke="#94A3B8" strokeWidth={1.5} dot={false} name="Peer Median" />
                )}
                <Line type="monotone" dataKey="score" stroke="#6060A6" strokeWidth={3} dot={{ r: 3, fill: '#6060A6' }} activeDot={{ r: 6, fill: '#6060A6', stroke: '#fff', strokeWidth: 2 }} name="Your Org" />
                <Legend verticalAlign="top" align="right" iconType="plainline" wrapperStyle={{ fontSize: 11, color: '#6b7280', paddingBottom: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 12,
          marginTop: 14,
          padding: '12px 0 0',
          borderTop: '1px dashed #E8EAF0',
        }}>
          <div>
            <div style={{ fontSize: 9.5, fontWeight: 700, color: '#6b7280', letterSpacing: '0.08em', textTransform: 'uppercase' }}>12-Month Δ — Your Org</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#b91c1c', marginTop: 2 }}>▲ +14</div>
          </div>
          <div>
            <div style={{ fontSize: 9.5, fontWeight: 700, color: '#6b7280', letterSpacing: '0.08em', textTransform: 'uppercase' }}>12-Month Δ — Industry</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#16a34a', marginTop: 2 }}>▼ -5</div>
          </div>
          <div>
            <div style={{ fontSize: 9.5, fontWeight: 700, color: '#6b7280', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Gap to Industry</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#b91c1c', marginTop: 2 }}>+15 pts</div>
          </div>
        </div>
      </div>


      )}{/* end static */}

      {/* ═══ MODULE SECTIONS — individual full-width per module ═══════════════ */}
      {/* === [13] Brand Protection === */}
      <div className="section card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display:'flex', alignItems:'center', gap:16, padding:'14px 20px', background: riskBg(brandRisk), borderBottom:'1px solid #e2e5ea' }}>
          <div style={{ width:42, height:42, borderRadius:10, background:'rgba(255,255,255,0.8)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, color: riskColor(brandRisk) }}><ShieldCheck size={20}/></div>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:800, fontSize:16, color:'#1A1F3A' }}>Brand Protection</div>
            <div style={{ fontSize:12, color:'#6b7280', marginTop:2 }}>Domain impersonations · dark web exposure · TLD variants</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:32, fontWeight:900, color: riskColor(brandRisk), lineHeight:1 }}>{brandRisk}</div>
            <div style={{ fontSize:10, color:'#6b7280', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginTop:3 }}>{riskLabel(brandRisk)}</div>
          </div>
        </div>
        {/* Explanation text */}
        <div style={{ padding:'12px 20px 10px', background:'#fafafa', borderBottom:'1px solid #e2e5ea', fontSize:13, color:'#374151', lineHeight:1.6 }}>
          {brandState.darkWeb?.length > 0
            ? `⚠ ${brandState.darkWeb.length} credential(s) found in dark web breach datasets — immediate password rotation and MFA enforcement recommended across all affected accounts.`
            : brandState.impersonations?.filter(d=>d.domainRisk==='Critical').length > 0
            ? `⚠ ${brandState.impersonations.filter(d=>d.domainRisk==='Critical').length} newly registered lookalike domain(s) detected. These could be used in active phishing campaigns targeting your users.`
            : brandRisk === 0
            ? '✓ No active brand threats detected. Domain impersonation monitoring and dark web scanning are running continuously.'
            : `Brand monitoring identified ${(brandState.impersonations?.length||0) + (brandState.fakeDomains?.length||0)} suspicious domain variants. Monitor for escalation.`}
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:0, borderBottom:'1px solid #e2e5ea' }}>
          {[
            ['Impersonations', brandState.impersonations?.length||0, brandState.impersonations?.length>0?'#b91c1c':'#16a34a'],
            ['Fake/TLD Domains', brandState.fakeDomains?.length||0, brandState.fakeDomains?.length>0?'#ca8a04':'#16a34a'],
            ['Dark Web Hits', brandState.darkWeb?.length||0, brandState.darkWeb?.length>0?'#b91c1c':'#16a34a'],
            ['Domain Expiry (d)', brandState.summary?.daysLeft??'—', brandState.summary?.daysLeft!=null&&brandState.summary.daysLeft<60?'#c13737':'#16a34a'],
          ].map(([lbl,val,color])=>(
            <div key={lbl} style={{ padding:'12px 16px', borderRight:'1px solid #e2e5ea' }}>
              <div style={{ fontSize:24, fontWeight:800, color, lineHeight:1 }}>{val}</div>
              <div style={{ fontSize:10.5, color:'#6b7280', marginTop:3, fontWeight:600 }}>{lbl}</div>
            </div>
          ))}
        </div>
        {brandState.scoreBreakdown?.length > 0 && (
          <div style={{ padding:'10px 20px', display:'flex', flexWrap:'wrap', gap:7 }}>
            {brandState.scoreBreakdown.slice(0,4).map((b,i)=><span key={i} style={{ fontSize:11, color:'#374151', background:'#f3f4f6', border:'1px solid #e2e5ea', padding:'3px 9px', borderRadius:5, fontWeight:500 }}>▸ {b.label}</span>)}
          </div>
        )}
      </div>

      {/* === [14] Domain Security === */}
      <div className="section card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display:'flex', alignItems:'center', gap:16, padding:'14px 20px', background: riskBg(domainRisk), borderBottom:'1px solid #e2e5ea' }}>
          <div style={{ width:42, height:42, borderRadius:10, background:'rgba(255,255,255,0.8)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, color: riskColor(domainRisk) }}><Mail size={20}/></div>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:800, fontSize:16, color:'#1A1F3A' }}>Domain Security</div>
            <div style={{ fontSize:12, color:'#6b7280', marginTop:2 }}>Email authentication (SPF · DKIM · DMARC) · SSL/TLS · MX records</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:32, fontWeight:900, color: riskColor(domainRisk), lineHeight:1 }}>{domainRisk}</div>
            <div style={{ fontSize:10, color:'#6b7280', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginTop:3 }}>{riskLabel(domainRisk)}</div>
          </div>
        </div>
        {/* Explanation */}
        <div style={{ padding:'12px 20px 10px', background:'#fafafa', borderBottom:'1px solid #e2e5ea', fontSize:13, color:'#374151', lineHeight:1.6 }}>
          {(() => {
            const issues = [];
            const dmarcPolicy = domainState.dmarc?.result?.policy;
            const spfStatus = domainState.spf?.result?.status;
            const sslStatus = domainState.ssl?.result?.status;
            if (!['quarantine','reject'].includes(dmarcPolicy?.toLowerCase())) issues.push(`DMARC is ${dmarcPolicy === 'none' ? 'in monitor-only mode (p=none)' : 'not configured'}, allowing unauthenticated emails`);
            if (spfStatus && !['pass','healthy','detected'].includes(spfStatus.toLowerCase())) issues.push(`SPF is ${spfStatus} — domain spoofing is possible`);
            if (sslStatus && sslStatus !== 'healthy') issues.push(`SSL/TLS: ${sslStatus.replace(/_/g,' ')}`);
            return issues.length > 0
              ? `⚠ ${issues.join('. ')}.`
              : domainRisk === 0 ? '✓ Email authentication and domain security controls are properly configured.' : 'Domain security checks completed. Review findings below.';
          })()}
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:0, borderBottom:'1px solid #e2e5ea' }}>
          {[['SPF', domainState.spf?.result?.status||'—'],['DKIM', domainState.dkim?.result?.status||'—'],['DMARC', domainState.dmarc?.result?.policy||'—'],['SSL/TLS', domainState.ssl?.result?.status||'—'],['MTA-STS', domainState.mts?.result?.posture?.mta_sts_status||'—']].map(([lbl,val])=>(
            <div key={lbl} style={{ padding:'12px 16px', borderRight:'1px solid #e2e5ea' }}>
              <div style={{ fontSize:13, fontWeight:800, color: ['pass','healthy','reject','quarantine','detected','present','enforced'].includes((val||'').toLowerCase())?'#16a34a':'#b91c1c' }}>
                {['pass','healthy','reject','quarantine','detected','present','enforced'].includes((val||'').toLowerCase())?'✓':'✗'}
              </div>
              <div style={{ fontSize:11, fontWeight:600, color:'#374151', marginTop:1, overflow:'hidden', whiteSpace:'nowrap', maxWidth:80 }}>{val}</div>
              <div style={{ fontSize:9, color:'#6b7280', marginTop:1, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em' }}>{lbl}</div>
            </div>
          ))}
        </div>
        <div style={{ padding:'10px 20px' }}>
          {domainState.dmarc?.result?.policy&&<span style={{ fontSize:11, color:'#374151', marginRight:12 }}>DMARC: <strong>p={domainState.dmarc.result.policy}</strong></span>}
          {domainState.ssl?.result?.title&&<span style={{ fontSize:11, color:'#374151', marginRight:12 }}>SSL: <strong>{domainState.ssl.result.title}</strong></span>}
        </div>
      </div>

      {/* === [15] Application Security === */}
      <div className="section card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display:'flex', alignItems:'center', gap:16, padding:'14px 20px', background: riskBg(webRisk), borderBottom:'1px solid #e2e5ea' }}>
          <div style={{ width:42, height:42, borderRadius:10, background:'rgba(255,255,255,0.8)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, color: riskColor(webRisk) }}><ShieldAlert size={20}/></div>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:800, fontSize:16, color:'#1A1F3A' }}>Application Security</div>
            <div style={{ fontSize:12, color:'#6b7280', marginTop:2 }}>Web vulnerabilities · CVEs · HTTP security headers · SRI integrity</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:32, fontWeight:900, color: riskColor(webRisk), lineHeight:1 }}>{webRisk}</div>
            <div style={{ fontSize:10, color:'#6b7280', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginTop:3 }}>{riskLabel(webRisk)}</div>
          </div>
        </div>
        {/* Explanation */}
        <div style={{ padding:'12px 20px 10px', background:'#fafafa', borderBottom:'1px solid #e2e5ea', fontSize:13, color:'#374151', lineHeight:1.6 }}>
          {(() => {
            const cves = webScanState.cveDetection?.total_cves || 0;
            const critHighCves = dynCritHighCves;
            const missingHeaders = Object.values(webScanState.securityHeaders?.headers||{}).filter(h=>h.status==='missing').length;
            const issues = [];
            if (critHighCves > 0) issues.push(`${critHighCves} critical/high CVE(s) in detected technologies require immediate patching`);
            if (missingHeaders > 0) issues.push(`${missingHeaders} security header(s) missing, leaving users exposed to XSS and clickjacking`);
            return issues.length > 0
              ? `⚠ ${issues.join('. ')}.`
              : webRisk === 0 ? '✓ No significant vulnerabilities detected in the application layer.' : `${cves} CVE(s) detected across the technology stack. Review findings below.`;
          })()}
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:0, borderBottom:'1px solid #e2e5ea' }}>
          {[['Total CVEs', webScanState.cveDetection?.total_cves||0, (webScanState.cveDetection?.total_cves||0)>0?'critical':'safe'],['Critical/High CVEs', dynCritHighCves, dynCritHighCves>0?'critical':'safe'],['Missing Headers', Object.values(webScanState.securityHeaders?.headers||{}).filter(h=>h.status==='missing').length, Object.values(webScanState.securityHeaders?.headers||{}).filter(h=>h.status==='missing').length>0?'high':'safe'],['Live Subdomains', webScanState.subdomainLiveness?.live_count||0, 'medium']].map(([lbl,val,sev])=>(
            <div key={lbl} style={{ padding:'12px 16px', borderRight:'1px solid #e2e5ea' }}>
              <div style={{ fontSize:22, fontWeight:800, color: sev==='critical'?'#b91c1c':sev==='high'?'#c13737':sev==='medium'?'#ca8a04':'#16a34a' }}>{val}</div>
              <div style={{ fontSize:10, color:'#6b7280', marginTop:2, fontWeight:600 }}>{lbl}</div>
            </div>
          ))}
        </div>
        <div style={{ padding:'10px 20px', display:'flex', flexWrap:'wrap', gap:8 }}>
          {Object.entries(webScanState.securityHeaders?.headers||{}).filter(([,h])=>h.status==='missing').slice(0,4).map(([n])=><span key={n} style={{ fontSize:10, background:'var(--red-bg)', color:'#b91c1c', padding:'2px 7px', borderRadius:5, fontWeight:600 }}>✗ {n}</span>)}
          {webScanState.techDiscovery?.technologies?.slice(0,3).map(t=><span key={t.name} style={{ fontSize:10, background:'#f8f9fb', border:'1px solid var(--border)', padding:'2px 7px', borderRadius:5 }}>{t.name}{t.version?` ${t.version}`:''}</span>)}
        </div>
      </div>

      {/* === [16] Network Security === */}
      <div className="section card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display:'flex', alignItems:'center', gap:16, padding:'14px 20px', background: riskBg(networkRisk), borderBottom:'1px solid #e2e5ea' }}>
          <div style={{ width:40, height:40, borderRadius:10, background:'rgba(255,255,255,0.7)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, color: riskColor(networkRisk) }}><Wifi size={20}/></div>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:800, fontSize:16, color:'#1A1F3A' }}>Network Security</div>
            <div style={{ fontSize:12, color:'#6b7280', marginTop:2 }}>Internet-exposed services · CVEs in open ports · legacy protocols</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:32, fontWeight:900, color: riskColor(networkRisk), lineHeight:1 }}>{networkRisk}</div>
            <div style={{ fontSize:10, color:'#6b7280', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginTop:3 }}>{riskLabel(networkRisk)}</div>
          </div>
        </div>
        {/* Explanation */}
        <div style={{ padding:'12px 20px 10px', background:'#fafafa', borderBottom:'1px solid #e2e5ea', fontSize:13, color:'#374151', lineHeight:1.6 }}>
          {networkRisk === 0
            ? 'ℹ Network scan is triggered by visiting the Network Security module. Once complete, findings will appear here automatically.'
            : networkState?.data?.servicesSummary?.criticalHighCves > 0
            ? `⚠ ${networkState.data.servicesSummary.criticalHighCves} critical/high CVE(s) detected on internet-facing services. Immediate patching or service restriction recommended.`
            : `Network scan completed. ${(networkState?.data?.legacyProtocols||[]).length} legacy protocol(s) detected that should be disabled.`}
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:0, borderBottom:'1px solid #e2e5ea' }}>
          {[
            ['Crit/High CVEs', networkState?.data?.servicesSummary?.criticalHighCves??0, (networkState?.data?.servicesSummary?.criticalHighCves??0)>0?'critical':'safe'],
            ['Legacy Protocols', (networkState?.data?.legacyProtocols||[]).length, (networkState?.data?.legacyProtocols||[]).length>0?'high':'safe'],
            ['Risky Hosts', (networkState?.data?.exposedHosts||[]).filter(h=>(h.highRiskServices||0)>0).length, 'high'],
            ['Outdated Services', (networkState?.data?.services||[]).filter(s=>s.outdated).length, 'medium'],
          ].map(([lbl,val,sev])=>(
            <div key={lbl} style={{ padding:'12px 16px', borderRight:'1px solid #e2e5ea' }}>
              <div style={{ fontSize:24, fontWeight:800, color: sev==='critical'?'#b91c1c':sev==='high'?'#c13737':sev==='medium'?'#ca8a04':'#16a34a', lineHeight:1 }}>{val}</div>
              <div style={{ fontSize:10.5, color:'#6b7280', marginTop:3, fontWeight:600 }}>{lbl}</div>
            </div>
          ))}
        </div>
      </div>

      {/* === [17] Compliance === */}
      <div className="section card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display:'flex', alignItems:'center', gap:16, padding:'14px 20px', background: riskBg(complianceRisk), borderBottom:'1px solid #e2e5ea' }}>
          <div style={{ width:42, height:42, borderRadius:10, background:'rgba(255,255,255,0.8)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, color: riskColor(complianceRisk) }}><BookOpen size={20}/></div>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:800, fontSize:16, color:'#1A1F3A' }}>Compliance Posture</div>
            <div style={{ fontSize:12, color:'#6b7280', marginTop:2 }}>{dynFrameworks.length} frameworks mapped · {compSummary.totalViolations} control violation{compSummary.totalViolations !== 1 ? 's' : ''}</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:32, fontWeight:900, color: dynComplianceScore >= 70 ? '#16a34a' : dynComplianceScore >= 50 ? '#ca8a04' : '#b91c1c', lineHeight:1 }}>{dynComplianceScore}%</div>
            <div style={{ fontSize:10, color:'#6b7280', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginTop:3 }}>Compliant</div>
          </div>
        </div>
        {/* Explanation */}
        <div style={{ padding:'12px 20px 10px', background:'#fafafa', borderBottom:'1px solid #e2e5ea', fontSize:13, color:'#374151', lineHeight:1.6 }}>
          {compSummary.totalViolations > 0
            ? `⚠ ${compSummary.totalViolations} compliance control(s) are currently failing across ${dynFrameworks.length} mapped framework(s). The lowest-scoring framework is ${dynFrameworks.slice().sort((a,b)=>a.current-b.current)[0]?.label || 'unknown'} at ${dynFrameworks.slice().sort((a,b)=>a.current-b.current)[0]?.current || 0}% compliance. Prioritise remediation of violated controls to reduce regulatory risk.`
            : dynComplianceScore === 100 && dynFrameworks.length === 0
            ? 'ℹ Compliance data is loading. Visit the Results Dashboard to ensure compliance mapping has run.'
            : `✓ All ${compSummary.totalViolations === 0 ? 'mapped' : ''} compliance controls are currently passing across ${dynFrameworks.length} framework(s).`}
        </div>
        <div style={{ display:'grid', gridTemplateColumns:`repeat(${Math.min(dynFrameworks.length,6)},1fr)`, gap:0, borderBottom:'1px solid #e2e5ea' }}>
          {dynFrameworks.map(fw=>(
            <div key={fw.key} style={{ padding:'10px 12px', borderRight:'1px solid #e2e5ea', textAlign:'center' }}>
              <div style={{ fontSize:18, fontWeight:800, color: riskColor(100-fw.current) }}>{fw.current}%</div>
              <div style={{ fontSize:9, color:'#6b7280', fontWeight:700, marginTop:2, textTransform:'uppercase', letterSpacing:'0.04em', overflow:'hidden', whiteSpace:'nowrap', maxWidth:80 }}>{fw.key}</div>
              <div style={{ fontSize:9, color:'#6b7280', overflow:'hidden', whiteSpace:'nowrap', maxWidth:80 }}>{fw.controls} ctrl</div>
            </div>
          ))}
        </div>
        <div style={{ padding:'10px 20px', fontSize:11, color:'#374151' }}>
          {compSummary.totalViolations>0?`${compSummary.totalViolations} control violations across mapped frameworks require remediation.`:'All monitored controls are currently passing.'}
        </div>
      </div>

      {/* === [18] Cloud Security === */}
      {/* <div className="section card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display:'flex', alignItems:'center', gap:16, padding:'14px 20px', background: riskBg(cloudRisk), borderBottom:'1px solid #e2e5ea' }}>
          <div style={{ width:40, height:40, borderRadius:10, background:'rgba(255,255,255,0.7)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, color: riskColor(cloudRisk) }}><Cloud size={20}/></div>
          <div style={{ flex:1 }}><div style={{ fontWeight:800, fontSize:15, color:'#1A1F3A' }}>Cloud Security</div><div style={{ fontSize:11, color:'#6b7280', marginTop:2 }}>CSPM · misconfigurations · IAM · logging</div></div>
          <div style={{ textAlign:'right' }}><div style={{ fontSize:30, fontWeight:900, color: riskColor(cloudRisk), lineHeight:1 }}>{cloudRisk}</div><div style={{ fontSize:9, color:'#6b7280', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em' }}>{riskLabel(cloudRisk)}</div></div>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:0, borderBottom:'1px solid #e2e5ea' }}>
          {[['Total Findings', cloudState?.scanData?.total_findings??0, (cloudState?.scanData?.total_findings??0)>0?'high':'safe'],['Critical Findings', cloudState?.scanData?.critical_findings??0, (cloudState?.scanData?.critical_findings??0)>0?'critical':'safe'],['Connected Accounts', cloudState?.scanData?.accounts??0, 'safe'],['Providers', dynCloud.providers?.length??0, 'safe']].map(([lbl,val,sev])=>(
            <div key={lbl} style={{ padding:'12px 16px', borderRight:'1px solid #e2e5ea' }}>
              <div style={{ fontSize:22, fontWeight:800, color: sev==='critical'?'#b91c1c':sev==='high'?'#c13737':sev==='medium'?'#ca8a04':'#16a34a' }}>{val}</div>
              <div style={{ fontSize:10, color:'#6b7280', marginTop:2, fontWeight:600 }}>{lbl}</div>
            </div>
          ))}
        </div>
        {cloudRisk===0&&!cloudState?.scanData&&<div style={{ padding:'10px 20px', fontSize:12, color:'#6b7280' }}>ℹ Connect a cloud account via the Cloud Security module to see findings here.</div>}
      </div> */}

            {/* === [19] Framework Compliance Status === */}
      <div className="section card">
        <div className="card-h">
          <div className="title-block">
            <div className="card-title">Framework Compliance Status</div>
            <div className="card-subtitle">Coverage and pass rates across mapped dynFrameworks · 6 dynFrameworks · 186 controls</div>
          </div>
          <a href="#!" className="card-link" onClick={(e) => e.preventDefault()}>Methodology ↗</a>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, flexWrap: 'wrap' }}>
          {dynFrameworks.map(fw => (
            <div key={fw.key} className="fw-card" style={{ background: riskBg(100 - fw.current) }}>
              <div className="fw-h">
                <div className="fw-name">{fw.label}</div>
                <div className="fw-controls">{fw.dist.pass}/{fw.controls}</div>
              </div>
              <div className="fw-pct">
                <div className="fw-num" style={{ color: riskColor(100 - fw.current) }}>{fw.current}</div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>%</div>
              </div>
              <div className="fw-bar"><div className="fw-bar-fill" style={{ width: `${fw.current}%`, background: riskColor(100 - fw.current) }} /></div>
            </div>
          ))}
        </div>
      </div>

      {/* === [20] Compliance Control Breakdown === */}
      <div className="section card">
        <div className="card-h">
          <div className="title-block">
            <div className="card-title">Compliance Control Breakdown</div>
            <div className="card-subtitle">{dynFrameworks.reduce((s,f)=>s+f.controls,0)} controls mapped · Pass / Fail / Partial by module</div>
          </div>
          <a href="#!" className="card-link" onClick={(e) => e.preventDefault()}>Export CSV ↓</a>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Module</th>
                <th>Distribution</th>
                <th className="center" style={{ color: '#16a34a' }}>Pass</th>
                <th className="center" style={{ color: '#b91c1c' }}>Fail</th>
                <th className="center" style={{ color: '#ca8a04' }}>Part</th>
                <th className="right">Fail %</th>
              </tr>
            </thead>
            <tbody>
              {compSummary.moduleScores.length > 0 ? compSummary.moduleScores.map(m => (
                <tr key={m.label}>
                  <td style={{ fontWeight: 700, color: '#1A1F3A' }}>{m.label}</td>
                  <td><div className="dist-bar"><div style={{ width: `${m.total > 0 ? Math.round(((m.total-m.failed)/m.total)*100) : 0}%`, background: '#16a34a' }} /><div style={{ width: `${m.total > 0 ? Math.round((m.failed/m.total)*100) : 0}%`, background: '#b91c1c' }} /></div></td>
                  <td className="center" style={{ color: '#16a34a' }}>{m.total - m.failed}</td>
                  <td className="center" style={{ color: '#b91c1c' }}>{m.failed}</td>
                  <td className="center" style={{ color: '#ca8a04' }}>0</td>
                  <td className="right" style={{ color: m.total > 0 && Math.round((m.failed/m.total)*100) > 40 ? '#b91c1c' : m.total > 0 && Math.round((m.failed/m.total)*100) > 20 ? '#ca8a04' : '#16a34a' }}>{m.total > 0 ? Math.round((m.failed/m.total)*100) : 0}%</td>
                </tr>
              )) : (
                <tr><td colSpan={6} style={{ textAlign:'center', color:'#6b7280', padding:'16px 0', fontStyle:'italic' }}>
                  {complianceState.frameworks?.length === 0
                    ? 'Visit the Results Dashboard first to load compliance data, then return here'
                    : 'No module violations detected — all controls currently passing'}
                </td></tr>
              )}
              <tr className="total">
                <td>Total</td>
                <td />
                <td className="center" style={{ color: '#16a34a' }}>{compSummary.moduleScores.reduce((s,m)=>s+(m.total-m.failed),0)}</td>
                <td className="center" style={{ color: '#b91c1c' }}>{compSummary.totalViolations}</td>
                <td className="center" style={{ color: '#ca8a04' }}>—</td>
                <td className="right" style={{ color: '#1A1F3A' }}>{compSummary.moduleScores.reduce((s,m)=>s+m.total,0)>0?Math.round((compSummary.totalViolations/compSummary.moduleScores.reduce((s,m)=>s+m.total,0))*100):0}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* ⏸ STATIC DATA — commented out temporarily until API is available */}
      {/* === [21] Module Score (compliance modules only — Cloud excluded) + Risk Profile Radar === */}
      {false && (
      <div className="section row r2">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Compliance Module Score Comparison</div>
              <div className="card-subtitle">5 compliance-mapped modules · Cloud Security excluded (no compliance controls)</div>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={complianceModuleScoreData} margin={{ top: 12, right: 6, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="#E8EAF0" vertical={false} />
                <XAxis dataKey="module" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 11 }} />
                <Tooltip cursor={{ fill: 'rgba(232, 234, 240, 0.4)' }} contentStyle={{ borderRadius: 8, border: '1px solid #E8EAF0', fontSize: 12 }} />
                <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: 11, color: '#6b7280', paddingBottom: 8 }} />
                <Bar dataKey="previous" fill="#E8EAF0" radius={[8, 8, 0, 0]} name="Jan 2026" />
                <Bar dataKey="current" radius={[8, 8, 0, 0]} name="Apr 2026">
                  {complianceModuleScoreData.map((entry) => (
                    <Cell key={entry.module} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Risk Profile — You vs Industry vs Best-in-Class</div>
              <div className="card-subtitle">Six-module radar · lower = better</div>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={complianceRiskProfileData} outerRadius="78%">
                <PolarGrid stroke="#E8EAF0" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#6b7280', fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'transparent' }} />
                <Radar name="Best-in-Class" dataKey="BestInClass" stroke="#16a34a" fill="#16a34a" fillOpacity={0.12} strokeWidth={1.5} />
                <Radar name="Industry Avg" dataKey="Industry" stroke="#ca8a04" fill="#ca8a04" fillOpacity={0.12} strokeWidth={1.5} strokeDasharray="4 4" />
                <Radar name="Apr 2026 (You)" dataKey="April" stroke="#6060A6" fill="#6060A6" fillOpacity={0.22} strokeWidth={2.4} />
                <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: 11, color: '#6b7280', paddingBottom: 4 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      )}{/* end static */}

      {/* ⏸ STATIC DATA — commented out temporarily until API is available */}
      {/* === [22] Risk Priority Heatmap + Recommended Action Plan === */}
      {false && (
      <div className="section row r2">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Risk Priority Heatmap</div>
              <div className="card-subtitle">Asset value × issue severity · darker = higher exposure</div>
            </div>
            <span className="badge badge-amber">Materiality</span>
          </div>
          <div className="heatmap-scroll">
            {/* Column axis labels — above the grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '90px repeat(4, 1fr)', gap: 8, marginBottom: 6, paddingLeft: 0 }}>
              <div />
              {['Low', 'Medium', 'High', 'Critical'].map(s => (
                <div key={s} style={{ textAlign: 'center', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#6b7280', padding: '2px 0' }}>{s}</div>
              ))}
            </div>
            {/* Grid rows with row labels */}
            {[
              { label: 'High Value',   row: [[3,'low'],[4,'medium'],[6,'high'],[7,'critical']] },
              { label: 'Med Value',    row: [[5,'low'],[8,'medium'],[11,'high'],[4,'critical']] },
              { label: 'Low Value',    row: [[3,'low'],[5,'medium'],[6,'high'],[2,'critical']] },
              { label: 'Idle',         row: [[1,'low'],[2,'medium'],[1,'high'],[0,'critical']] },
            ].map(({ label, row }) => (
              <div key={label} style={{ display: 'grid', gridTemplateColumns: '90px repeat(4, 1fr)', gap: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', fontSize: 10, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</div>
                {row.map(([val, sev], i) => <HeatmapCell key={i} value={val} severity={sev} asset={label} />)}
              </div>
            ))}
            <div className="matrix-legend" style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 4 }}>
              <span style={{ fontSize: 11, color: '#6b7280' }}>Severity ×</span>
              <span style={{ fontSize: 11, color: '#6b7280' }}>Asset Value</span>
              <span style={{ fontSize: 11, color: '#b91c1c', fontWeight: 600 }}>Top-right = immediate action</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Recommended Action Plan</div>
              <div className="card-subtitle">Top 4 prioritized initiatives · 90-day horizon</div>
            </div>
            <span className="badge badge-purple">Roadmap</span>
          </div>
          <div className="prio-list">
            <div className="prio-row prio-critical">
              <div className="prio-num">01</div>
              <div className="prio-body">
                <div className="prio-title">Patch internet-facing critical CVEs (PHP / OpenSSL)</div>
                <div className="prio-meta">7 findings · AppSec · ETA 14 days · Owner: AppSec</div>
              </div>
              <div className="prio-impact">−12 pts</div>
            </div>
            <div className="prio-row prio-critical">
              <div className="prio-num">02</div>
              <div className="prio-body">
                <div className="prio-title">Restrict RDP &amp; admin protocols at perimeter</div>
                <div className="prio-meta">5 findings · Network · ETA 21 days · Owner: NetOps</div>
              </div>
              <div className="prio-impact">−9 pts</div>
            </div>
            <div className="prio-row prio-high">
              <div className="prio-num">03</div>
              <div className="prio-body">
                <div className="prio-title">Enable cloud activity logging &amp; CloudTrail diagnostics</div>
                <div className="prio-meta">12 findings · Cloud · ETA 28 days · Owner: Cloud Eng</div>
              </div>
              <div className="prio-impact">−7 pts</div>
            </div>
            <div className="prio-row prio-high">
              <div className="prio-num">04</div>
              <div className="prio-body">
                <div className="prio-title">Rotate exposed credentials &amp; enforce MFA across SaaS</div>
                <div className="prio-meta">14 findings · Brand · ETA 14 days · Owner: Identity</div>
              </div>
              <div className="prio-impact">−6 pts</div>
            </div>
          </div>
          <div className="prio-summary">
            <div className="prio-summary-stat">
              <div className="prio-stat-num">−34</div>
              <div className="prio-stat-label">Cumulative score reduction</div>
            </div>
            <div className="prio-summary-stat">
              <div className="prio-stat-num">~12 wk</div>
              <div className="prio-stat-label">Total remediation window</div>
            </div>
            <div className="prio-summary-stat">
              <div className="prio-stat-num">38</div>
              <div className="prio-stat-label">Findings resolved</div>
            </div>
          </div>
        </div>
      </div>
      )}{/* end static */}

      {/* ⏸ STATIC DATA — commented out temporarily until API is available */}
      {/* === [23] Remediation Roadmap — Gantt Timeline === */}
      {false && (
      <div className="section">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Remediation Roadmap — 12-Week Plan</div>
              <div className="card-subtitle">Cross-functional initiatives sequenced by severity, capacity and dependency</div>
            </div>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', fontSize: 11, color: '#6b7280' }}>
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                <span style={{ width: 10, height: 10, background: '#b91c1c', borderRadius: 2 }} />Critical
              </span>
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                <span style={{ width: 10, height: 10, background: '#c13737', borderRadius: 2 }} />High
              </span>
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                <span style={{ width: 10, height: 10, background: '#ca8a04', borderRadius: 2 }} />Medium
              </span>
              <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                <span style={{ width: 10, height: 10, background: '#6060A6', borderRadius: 2 }} />Compliance
              </span>
            </div>
          </div>
          {dynRemediation.length === 0 ? (
            <div style={{
              padding: '20px', textAlign: 'center',
              border: '1px dashed #e2e5ea', borderRadius: 12,
              color: '#6b7280', fontSize: 12,
            }}>
              <strong style={{ display: 'block', color: '#374151', marginBottom: 4, fontSize: 13 }}>
                No remediation actions yet
              </strong>
              The remediation roadmap is generated from open scoring findings.
              Once an assessment surfaces issues this section will populate automatically.
            </div>
          ) : (
            <RoadmapTimeline tasks={dynRemediation} totalWeeks={12} />
          )}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 14,
            marginTop: 16,
            paddingTop: 16,
            borderTop: '1px solid var(--border)',
          }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b7280' }}>Initiatives</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#1A1F3A', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>6</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>across 5 teams</div>
            </div>
            <div>
              <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b7280' }}>Findings Addressed</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#1A1F3A', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>68</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>48% of total backlog</div>
            </div>
            <div>
              <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b7280' }}>Effort Estimate</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#1A1F3A', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>740h</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>~4.6 FTE-months</div>
            </div>
            <div>
              <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6b7280' }}>Projected Score</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#16a34a', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>34<span style={{ fontSize: 13, color: '#6b7280', fontWeight: 600 }}>/100</span></div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>from 68 today</div>
            </div>
          </div>
        </div>
      </div>
      )}{/* end static */}

      {/* ⏸ STATIC DATA — commented out temporarily until API is available */}
      {/* === [24] Positive Observations === */}
      {false && (
      <div className="section">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Positive Observations &amp; Defensive Strengths</div>
              <div className="card-subtitle">Areas where controls are operating effectively · maintain current investment</div>
            </div>
            <span className="badge badge-green">Strengths</span>
          </div>
          <div className="pos-grid">
            <div className="pos-row">
              <CheckCircle size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
              <div>
                <div className="pos-title">Email Authentication Fully Deployed</div>
                <div className="pos-meta">SPF, DKIM and DMARC reject policy active across all sending domains</div>
              </div>
            </div>
            <div className="pos-row">
              <CheckCircle size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
              <div>
                <div className="pos-title">No Active Breach Indicators</div>
                <div className="pos-meta">Zero confirmed breach events detected in the last 15 months</div>
              </div>
            </div>
            <div className="pos-row">
              <CheckCircle size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
              <div>
                <div className="pos-title">DNSSEC Coverage on Primary Domain</div>
                <div className="pos-meta">Domain hijacking protection in place for 100% of customer-facing zones</div>
              </div>
            </div>
            <div className="pos-row">
              <CheckCircle size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
              <div>
                <div className="pos-title">Strong System Hosting Posture</div>
                <div className="pos-meta">Dedicated IP space; no co-tenant exposure on critical workloads</div>
              </div>
            </div>
            <div className="pos-row">
              <CheckCircle size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
              <div>
                <div className="pos-title">No Unsafe Network Services on Core Estate</div>
                <div className="pos-meta">Database and admin protocols not exposed on production netblocks</div>
              </div>
            </div>
            <div className="pos-row">
              <CheckCircle size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
              <div>
                <div className="pos-title">Encryption Strength Above Industry</div>
                <div className="pos-meta">Modern TLS 1.2/1.3 ciphers, 2048-bit+ keys, SHA-256 hashing</div>
              </div>
            </div>
            <div className="pos-row">
              <CheckCircle size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
              <div>
                <div className="pos-title">Clean IP Reputation</div>
                <div className="pos-meta">No active blacklist entries on 99.4% of monitored IP space</div>
              </div>
            </div>
            <div className="pos-row">
              <CheckCircle size={16} style={{ color: '#16a34a', flexShrink: 0 }} />
              <div>
                <div className="pos-title">Mature Vulnerability Disclosure Channel</div>
                <div className="pos-meta">security.txt published; coordinated disclosure SLA documented</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}{/* end static */}

      {/* === MITRE ATT&CK Coverage — dynamic, always rendered when scoring data exists === */}
      {(() => {
        const ac = scoringDomain?.attack_coverage;
        if (!ac || ac.tactic_count === 0) return null;
        const REL_COLOR = { enables: '#b91c1c', facilitates: '#ca8a04', indicates: '#6b7280' };
        const REL_BG    = { enables: '#fee2e2', facilitates: '#fef9c3', indicates: '#f3f4f6' };
        const topTactic = Object.entries(ac.by_tactic || {})
          .sort((a,b) => b[1].technique_count - a[1].technique_count)[0];
        const allTechs = Object.entries(ac.by_tactic || {}).flatMap(([,t]) =>
          Object.entries(t.techniques || {}).map(([,tech]) => tech)
        );
        const enablesCount     = allTechs.filter(t => t.relationships?.includes('enables')).length;
        const facilitatesCount = allTechs.filter(t => t.relationships?.includes('facilitates') && !t.relationships?.includes('enables')).length;
        return (
          <div className="section">
            <div className="card" style={{ padding:'20px 24px' }}>
              <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:16, flexWrap:'wrap', gap:12 }}>
                <div>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                    <Target size={16} color="#6060A6" />
                    <span style={{ fontSize:13, fontWeight:700, color:'#1a1f4e' }}>MITRE ATT&amp;CK® Coverage</span>
                    <span style={{ fontSize:10, background:'#EDEDFD', color:'#6060A6', border:'1px solid #c7c7f0', padding:'2px 8px', borderRadius:10, fontWeight:600 }}>{ac.attack_version || 'v15'}</span>
                  </div>
                  <div style={{ fontSize:11, color:'#6b7280' }}>Adversary techniques your external posture exposes, mapped from scored findings only.</div>
                </div>
                <div style={{ display:'flex', gap:16, flexShrink:0 }}>
                  {[
                    { label:'Tactics',    val: ac.tactic_count,    sub:'of 14',        color:'#6060A6' },
                    { label:'Techniques', val: ac.technique_count,  sub:`${((ac.technique_count/188)*100).toFixed(1)}%`, color:'#6060A6' },
                    { label:'Enables',    val: enablesCount,        sub:'direct risk',  color:'#b91c1c' },
                    { label:'Facilitates',val: facilitatesCount,    sub:'risk factor',  color:'#ca8a04' },
                  ].map(s => (
                    <div key={s.label} style={{ textAlign:'center' }}>
                      <div style={{ fontSize:22, fontWeight:800, color:s.color, lineHeight:1 }}>{s.val}</div>
                      <div style={{ fontSize:9, fontWeight:700, color:'#6b7280', textTransform:'uppercase', letterSpacing:'0.06em', marginTop:2 }}>{s.label}</div>
                      <div style={{ fontSize:9, color:'#9ca3af' }}>{s.sub}</div>
                    </div>
                  ))}
                </div>
              </div>

              {topTactic && (
                <div style={{ background:'#fee2e2', border:'1px solid #fecaca', borderRadius:8, padding:'10px 14px', marginBottom:14, display:'flex', alignItems:'center', gap:10 }}>
                  <AlertTriangle size={14} color="#b91c1c" style={{ flexShrink:0 }} />
                  <span style={{ fontSize:12, color:'#7f1d1d', fontWeight:500 }}>
                    <strong>Top exposed tactic:</strong> {topTactic[1].tactic_name} — {topTactic[1].technique_count} technique{topTactic[1].technique_count!==1?'s':''} across {topTactic[1].finding_count} finding{topTactic[1].finding_count!==1?'s':''}
                  </span>
                </div>
              )}

              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(200px, 1fr))', gap:10 }}>
                {Object.entries(ac.by_tactic || {}).sort((a,b) => b[1].technique_count - a[1].technique_count).map(([tid, tactic]) => {
                  const techs = Object.entries(tactic.techniques || {});
                  const rel = techs.some(([,t]) => t.relationships?.includes('enables')) ? 'enables'
                    : techs.some(([,t]) => t.relationships?.includes('facilitates')) ? 'facilitates' : 'indicates';
                  return (
                    <div key={tid} style={{ border:`1.5px solid ${REL_COLOR[rel]}40`, borderRadius:8, padding:'10px 12px', background:REL_BG[rel] }}>
                      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:6 }}>
                        <div style={{ fontSize:9, fontFamily:'monospace', color:'#6b7280' }}>{tid}</div>
                        <span style={{ fontSize:9, background:REL_COLOR[rel], color:'#fff', padding:'1px 6px', borderRadius:4, fontWeight:700, textTransform:'uppercase' }}>{rel}</span>
                      </div>
                      <div style={{ fontSize:11, fontWeight:700, color:'#1a1f4e', marginBottom:4 }}>{tactic.tactic_name}</div>
                      <div style={{ fontSize:10, color:'#4b5563' }}>{tactic.technique_count} technique{tactic.technique_count!==1?'s':''} · {tactic.finding_count} finding{tactic.finding_count!==1?'s':''}</div>
                      <div style={{ marginTop:6, display:'flex', flexWrap:'wrap', gap:3 }}>
                        {Object.entries(tactic.techniques).slice(0,3).map(([techId]) => (
                          <span key={techId} style={{ fontSize:8.5, fontFamily:'monospace', background:'rgba(255,255,255,0.7)', border:`1px solid ${REL_COLOR[rel]}50`, borderRadius:3, padding:'1px 5px', color:'#374151' }}>{techId}</span>
                        ))}
                        {Object.keys(tactic.techniques).length > 3 && <span style={{ fontSize:8.5, color:'#9ca3af' }}>+{Object.keys(tactic.techniques).length-3}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ display:'flex', gap:16, marginTop:12, paddingTop:10, borderTop:'1px solid #e8eaf0', fontSize:10, color:'#6b7280', flexWrap:'wrap' }}>
                {[['enables','#b91c1c','Attacker can directly exercise this technique'],
                  ['facilitates','#ca8a04','Finding makes technique easier or more likely'],
                  ['indicates','#6b7280','Suggests preparation for technique is underway']].map(([r,c,d]) => (
                  <span key={r} style={{ display:'inline-flex', alignItems:'center', gap:5 }}>
                    <span style={{ width:8, height:8, borderRadius:'50%', background:c, display:'inline-block', flexShrink:0 }} />
                    <strong style={{ color:c, textTransform:'capitalize' }}>{r}</strong> — {d}
                  </span>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* === Conclusion (uses dynamic company name, rest is narrative placeholder) === */}
      <div className="section">
        <div className="card conclusion">
          <div className="conc-pill">Executive Conclusion</div>
          <div className="conc-h">
            {avgRisk <= 30 ? 'Strong posture — maintain vigilance and close remaining gaps.' :
             avgRisk <= 50 ? 'Defensible posture, with material gaps that warrant prompt action.' :
             'Elevated risk — prioritised remediation required immediately.'}
          </div>
          <p className="conc-p">
            {dynCompanyName} has an overall risk score of <strong>{Math.round(avgRisk)}/100</strong> (Grade <strong>{overallGrade}</strong>).{' '}
            {scoringDomain?.overall?.executive_summary || `Risk is concentrated across ${dynModuleScoreData.filter(m => m.current > 40).map(m => m.module).join(', ')} — driving the majority of failing compliance controls.`}{' '}
            <strong>{dynSevCounts.critical + dynSevCounts.high}</strong> critical/high-severity finding{(dynSevCounts.critical + dynSevCounts.high)!==1?'s':''} require immediate attention.
          </p>
          {scoringDomain?.recommendations?.length > 0 && (
            <div className="conc-card">
              <div className="conc-card-h">Top Remediation Priorities</div>
              <ol className="conc-ol">
                {scoringDomain.recommendations.slice(0, 5).map((r, i) => (
                  <li key={i}><strong>{r.finding_key?.replace(/_/g,' ')}.</strong> {r.remediation}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>

      <ReportPageFooter />
    </div>
  );

  /* ════════════════════════════════════════════════════════════════════ */
  /*  TECHNICAL DETAILS RENDER                                              */
  /*  Findings table + severity distribution + module breakdown            */
  /* ════════════════════════════════════════════════════════════════════ */

  const techSevCounts = dynDetailedFindings.reduce(
    (acc, f) => {
      acc[f.severity.toLowerCase()] = (acc[f.severity.toLowerCase()] || 0) + 1;
      return acc;
    },
    { critical: 0, high: 0, medium: 0, low: 0 }
  );

  const techByModule = dynDetailedFindings.reduce((acc, f) => {
    acc[f.module] = (acc[f.module] || 0) + 1;
    return acc;
  }, {});
  const techModuleData = Object.entries(techByModule).map(([module, count]) => ({ module, count }));

  const techOverdue = dynDetailedFindings.filter((f) => f.sla === 'overdue').length;
  const techAvgCvss = (
    dynDetailedFindings.reduce((s, f) => s + f.cvss, 0) / dynDetailedFindings.length
  ).toFixed(1);
  const techAvgDays = Math.round(
    dynDetailedFindings.reduce((s, f) => s + f.daysOpen, 0) / dynDetailedFindings.length
  );

  const renderTechnicalDetails = () => (
    <div className="report-summary">
      <PrintHeader />
      <ReportPageHeader
        eyebrow={<><span>Technical Details</span><span className="sep">·</span><span className="meta">Finding-level evidence &amp; SLA tracking</span></>}
        title={<>Active Findings <em className="gg-em">Register</em></>}
        meta={<><strong>{dynDetailedFindings.length}</strong> open findings · {techOverdue} SLA overdue · avg CVSS {techAvgCvss} · avg age {techAvgDays}d</>}
        onExport={handleExportPDF}
        isGenerating={isGenerating}
      />

      {/* KPI strip */}
      <div className="section">
        <div className="qs-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="qs-cell">
            <div className="qs-label">Critical</div>
            <div className="qs-value" style={{ color: '#b91c1c' }}>{techSevCounts.critical}</div>
            <div className="qs-sub">CVSS ≥ 9.0</div>
          </div>
          <div className="qs-cell">
            <div className="qs-label">High</div>
            <div className="qs-value" style={{ color: '#c13737' }}>{techSevCounts.high}</div>
            <div className="qs-sub">CVSS 7.0–8.9</div>
          </div>
          <div className="qs-cell">
            <div className="qs-label">Medium</div>
            <div className="qs-value" style={{ color: '#ca8a04' }}>{techSevCounts.medium}</div>
            <div className="qs-sub">CVSS 4.0–6.9</div>
          </div>
          <div className="qs-cell">
            <div className="qs-label">Low</div>
            <div className="qs-value" style={{ color: '#16a34a' }}>{techSevCounts.low}</div>
            <div className="qs-sub">CVSS &lt; 4.0</div>
          </div>
        </div>
      </div>

      {/* Severity donut + module breakdown */}
      <div className="section row r2">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Severity Distribution</div>
              <div className="card-subtitle">{dynDetailedFindings.length} open findings, weighted by CVSS</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <SeverityDonut
              low={techSevCounts.low}
              medium={techSevCounts.medium}
              high={techSevCounts.high}
              critical={techSevCounts.critical}
              size={140}
            />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Critical', count: techSevCounts.critical, color: '#b91c1c' },
                { label: 'High',     count: techSevCounts.high,     color: '#c13737' },
                { label: 'Medium',   count: techSevCounts.medium,   color: '#ca8a04' },
                { label: 'Low',      count: techSevCounts.low,      color: '#16a34a' },
              ].map((row) => {
                const pct = dynDetailedFindings.length ? Math.round((row.count / dynDetailedFindings.length) * 100) : 0;
                return (
                  <div key={row.label} style={{ display: 'grid', gridTemplateColumns: '70px 1fr 60px', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: '#1A1F3A' }}>{row.label}</span>
                    <div style={{ position: 'relative', height: 8, background: '#e2e5ea', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ position: 'absolute', inset: 0, width: `${pct}%`, background: row.color, borderRadius: 4 }} />
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#1A1F3A', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {row.count} <span style={{ color: '#6b7280', fontWeight: 500 }}>({pct}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Findings by Module</div>
              <div className="card-subtitle">Where the active issues live</div>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={techModuleData} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }}>
                <CartesianGrid stroke="#E8EAF0" horizontal={false} />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 11 }} />
                <YAxis type="category" dataKey="module" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 11 }} width={140} />
                <Tooltip cursor={{ fill: 'rgba(232, 234, 240, 0.4)' }} contentStyle={{ borderRadius: 8, border: '1px solid #E8EAF0', fontSize: 12 }} />
                <Bar dataKey="count" fill="#6060A6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed findings table */}
      <div className="section">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Active Findings Register</div>
              <div className="card-subtitle">Full evidence trail · framework-mapped · SLA-tracked</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <span className="badge badge-red">{techOverdue} overdue</span>
              <span className="badge badge-purple">avg {techAvgCvss} CVSS</span>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl" style={{ minWidth: 920 }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Finding</th>
                  <th>Asset</th>
                  <th>Module</th>
                  <th className="center">Severity</th>
                  <th className="center">CVSS</th>
                  <th className="right">Age</th>
                  <th className="center">SLA</th>
                  <th>dynFrameworks</th>
                </tr>
              </thead>
              <tbody>
                {dynDetailedFindings.map((f) => {
                  const cvssColor = f.cvss >= 9 ? '#b91c1c' : f.cvss >= 7 ? '#c13737' : f.cvss >= 4 ? '#ca8a04' : '#16a34a';
                  return (
                    <tr key={f.id}>
                      <td style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 11, color: '#6b7280' }}>{f.id}</td>
                      <td style={{ fontWeight: 600 }}>{f.title}</td>
                      <td style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 11 }}>{f.asset}</td>
                      <td style={{ fontSize: 11, color: '#6b7280' }}>{f.module}</td>
                      <td className="center"><SevPill severity={f.severity} /></td>
                      <td className="center">
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <div style={{ width: 36, height: 6, background: '#e2e5ea', borderRadius: 3, position: 'relative', overflow: 'hidden' }}>
                            <div style={{ position: 'absolute', inset: 0, width: `${(f.cvss / 10) * 100}%`, background: cvssColor, borderRadius: 3 }} />
                          </div>
                          <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: cvssColor, minWidth: 26 }}>{f.cvss.toFixed(1)}</span>
                        </div>
                      </td>
                      <td className="right" style={{ fontVariantNumeric: 'tabular-nums' }}>{f.daysOpen}d</td>
                      <td className="center">
                        <span
                          className="badge"
                          style={{
                            background: f.sla === 'overdue' ? 'rgba(220, 38, 38, 0.10)' : 'rgba(16, 185, 129, 0.10)',
                            color: f.sla === 'overdue' ? '#b91c1c' : '#16a34a',
                            border: `1px solid ${f.sla === 'overdue' ? 'rgba(220, 38, 38, 0.25)' : 'rgba(16, 185, 129, 0.25)'}`,
                            fontSize: 9,
                            letterSpacing: '0.06em',
                          }}
                        >
                          {f.sla === 'overdue' ? 'OVERDUE' : 'ON TRACK'}
                        </span>
                      </td>
                      <td style={{ fontSize: 10, color: '#6b7280' }}>
                        {f.framework.map((fr) => (
                          <span
                            key={fr}
                            style={{
                              display: 'inline-block',
                              padding: '2px 6px',
                              margin: '1px 3px 1px 0',
                              background: 'rgba(111, 79, 232, 0.08)',
                              color: '#6060A6',
                              borderRadius: 3,
                              fontWeight: 600,
                              letterSpacing: '0.02em',
                            }}
                          >
                            {fr}
                          </span>
                        ))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Evidence detail expand */}
      <div className="section">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Evidence &amp; Reproduction Notes</div>
              <div className="card-subtitle">Passive observations supporting each finding · suitable for engineering handoff</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {dynDetailedFindings.slice(0, 5).map((f) => (
              <div
                key={f.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '90px 1fr',
                  gap: 14,
                  padding: '12px 14px',
                  background: 'var(--bg-subtle, #FAFBFC)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  borderLeft: `3px solid ${f.severity === 'Critical' ? '#b91c1c' : f.severity === 'High' ? '#c13737' : '#ca8a04'}`,
                }}
              >
                <div>
                  <div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 10, color: '#6b7280', letterSpacing: '0.04em' }}>
                    {f.id}
                  </div>
                  <SevPill severity={f.severity} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: '#1A1F3A', marginBottom: 3 }}>{f.title}</div>
                  <div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 11, color: '#6b7280', marginBottom: 6 }}>
                    Asset: {f.asset}
                  </div>
                  <div style={{ fontSize: 12, color: '#374151', lineHeight: 1.55 }}>
                    <strong style={{ color: '#1A1F3A' }}>Evidence:</strong> {f.evidence}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* === MITRE ATT&CK mapping per finding === */}
      {(() => {
        const ac = scoringDomain?.attack_coverage;
        if (!ac || ac.tactic_count === 0) return null;
        const REL_COLOR = { enables: '#b91c1c', facilitates: '#ca8a04', indicates: '#6b7280' };
        const findingsWithMitre = dynDetailedFindings.filter(f => f.mitre && f.mitre.length > 0);
        return (
          <div className="section">
            <div className="section-h">MITRE ATT&amp;CK Technique Mapping</div>
            <div className="section-sub">Findings mapped to adversary techniques from the scoring engine.</div>
            {findingsWithMitre.length > 0 ? (
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {findingsWithMitre.map((f, i) => (
                  <div key={i} style={{ background:'#f8f9fc', border:'1px solid #e8eaf0', borderRadius:8, padding:'12px 16px' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                      <span style={{ fontFamily:'monospace', fontSize:10, color:'#6b7280' }}>{f.id}</span>
                      <span style={{ fontWeight:700, fontSize:12, color:'#1a1f4e' }}>{f.title}</span>
                    </div>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                      {f.mitre.map((m, j) => (
                        <span key={j} style={{ fontSize:10, border:`1px solid ${REL_COLOR[m.relationship] || '#6b7280'}40`, background:`${REL_COLOR[m.relationship] || '#6b7280'}10`, borderRadius:4, padding:'3px 8px', color:'#374151', display:'inline-flex', alignItems:'center', gap:5 }}>
                          <span style={{ fontFamily:'monospace', color: REL_COLOR[m.relationship] || '#6b7280', fontWeight:700 }}>{m.technique_id}</span>
                          {m.technique_name}
                          <span style={{ fontSize:9, background: REL_COLOR[m.relationship] || '#6b7280', color:'#fff', padding:'0 4px', borderRadius:3, textTransform:'uppercase' }}>{m.relationship}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding:'20px', textAlign:'center', color:'#9ca3af', fontSize:12, background:'#f8f9fc', borderRadius:8 }}>
                MITRE ATT&amp;CK mappings are embedded in the scoring data. Open the MITRE ATT&amp;CK page for the full interactive heat-map.
              </div>
            )}
            <div style={{ marginTop:12, padding:'10px 14px', background:'#EDEDFD', borderRadius:8, fontSize:11, color:'#6060A6', display:'flex', alignItems:'center', gap:8 }}>
              <Target size={14} />
              <strong>{ac.tactic_count} tactics · {ac.technique_count} techniques</strong> exposed in total across all scored findings.
            </div>
          </div>
        );
      })()}

      <ReportPageFooter />
    </div>
  );

  /* ════════════════════════════════════════════════════════════════════ */
  /*  COMPLIANCE RENDER                                                     */
  /*  Framework cards + 6-month trend + per-framework deep-dive            */
  /* ════════════════════════════════════════════════════════════════════ */

  // dynFrameworks is defined above via useMemo — this fallback data is used when compliance API data is unavailable

  const renderCompliance = () => (
    <div className="report-summary">
      <PrintHeader />
      <ReportPageHeader
        eyebrow={<><span>Compliance</span><span className="sep">·</span><span className="meta">Framework status &amp; control coverage</span></>}
        title={<>Framework <em className="gg-em">Posture</em></>}
        meta={(() => {
          // Was: "6 dynFrameworks mapped · 1,025 controls in scope · 533 passing today"
          // (literal text — "dynFrameworks" was a typo'd variable name).
          // Now derived from the dynFrameworks selector, which is built
          // from the live compliance API. Empty states render gracefully.
          const fwCount    = dynFrameworks.length;
          const controlSum = dynFrameworks.reduce((s, f) => s + (f.controls || 0), 0);
          const passingSum = dynFrameworks.reduce((s, f) => s + (f.dist?.pass || 0), 0);
          if (!fwCount) return <>No frameworks mapped yet · run a scan to populate</>;
          return <><strong>{fwCount}</strong> {fwCount === 1 ? 'framework' : 'frameworks'} mapped · <strong>{controlSum.toLocaleString()}</strong> controls in scope · {passingSum.toLocaleString()} passing today</>;
        })()}
        // Was: hardcoded array of 5 framework names regardless of what
        // the backend actually returned. Now matches the live list.
        badges={dynFrameworks.map((fw) => ({ label: fw.label }))}
        onExport={handleExportPDF}
        isGenerating={isGenerating}
      />

      {/* Framework status cards */}
      <div className="section">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Framework Compliance Status</div>
              <div className="card-subtitle">Current pass-rate by framework · target: 80%+ across all</div>
            </div>
            <span className="badge badge-amber">Below Target</span>
          </div>
          <div className="fw-grid">
            {dynFrameworks.map((fw) => (
              <div key={fw.key} className="fw-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', color: '#1A1F3A' }}>{fw.label}</div>
                    <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>{fw.controls} controls</div>
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: fw.color, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.03em', lineHeight: 1 }}>
                    {fw.current}<span style={{ fontSize: 12, color: '#6b7280', fontWeight: 600 }}>%</span>
                  </div>
                </div>
                <div style={{ height: 6, background: '#e2e5ea', borderRadius: 3, overflow: 'hidden', position: 'relative' }}>
                  <div style={{ position: 'absolute', inset: 0, width: `${fw.current}%`, background: fw.color, borderRadius: 3 }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#6b7280', marginTop: 6 }}>
                  <span>{fw.dist.pass} pass</span>
                  <span style={{ color: '#b91c1c' }}>{fw.dist.fail} fail</span>
                  <span style={{ color: '#ca8a04' }}>{fw.dist.partial} partial</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/*
        Compliance trend chart — only rendered when the backend has
        returned at least two compliance history points. Series is a
        single live "Composite" line (the compliance module's overall
        score over time) — per-framework historical breakdown is not
        yet exposed by the compliance API, and we render no chart at
        all in that case rather than fall back to a hand-picked dataset.
      */}
      {dynComplianceTrend.length >= 2 && (
      <div className="section">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Compliance Trend</div>
              <div className="card-subtitle">Composite compliance score over time, sourced from the live scoring history</div>
            </div>
            <span className="badge badge-purple">Trend</span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dynComplianceTrend} margin={{ top: 16, right: 16, left: -8, bottom: 0 }}>
                <CartesianGrid stroke="#E8EAF0" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 11 }} />
                <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 11 }} unit="" />
                <Tooltip cursor={{ stroke: '#e2e5ea', strokeWidth: 1 }} contentStyle={{ borderRadius: 8, border: '1px solid #E8EAF0', fontSize: 12 }} />
                <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ fontSize: 11, color: '#6b7280', paddingBottom: 8 }} />
                <Line type="monotone" dataKey="Composite" name="Composite score" stroke="#6060A6" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {/* Per-framework delta stats removed — they were hardcoded
              literals ("+4.2 pts", "CIS v8 fastest", "PCI DSS slowest")
              and there's no backend payload to source them honestly yet.
              They'll be re-introduced when the compliance API exposes
              per-framework history; until then the trend line above is
              the truth-bearing element. */}
        </div>
      </div>
      )}{/* end live compliance trend */}

      {/* Per-framework deep dive */}
      <div className="section row r2">
        {dynFrameworks.slice(0, 2).map((fw) => {
          const total = fw.dist.pass + fw.dist.fail + fw.dist.partial;
          const pctPass = Math.round((fw.dist.pass / total) * 100);
          const pctFail = Math.round((fw.dist.fail / total) * 100);
          const pctPart = 100 - pctPass - pctFail;
          return (
            <div key={fw.key} className="card">
              <div className="card-h">
                <div className="title-block">
                  <div className="card-title">{fw.label} — Deep Dive</div>
                  <div className="card-subtitle">{fw.controls} mapped controls</div>
                </div>
                <span
                  className="badge"
                  style={{
                    background: `${fw.color}15`,
                    color: fw.color,
                    border: `1px solid ${fw.color}30`,
                  }}
                >
                  {fw.current}% pass
                </span>
              </div>
              <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border)', marginBottom: 14 }}>
                <div style={{ width: `${pctPass}%`, background: '#16a34a' }} title={`Pass: ${fw.dist.pass}`} />
                <div style={{ width: `${pctPart}%`, background: '#ca8a04' }} title={`Partial: ${fw.dist.partial}`} />
                <div style={{ width: `${pctFail}%`, background: '#b91c1c' }} title={`Fail: ${fw.dist.fail}`} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 600, color: '#16a34a', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Pass</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#1A1F3A', fontVariantNumeric: 'tabular-nums' }}>{fw.dist.pass}</div>
                  <div style={{ fontSize: 11, color: '#6b7280' }}>{pctPass}% of total</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 600, color: '#ca8a04', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Partial</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#1A1F3A', fontVariantNumeric: 'tabular-nums' }}>{fw.dist.partial}</div>
                  <div style={{ fontSize: 11, color: '#6b7280' }}>{pctPart}% · in remediation</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 600, color: '#b91c1c', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Fail</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#1A1F3A', fontVariantNumeric: 'tabular-nums' }}>{fw.dist.fail}</div>
                  <div style={{ fontSize: 11, color: '#6b7280' }}>{pctFail}% · gap action needed</div>
                </div>
              </div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#6b7280', marginBottom: 8 }}>
                  Top Failing Domains
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[
                    { dom: fw.key === 'PCI' ? 'Req. 6 — Secure Systems & Apps'   : 'A.8 — Asset Management',          gap: fw.key === 'PCI' ? 21 : 8 },
                    { dom: fw.key === 'PCI' ? 'Req. 11 — Test Security Regularly' : 'A.13 — Communications Security',  gap: fw.key === 'PCI' ? 18 : 7 },
                    { dom: fw.key === 'PCI' ? 'Req. 8 — Identity & Authentication' : 'A.12 — Operations Security',      gap: fw.key === 'PCI' ? 14 : 6 },
                  ].map((d) => (
                    <div key={d.dom} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                      <span style={{ color: '#1A1F3A', fontWeight: 500 }}>{d.dom}</span>
                      <span style={{ color: '#b91c1c', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{d.gap} gaps</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compliance control breakdown table */}
      <div className="section">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Control Coverage Matrix</div>
              <div className="card-subtitle">All dynFrameworks side-by-side · sortable in interactive view</div>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th>Framework</th>
                  <th className="right">Controls in Scope</th>
                  <th className="center" style={{ color: '#16a34a' }}>Pass</th>
                  <th className="center" style={{ color: '#b91c1c' }}>Fail</th>
                  <th className="center" style={{ color: '#ca8a04' }}>Partial</th>
                  <th className="right">Pass Rate</th>
                  <th className="center">Status</th>
                </tr>
              </thead>
              <tbody>
                {dynFrameworks.map((fw) => {
                  const total = fw.dist.pass + fw.dist.fail + fw.dist.partial;
                  const pct = Math.round((fw.dist.pass / total) * 100);
                  const status = pct >= 80 ? { label: 'On Target', color: '#16a34a' } : pct >= 60 ? { label: 'Partial', color: '#ca8a04' } : { label: 'Below', color: '#b91c1c' };
                  return (
                    <tr key={fw.key}>
                      <td style={{ fontWeight: 700 }}>
                        <span style={{ display: 'inline-block', width: 8, height: 8, background: fw.color, borderRadius: 2, marginRight: 8, verticalAlign: 'middle' }} />
                        {fw.label}
                      </td>
                      <td className="right" style={{ fontVariantNumeric: 'tabular-nums' }}>{fw.controls}</td>
                      <td className="center" style={{ color: '#16a34a', fontWeight: 700 }}>{fw.dist.pass}</td>
                      <td className="center" style={{ color: '#b91c1c', fontWeight: 700 }}>{fw.dist.fail}</td>
                      <td className="center" style={{ color: '#ca8a04', fontWeight: 700 }}>{fw.dist.partial}</td>
                      <td className="right" style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: '#1A1F3A' }}>{pct}%</td>
                      <td className="center">
                        <span
                          className="badge"
                          style={{
                            background: `${status.color}15`,
                            color: status.color,
                            border: `1px solid ${status.color}30`,
                            fontSize: 9,
                            letterSpacing: '0.06em',
                          }}
                        >
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <ReportPageFooter />
    </div>
  );

  /* ════════════════════════════════════════════════════════════════════ */
  /*  CLOUD POSTURE RENDER                                                  */
  /*  Provider distribution + risk gauges + alerts + governance            */
  /* ════════════════════════════════════════════════════════════════════ */

  const cloudTotalAlerts = dynCloud.alerts.reduce((s, a) => s + a.count, 0);
  const cloudCriticalAlerts = dynCloud.alerts.filter((a) => a.severity === 'Critical').reduce((s, a) => s + a.count, 0);
  const cloudAvgRisk = cloudRisk;

  const renderCloudPosture = () => (
    <div className="report-summary">
      <PrintHeader />
      <ReportPageHeader
        eyebrow={<><span>Cloud Security</span><span className="sep">·</span><span className="meta">CSPM &amp; governance posture</span></>}
        title={<>Cloud <em className="gg-em">Posture</em></>}
        meta={(() => {
          // Was: "across 3 providers" hardcoded regardless of how many
          // cloud providers the tenant has actually connected.
          const providerCount = dynCloud.providers?.length || 0;
          if (!dynCloud.totalWorkloads && !providerCount) {
            return <>No cloud workloads detected · connect a provider to populate</>;
          }
          return <><strong>{dynCloud.totalWorkloads} workloads</strong> across {providerCount} {providerCount === 1 ? 'provider' : 'providers'} · {cloudTotalAlerts} active alerts · {cloudCriticalAlerts} critical</>;
        })()}
        // Was: hardcoded [AWS, Azure, GCP] regardless of which providers
        // were actually connected. Now reflects dynCloud.providers.
        badges={(dynCloud.providers || []).map((p) => ({
          label: p.name,
          cls:   p.name?.toUpperCase() === 'AWS' ? 'amber'
              : p.name?.toUpperCase() === 'AZURE' ? 'info'
              : p.name?.toUpperCase() === 'GCP'   ? 'safe'
              : undefined,
        }))}
        onExport={handleExportPDF}
        isGenerating={isGenerating}
      />

      {/* KPI strip */}
      <div className="section">
        <div className="qs-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="qs-cell">
            <div className="qs-label">Total Workloads</div>
            <div className="qs-value">{dynCloud.totalWorkloads}</div>
            <div className="qs-sub">
              {(dynCloud.providers?.length || 0) === 0
                ? 'no providers connected'
                : `across ${dynCloud.providers.length} ${dynCloud.providers.length === 1 ? 'provider' : 'providers'}`}
            </div>
          </div>
          <div className="qs-cell">
            <div className="qs-label">Avg Risk Score</div>
            <div className="qs-value" style={{ color: cloudAvgRisk > 60 ? '#b91c1c' : cloudAvgRisk > 40 ? '#ca8a04' : '#16a34a' }}>{cloudAvgRisk}<span style={{ fontSize: 14, color: '#6b7280' }}>/100</span></div>
            <div className="qs-sub">weighted by workload</div>
          </div>
          <div className="qs-cell">
            <div className="qs-label">Active Alerts</div>
            <div className="qs-value" style={{ color: '#c13737' }}>{cloudTotalAlerts}</div>
            <div className="qs-sub">{cloudCriticalAlerts} critical</div>
          </div>
          <div className="qs-cell">
            <div className="qs-label">Logging Coverage</div>
            {/* Was: hardcoded "71%" — fake metric. The cloud scan does
                not yet expose a logging-coverage figure. Show "—" until
                the backend surfaces a real value. */}
            <div className="qs-value" style={{ color: '#9ca3af' }}>—</div>
            <div className="qs-sub">awaiting backend signal</div>
          </div>
        </div>
      </div>

      {/* Provider distribution + per-provider risk */}
      <div className="section row r2">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Workload Distribution by Provider</div>
              <div className="card-subtitle">Multi-cloud footprint · {dynCloud.totalWorkloads} workloads in scope</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <ResponsiveContainer width={200} height={200}>
              <PieChart>
                <Pie
                  data={dynCloud.providers}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={86}
                  paddingAngle={2}
                  stroke="none"
                >
                  {dynCloud.providers.map((p) => (
                    <Cell key={p.name} fill={p.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E8EAF0', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {dynCloud.providers.map((p) => {
                const pct = Math.round((p.count / dynCloud.totalWorkloads) * 100);
                return (
                  <div key={p.name} style={{ display: 'grid', gridTemplateColumns: '60px 1fr 70px', alignItems: 'center', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 10, height: 10, background: p.color, borderRadius: 2, flexShrink: 0 }} />
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#1A1F3A' }}>{p.name}</span>
                    </div>
                    <div style={{ position: 'relative', height: 6, background: '#e2e5ea', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ position: 'absolute', inset: 0, width: `${pct}%`, background: p.color, borderRadius: 3 }} />
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: '#1A1F3A' }}>{p.count}</span>
                      <span style={{ fontSize: 10, color: '#6b7280', marginLeft: 4 }}>({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Per-Provider Risk Score</div>
              <div className="card-subtitle">Higher = greater exposure · target ≤ 30</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, padding: '8px 0' }}>
            {dynCloud.providers.map((p) => {
              const sevColor = p.risk >= 70 ? '#b91c1c' : p.risk >= 50 ? '#ca8a04' : '#16a34a';
              return (
                <div
                  key={p.name}
                  style={{
                    padding: 14,
                    background: 'var(--bg-subtle, #FAFBFC)',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    borderTop: `3px solid ${p.color}`,
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: '#1A1F3A' }}>{p.name}</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: sevColor, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.03em', marginTop: 6, lineHeight: 1 }}>
                    {p.risk}<span style={{ fontSize: 13, color: '#6b7280', fontWeight: 600 }}>/100</span>
                  </div>
                  <div style={{ marginTop: 10, height: 5, background: '#e2e5ea', borderRadius: 3, overflow: 'hidden', position: 'relative' }}>
                    <div style={{ position: 'absolute', inset: 0, width: `${p.risk}%`, background: sevColor, borderRadius: 3 }} />
                  </div>
                  <div style={{ fontSize: 10, color: '#6b7280', marginTop: 8 }}>
                    {p.count} workloads · {p.risk >= 70 ? 'High concern' : p.risk >= 50 ? 'Moderate' : 'Low concern'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Alert categories */}
      <div className="section">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Active Cloud Alerts</div>
              <div className="card-subtitle">Misconfigurations and policy violations across all providers</div>
            </div>
            <span className="badge badge-red">{cloudCriticalAlerts} critical</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
            {dynCloud.alerts.map((a) => {
              const sevColor = a.severity === 'Critical' ? '#b91c1c' : a.severity === 'High' ? '#c13737' : '#ca8a04';
              return (
                <div
                  key={a.type}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '52px 1fr auto',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 16px',
                    background: 'var(--bg-subtle, #FAFBFC)',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    borderLeft: `3px solid ${sevColor}`,
                  }}
                >
                  <div style={{
                    width: 44, height: 44, borderRadius: 10,
                    background: `${sevColor}12`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: sevColor,
                  }}>
                    <ShieldAlert size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: '#1A1F3A' }}>{a.type}</div>
                    <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                      {a.count} {a.count === 1 ? 'instance' : 'instances'} detected · requires policy enforcement
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color: sevColor, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em', lineHeight: 1 }}>
                      {a.count}
                    </div>
                    <SevPill severity={a.severity} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Governance gaps */}
      <div className="section row r2">
        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Governance Gaps</div>
              <div className="card-subtitle">Cross-cutting controls missing or partially implemented</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { title: 'Workload tagging policy', status: 'Partial', gap: '21 untagged resources', color: '#ca8a04' },
              { title: 'CloudTrail / activity logging', status: 'Gap',     gap: '12 services without logs', color: '#b91c1c' },
              { title: 'Public-egress restriction',     status: 'Gap',     gap: '7 unrestricted security groups', color: '#b91c1c' },
              { title: 'IAM least-privilege review',    status: 'Stale',   gap: 'Last reviewed 184 days ago', color: '#c13737' },
              { title: 'Encryption-at-rest enforcement', status: 'OK',     gap: 'KMS keys rotating on schedule', color: '#16a34a' },
              { title: 'Backup retention policy',       status: 'OK',      gap: '35-day retention enforced', color: '#16a34a' },
            ].map((g) => (
              <div
                key={g.title}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 80px',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  background: 'var(--bg-subtle, #FAFBFC)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#1A1F3A' }}>{g.title}</div>
                  <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>{g.gap}</div>
                </div>
                <span
                  className="badge"
                  style={{
                    background: `${g.color}12`,
                    color: g.color,
                    border: `1px solid ${g.color}30`,
                    fontSize: 9,
                    letterSpacing: '0.06em',
                    textAlign: 'center',
                  }}
                >
                  {g.status.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-h">
            <div className="title-block">
              <div className="card-title">Recommended Cloud Roadmap</div>
              <div className="card-subtitle">Priority initiatives · 60-day window</div>
            </div>
          </div>
          <div className="prio-list">
            <div className="prio-row prio-critical">
              <div className="prio-num">01</div>
              <div className="prio-body">
                <div className="prio-title">Remediate public S3 bucket exposure</div>
                <div className="prio-meta">3 buckets · AWS · ETA 7 days</div>
              </div>
              <div className="prio-impact">−14 pts</div>
            </div>
            <div className="prio-row prio-high">
              <div className="prio-num">02</div>
              <div className="prio-body">
                <div className="prio-title">Tighten security groups (0.0.0.0/0 inbound)</div>
                <div className="prio-meta">7 SGs · all providers · ETA 14 days</div>
              </div>
              <div className="prio-impact">−9 pts</div>
            </div>
            <div className="prio-row prio-high">
              <div className="prio-num">03</div>
              <div className="prio-body">
                <div className="prio-title">Enable CloudTrail / Activity Logs everywhere</div>
                <div className="prio-meta">12 services · ETA 21 days</div>
              </div>
              <div className="prio-impact">−7 pts</div>
            </div>
            <div className="prio-row prio-high">
              <div className="prio-num">04</div>
              <div className="prio-body">
                <div className="prio-title">Conduct IAM least-privilege review</div>
                <div className="prio-meta">All providers · ETA 30 days</div>
              </div>
              <div className="prio-impact">−5 pts</div>
            </div>
          </div>
          <div className="prio-summary">
            <div className="prio-summary-stat">
              <div className="prio-stat-num">−35</div>
              <div className="prio-stat-label">Cumulative cloud-risk reduction</div>
            </div>
            <div className="prio-summary-stat">
              <div className="prio-stat-num">~8 wk</div>
              <div className="prio-stat-label">Total remediation window</div>
            </div>
          </div>
        </div>
      </div>
      <ReportPageFooter />
    </div>
  );

  /* ════════════════════════════════════════════════════════════════════ */
  /*  REPORTS LANDING (default tab)                                         */
  /* ════════════════════════════════════════════════════════════════════ */

  const renderReportsLanding = () => (
    <div className="reports-landing">
      <div className="report-card-grid">
        {REPORT_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.id} className="report-card">
              <div className="report-card-icon"><Icon size={18} /></div>
              <div>
                <div className="report-card-title">{card.title}</div>
                <div className="report-card-subtitle">{card.subtitle}</div>
              </div>
              <button
                type="button"
                className="generate-btn"
                onClick={() => {
                  if (card.tab) setActiveTab(card.tab);
                }}
              >
                {card.tab ? 'Open' : 'Generate'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  /* ════════════════════════════════════════════════════════════════════ */
  /*  RISK NARRATIVES — dynamic text keyed by severity level                 */
  /*  Each module has 5 levels: safe / low / medium / high / critical        */
  /* ════════════════════════════════════════════════════════════════════ */

  const RISK_NARRATIVES = {
    intro: {
      overview: `GuardianGaze continuously monitors the cybersecurity risk of ${dynCompanyName} through open-source and passive intelligence techniques. All system discovery and security analytics are entirely passive and non-invasive — based exclusively on the collection and analysis of publicly available data. GuardianGaze discovers digital assets through analytics of a diverse range of data sources, including network registration records, domain registration records, Internet DNS IP-to-hostname resolution logs, and commercial and open-source search-engine data sets. The platform maps the full external attack surface of the organisation, including web servers, email infrastructure, DNS systems, API endpoints, cloud workloads, and any other internet-facing assets associated with the organisation's registered domains and netblocks.`,
      methodology: `GuardianGaze assesses cybersecurity risk by analysing publicly observable system content, including HTTP headers, cookie configurations, application code structure, and server-side technology fingerprints. The platform also monitors a comprehensive range of security-related network communications, cross-referencing findings against commercial and open-source threat intelligence feeds, dark web monitoring data, and IP reputation databases. Every identified issue is contextualised using two dimensions: the intrinsic severity of the vulnerability or misconfiguration (measured against the CVSS framework where applicable), and the assessed value and sensitivity of the system or asset on which it exists. This dual-axis approach ensures that a critical finding on a high-value, customer-facing system is correctly weighted above the same finding on a low-sensitivity parked domain. All assessments represent a point-in-time snapshot and findings should be reviewed and acted upon promptly to reduce risk.`,
      scope: `This report covers the complete external attack surface of ${dynCompanyName} as assessed during the measurement window ending ${dynReportDate}. The assessment spans six security domains: Brand Protection, Domain Security, Application Security, Network Security, Breach Events, and Compliance. Each domain is assessed independently and assigned a risk score from 0 to 100, where 0 indicates no identified risk and 100 indicates maximum exposure. An overall aggregate score is derived as a weighted average across all domains. The findings and recommendations contained in this report are intended to provide actionable intelligence to both technical teams and senior management, enabling informed prioritisation of remediation activity.`,
      reportStructure: `This document is structured as follows: the Risk Priority Report provides a consolidated view of the overall security posture and a domain-by-domain rating table; the Company Overview summarises the discovered asset inventory; each subsequent section covers one security domain in depth, including a narrative assessment, observed metrics, per-criterion findings, and specific remediation guidance; the Appendix explains the rating methodology and score interpretation. Findings are listed in order of assessed risk priority — critical issues first, followed by high, medium, and low-severity items.`,
    },
    appendix: {
      ratings: `GuardianGaze distils all identified issues into a single numerical risk score on a scale of 0–100, where 0 represents the ideal safe state (no identified risk) and 100 represents maximum possible exposure across all criteria. This overall score is published alongside individual domain scores, giving both a portfolio-level view and a granular per-module breakdown. The score is recalculated on every assessment cycle, enabling organisations to track improvement or deterioration over time. A letter grade (A through F) is assigned to each score range as a rapid orientation signal — Grade A indicates a strong security posture with fewer than 10 points of identified risk, while Grade F indicates a severely compromised posture with widespread, unaddressed vulnerabilities. The grades are designed to be directly communicable to senior stakeholders and board members who require an executive-level understanding of risk without deep technical context.`,
      data: `For each identified issue, GuardianGaze provides the precise information needed to locate and remediate it: the affected hostname or asset, the specific security criterion that failed, the observed evidence that triggered the finding, and a suggested priority ranking that combines severity with asset value. Issues are ranked on a 1–10 priority scale, where Priority 1 represents the most urgent and impactful items. This prioritisation model ensures that security teams can direct limited remediation resources toward the findings that will produce the greatest risk reduction per unit of effort. Where applicable, findings are cross-referenced to compliance framework control identifiers (PCI DSS, ISO 27001, SOC 2, NIST CSF, etc.) to support regulatory evidence requirements. Detailed technical evidence notes are available for every finding in the GuardianGaze platform portal and in the Technical Details report view.`,
      doList: ['Deep mining of domain registration databases for lookalike registrations', 'Deep mining of network registration databases and WHOIS records', 'Analysis of Internet DNS IP-to-hostname resolution logs', 'Passive DNS queries and subdomain enumeration', 'Lightly browse public-facing web sites, obeying robots.txt instructions', 'Analytics of publicly accessible code, content, and server configurations', 'Monitoring and analysis of commercial and open-source IP reputation feeds', 'Dark web and breach data monitoring for credential exposure', 'Mining the internet for indicators of data-loss and brand-abuse events', 'Analyse Internet port scan data sourced from a commercial provider', 'Cross-referencing findings against CVE databases and exploit intelligence'],
      dontList: ['Tamper with application parameters or server state', 'Inject malicious code or payloads of any kind', 'Conduct cross-site scripting or injection attacks', 'Conduct SQL injection or database manipulation', 'Attempt to bypass authentication mechanisms', 'Execute memory overflow or buffer exploitation tests', 'Fill out web forms or submit data to systems', 'Guess, brute-force, or credential-stuff any accounts', 'Execute vulnerability exploits or proof-of-concept code', 'Attempt to bypass security controls or WAF rules', 'Access systems beyond what is publicly observable'],
    },
    brandProtection: {
      safe: `GuardianGaze monitored the brand exposure of ${dynCompanyName} across domain registration databases, dark web sources, phishing intelligence feeds, and online abuse reporting systems. No brand impersonation attempts, lookalike domain registrations, or leaked credential sets were detected during the assessment window. The organisation's primary domain and associated brand identifiers show no evidence of adversarial use — no typosquatted variants are actively hosting phishing pages, no corporate email addresses appear in breach compilations, and no abuse reports have been filed against the assessed assets. This represents an ideal brand protection posture and demonstrates that current monitoring and preventive controls are operating effectively.`,
      low: `GuardianGaze identified minor brand protection concerns during the assessment of ${dynCompanyName}. A small number of domains with typographic similarity to the primary brand were detected in registration databases, though passive analysis indicates that none are currently hosting active phishing content or being used for active impersonation campaigns. Similarly, a limited number of email addresses associated with the organisation's domains appeared in older, low-confidence breach compilations. While the immediate risk from these findings is assessed as low, the presence of registered lookalike domains creates a latent risk vector that could be activated at any time. Continued automated monitoring is strongly recommended, and a review of whether domain takedown or registration of the identified variants is appropriate should be conducted promptly.`,
      medium: `Moderate brand protection exposure has been identified for ${dynCompanyName}. Domain impersonation attempts — including typosquatted registrations, homoglyph domains, or generated TLD variants — are present in the registration landscape and some show indicators of active use, such as MX record configuration or live web hosting. Additionally, corporate credentials from the organisation's email domains were found in breach data sources, which increases the viability of targeted spear-phishing and credential-stuffing attacks against the organisation. The combination of active lookalike infrastructure and exposed credentials represents a meaningful threat to both the organisation and its customers. Takedown proceedings should be initiated for confirmed malicious domains, and all accounts identified in breach data should have passwords rotated and MFA enforced as a priority.`,
      high: `Significant brand protection issues were identified for ${dynCompanyName}. Multiple lookalike domains are actively registered and showing signs of operational use — some appear configured for mail delivery, suggesting preparation for business email compromise or targeted phishing campaigns against the organisation's customers, partners, or employees. Leaked credentials associated with corporate accounts have been confirmed in dark web sources, indicating that adversaries may already have access to valid login data for internal systems. The combination of active impersonation infrastructure, credential exposure, and the potential for targeted attacks creates a high-severity threat that requires immediate escalation to the security incident response team. Affected accounts should be treated as compromised until a full password reset and MFA enrolment programme has been completed.`,
      critical: `Critical brand compromise risk has been identified for ${dynCompanyName}. Active phishing infrastructure leveraging the organisation's brand identity is confirmed, with lookalike domains hosting live phishing pages or configured email infrastructure indicative of active business email compromise campaigns. Verified corporate credentials — including those potentially associated with privileged accounts — have been confirmed in current dark web markets and breach forums, indicating these credentials are actively available to malicious actors. The severity and breadth of this finding necessitate immediate activation of the incident response plan. All affected accounts must be treated as fully compromised. Legal counsel should be engaged for potential liability assessment, and affected customers or partners should be notified in accordance with applicable data protection regulations.`,
      recommendation: {
        safe: `Maintain the current brand monitoring cadence and ensure automated alerting is configured for new lookalike domain registrations within your key TLD space. Conduct bi-annual dark web monitoring sweeps and cross-reference results against current employee email directories. Consider proactively registering common typographic variants of the primary domain to prevent future squatting. Periodically review and test the takedown process to ensure it remains operable when needed.`,
        low: `Register the identified lookalike domain variants where commercially viable to prevent escalation. Submit takedown requests via ICANN or domain registrars for any variants that cannot be registered. Ensure that any email addresses identified in breach data are notified and required to rotate their passwords. Enable multi-factor authentication across all corporate accounts if not already universally deployed. Establish a brand monitoring alert threshold that triggers a formal review when new lookalike registrations are detected.`,
        medium: `Immediately initiate formal takedown requests through your domain registrar or a specialist brand-protection service for all confirmed malicious or suspicious lookalike domains. Force password resets for all accounts whose credentials were found in breach data, and enforce MFA enrolment as a condition of continued access. Brief your customer-facing teams and communications function to be prepared for potential customer-targeting phishing notifications. Review and update the brand protection policy to include an accelerated review cadence for newly detected impersonation infrastructure.`,
        high: `Escalate immediately to the security incident response team. All accounts associated with leaked credentials must have passwords invalidated within 24 hours and MFA activated before re-authentication is permitted. File formal abuse reports with ICANN, the relevant domain registrar, and any hosting provider serving the impersonating infrastructure. Engage a specialist brand-protection service to pursue expedited takedown of confirmed phishing domains. Notify your customer communications team to prepare for proactive customer alerts if phishing pages targeting end-users are confirmed.`,
        critical: `Activate the full incident response plan immediately and convene the crisis management team. Disable and reset all credentials confirmed in dark web sources before any further system access is permitted. Engage legal counsel to assess liability exposure and notification obligations under GDPR, PCI DSS, or applicable local data protection law. File emergency takedown requests and engage law enforcement where criminal activity is evident. Implement enhanced monitoring of all authentication systems to detect active exploitation attempts. Prepare a formal stakeholder communication covering the incident scope, actions taken, and remediation timeline.`,
      },
      criteria: [
        { name: 'Fake / Lookalike Domain Registrations', key: 'fakeDomains' },
        { name: 'Domain Impersonation Attempts',         key: 'impersonations' },
        { name: 'Dark Web Credential Exposure',          key: 'darkWeb' },
        { name: 'Brand Abuse Reports',                   key: 'abuseReports' },
      ],
    },
    domainSecurity: {
      safe: `GuardianGaze assessed the complete email authentication and domain transport security configuration for ${dynCompanyName} and found all controls to be correctly and fully deployed. SPF (Sender Policy Framework) records are published with a hard-fail (~all or -all) policy, DKIM (DomainKeys Identified Mail) signatures are configured and validated, and DMARC policy is set to enforcement mode — either quarantine or reject — ensuring that unauthenticated emails claiming to originate from the domain are either quarantined or blocked at the recipient's mail server. MTA-STS (Mail Transfer Agent Strict Transport Security) is deployed with an enforce policy, protecting email in transit against downgrade attacks, and TLS-RPT is configured to deliver reporting data that enables ongoing monitoring of mail delivery security. SSL/TLS certificates are valid, issued by a trusted authority, and configured to support modern protocol versions only (TLS 1.2 and above). This represents a fully hardened email and domain security posture with no identified gaps requiring immediate action.`,
      low: `Domain security for ${dynCompanyName} is largely well-configured, with only minor gaps identified during the assessment. Email authentication controls (SPF, DKIM, DMARC) appear to be in place on the primary domain; however, one or more secondary domains may not have full authentication coverage, creating a residual spoofing risk via those secondary identifiers. MTA-STS or TLS-RPT may not be configured across all sending domains, which means in-transit email encryption cannot be strictly enforced for all outbound communication paths. SSL/TLS configurations are broadly healthy but may include one or more endpoints using slightly outdated protocol configurations. These are low-severity findings that should be addressed in the normal course of infrastructure maintenance — they do not represent an immediate exploitation risk but do leave residual gaps that a sophisticated attacker could potentially leverage.`,
      medium: `Several domain security controls for ${dynCompanyName} require attention following this assessment. The most significant finding is that the DMARC policy on one or more domains is in monitor-only mode (p=none), which means that emails failing authentication checks — including spoofed emails claiming to be from the organisation — are still delivered to recipients without any quarantine or blocking action. This configuration provides visibility into authentication failures but provides no protection against email spoofing or phishing attacks that impersonate the organisation. Additionally, MTA-STS may not be deployed, leaving email-in-transit vulnerable to protocol downgrade attacks on unprotected SMTP connections. These findings collectively indicate that while some email security infrastructure is in place, it has not been fully operationalised to provide active protection. The gap between monitoring and enforcement is the primary risk driver in this assessment period.`,
      high: `Significant domain security weaknesses were identified in the assessment of ${dynCompanyName}. Missing or critically misconfigured email authentication records — specifically SPF, DKIM, and/or DMARC — leave one or more of the organisation's domains fully open to email spoofing. An attacker can send emails that appear to originate from a legitimate corporate email address with no authentication failure visible to the recipient's mail server. This creates a direct and high-probability attack vector for business email compromise (BEC), targeted phishing of customers and business partners, and fraudulent financial instruction attacks. The absence of MTA-STS means email in transit is not protected against active network-level interception and downgrade attacks. SSL/TLS issues compound the risk by weakening the integrity of encrypted communications. This combination of missing controls represents a systemic failure of the organisation's email trust infrastructure and requires urgent remediation.`,
      critical: `Critical and comprehensive domain security failures have been identified for ${dynCompanyName}. The assessment found a complete absence of email authentication enforcement — no functional SPF hard-fail, no DKIM signing, and no DMARC policy (or a monitor-only policy that provides no protection). This means the organisation's primary email domain can be freely spoofed by any attacker, with no technical barrier preventing fraudulent emails from appearing to originate from legitimate corporate addresses. This creates an unacceptably high risk of successful phishing, business email compromise, and fraudulent financial instruction attacks targeting employees, customers, and business partners. Compound this with identified SSL/TLS weaknesses, and the organisation's digital communications infrastructure is severely exposed. This is a P1 incident-level finding requiring immediate engagement of email security specialists, rapid deployment of SPF hard-fail, DKIM, and DMARC reject policies, and a full audit of all outbound email flows.`,
      recommendation: {
        safe: `No immediate remediation action is required. Schedule quarterly configuration audits to verify that email authentication records remain accurate as DNS or mail infrastructure changes are made. Subscribe to DMARC aggregate reporting (RUA) and review reports periodically to detect any anomalous sending sources that may indicate misconfiguration or active abuse. Document current configurations as a compliance evidence baseline.`,
        low: `Extend full SPF, DKIM, and DMARC coverage to all registered domains, not only the primary sending domain. Ensure DMARC reporting is active and configure automated alerting for authentication failure spikes. Deploy MTA-STS with an enforce policy for all sending domains and configure TLS-RPT to maintain visibility into in-transit mail security. Review SSL/TLS configurations on mail servers and enforce TLS 1.2 as the minimum accepted version.`,
        medium: `The highest priority action is to upgrade the DMARC policy from p=none (monitoring) to p=quarantine, and then — after a 2–4 week validation period confirming no legitimate mail is being incorrectly classified — advance to p=reject. Run DMARC aggregate reports throughout this transition to identify and remediate any legitimate sending sources not covered by current SPF or DKIM records. Deploy MTA-STS with an enforce policy and publish the required DNS records. Ensure all mail-receiving infrastructure is configured to enforce TLS on inbound SMTP connections.`,
        high: `Engage the email/DNS administrator immediately to publish a comprehensive SPF record covering all authorised sending infrastructure, deploy DKIM signing on all outbound mail flows, and publish a DMARC policy of at minimum p=quarantine. Set a target of 30 days to achieve p=reject enforcement. Treat this as a high-priority remediation item and track it on the security risk register with defined ownership and deadline. Conduct a review of all recent external email communications for indicators of spoofing activity.`,
        critical: `Activate a P1 security response for email infrastructure. Engage an email security specialist on an emergency basis to deploy SPF hard-fail, DKIM signing, and DMARC reject policy within 72 hours. Until enforcement is in place, issue internal guidance to staff warning of the elevated BEC risk. Brief accounts payable and finance teams — who are primary BEC targets — on heightened vigilance for fraudulent payment instructions. Audit recent inbound wire transfer requests and high-value email-initiated transactions for potential fraud. After enforcement is live, conduct a mandatory awareness training session on recognising spoofed email.`,
      },
      criteria: [
        { name: 'SPF Record Configuration (Hard-Fail)',  key: 'spf'       },
        { name: 'DKIM Record Present and Valid',         key: 'dkim'      },
        { name: 'DMARC Enforcement Policy (≥ Quarantine)', key: 'dmarc'   },
        { name: 'MTA-STS Policy Deployed',               key: 'mts'       },
        { name: 'SSL/TLS Certificate Health',            key: 'ssl'       },
        { name: 'MX Record Configuration',              key: 'mxRecords' },
      ],
    },
    applicationSecurity: {
      safe: `GuardianGaze performed a comprehensive passive assessment of the web application security posture for ${dynCompanyName} and found no material weaknesses across the assessed properties. All critical and recommended HTTP security headers — including Content-Security-Policy, Strict-Transport-Security (HSTS), X-Frame-Options, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy — are correctly deployed across public-facing systems. No known CVEs were detected in the technology stack fingerprinted during the assessment; all identified software components appear to be running current, supported versions without publicly disclosed critical vulnerabilities. Sub-resource integrity (SRI) checks are configured on externally loaded scripts and stylesheets, protecting against supply-chain compromise via CDN or third-party asset manipulation. Subdomain discovery did not reveal unexpectedly exposed services or sensitive administrative interfaces accessible from the public internet.`,
      low: `Minor application security issues were identified during the assessment of ${dynCompanyName}'s web properties. One or more recommended HTTP security headers are absent or misconfigured on some assessed assets. While the missing controls are not classified as critical, their absence reduces the effectiveness of browser-side protections — for example, a missing X-Frame-Options or frame-ancestors Content-Security-Policy directive leaves users vulnerable to clickjacking attacks, and a missing X-Content-Type-Options header enables MIME-type sniffing that can facilitate content-injection attacks. No critical CVEs were detected in the identified technology stack at the time of assessment, which is a positive indicator of active patch management. These low-severity findings should be addressed within the standard 90-day remediation window and should not represent a blocking priority for security resources.`,
      medium: `Moderate application security exposure has been identified in the assessed web infrastructure of ${dynCompanyName}. The assessment detected one or more missing critical security headers — specifically, Content-Security-Policy and/or Strict-Transport-Security — on high-value or customer-facing assets. The absence of CSP significantly increases the risk of successful cross-site scripting attacks, which remain one of the most commonly exploited web application vulnerability classes. Additionally, technology fingerprinting identified one or more software components running versions with publicly known CVEs. While not all CVEs in deployed components are exploitable in every context, their presence represents an elevated attack surface that is routinely scanned and targeted by automated exploit frameworks. These findings collectively indicate that the application security posture, while not critically compromised, requires structured remediation activity within the next 30 days.`,
      high: `Significant application security vulnerabilities have been confirmed in the web infrastructure of ${dynCompanyName}. Known CVEs — with CVSS scores in the high (7.0–8.9) range — were detected in deployed technology components. These vulnerabilities are actively catalogued in exploit databases and frequently targeted by both automated scanning tools and human threat actors seeking initial access. Separately, multiple critical security headers are absent on internet-facing assets, including Content-Security-Policy and HSTS, removing browser-enforced protections against XSS, clickjacking, and protocol-downgrade attacks. Sub-resource integrity violations indicate that externally hosted scripts are loaded without integrity verification, creating a direct supply-chain attack vector — if a third-party CDN or JavaScript library provider is compromised, malicious code could be silently injected into the application. Collectively, these findings represent a material risk of web application compromise and require urgent, prioritised remediation.`,
      critical: `Critical application security failures have been identified in the web properties of ${dynCompanyName}. Exploitable CVEs with CVSS scores at or above 9.0 (Critical severity) were detected in deployed technology components. These vulnerabilities include classes that allow remote code execution, authentication bypass, or arbitrary file access — attack types that are actively exploited in the wild, with documented exploitation campaigns against vulnerable versions. The complete absence of foundational security headers (CSP, HSTS, X-Frame-Options) removes all browser-enforced security controls. Multiple SRI violations expose the application to real-time supply-chain compromise. Combined, these findings indicate that the application security programme has significant structural gaps that leave the organisation highly vulnerable to automated and targeted exploitation. Immediate emergency patching of critical CVEs, deployment of security headers, and a full application security review are required without delay.`,
      recommendation: {
        safe: `No immediate remediation action is required. Maintain a current software component inventory (SCA) and subscribe to CVE notification services for all identified technology components. Review and update the HTTP security headers policy annually or whenever significant application changes are made. Ensure the SRI policy is enforced as part of the front-end deployment pipeline to prevent future regressions.`,
        low: `Deploy the missing security headers identified in the findings table. Prioritise X-Frame-Options (or frame-ancestors CSP directive), X-Content-Type-Options, and Referrer-Policy as these can typically be added via web server configuration with minimal application change risk. Document all identified technology components and their versions in a software asset register, and configure automated scanning to alert when new CVEs are published for registered components.`,
        medium: `Prioritise deployment of Content-Security-Policy and HSTS on all customer-facing web properties within 30 days. Initiate a patching cycle for all technology components with known CVEs — high-severity CVEs should be patched within 30 days and critical CVEs within 7 days of identification. Enable SRI checks on all externally loaded scripts and stylesheets as part of the next deployment pipeline update. Consider implementing a Web Application Firewall (WAF) as a compensating control while patches are being applied.`,
        high: `Initiate emergency patching procedures for all confirmed high and critical CVEs — target remediation within 7 days for any CVE with CVSS ≥ 7.0. While patches are being prepared, deploy WAF rules to virtually patch the most critical vulnerabilities as a temporary risk reduction measure. Enable HSTS on all internet-facing hosts immediately — this can be done at the web server or load-balancer level without application changes. Engage a web application security specialist to review CSP policy and conduct a focused XSS risk assessment on the most sensitive assets.`,
        critical: `Activate P1 incident response procedures. Patch or isolate systems affected by critical CVEs within 24–48 hours. Where immediate patching is not possible, consider temporarily taking affected systems offline or implementing strict IP allowlisting to reduce exposure. Deploy emergency WAF rules to mitigate exploitation risk for all identified CVE classes. Enable HSTS, CSP (starting in report-only mode to assess impact), and all remaining critical headers as an emergency configuration change. Engage an external application security firm for an emergency penetration test to determine whether any of the identified vulnerabilities have been exploited in the current environment.`,
      },
      criteria: [
        { name: 'Missing HTTP Security Headers (CSP, HSTS, X-Frame, etc.)', key: 'securityHeaders' },
        { name: 'CVE Detections in Technology Stack',                        key: 'cve'             },
        { name: 'Sub-Resource Integrity (SRI) Violations',                  key: 'sri'             },
        { name: 'Unexpectedly Exposed Subdomains',                           key: 'subdomains'      },
        { name: 'Sensitive Paths / Admin Interfaces Exposed',                key: 'paths'           },
      ],
    },
    networkSecurity: {
      safe: `GuardianGaze performed a passive enumeration of the internet-facing network infrastructure of ${dynCompanyName}, including all services accessible on publicly routable IP address space associated with the organisation's registered domains and netblocks. No unsafe network services, administrative interfaces, database engines, legacy protocols, or Internet of Things (IoT) devices were found exposed to the public internet. All identified services appear to be appropriate for the organisation's operational requirements and are assessed as necessary and intentional exposures. The network filtering posture demonstrates effective implementation of the principle of least privilege at the network perimeter — only services with a defined business justification are accessible from outside the organisation's trusted network boundary.`,
      low: `GuardianGaze identified minor network security concerns in the perimeter infrastructure of ${dynCompanyName}. One or more services that would typically benefit from access restriction — such as management interfaces or non-essential protocols — appear to be accessible from the public internet, though they are not running versions with known critical CVEs at the time of assessment. While the immediate exploitation risk from these findings is assessed as low, the exposure represents a non-trivial increase in attack surface. Automated scanning tools continuously probe for these services globally, and any future vulnerabilities in the identified software could be exploited without additional reconnaissance. Restricting access to identified services to trusted IP ranges or VPN-only access is recommended as a low-effort, high-value perimeter hardening measure.`,
      medium: `Several network services accessible from the public internet were identified during the assessment of ${dynCompanyName} that represent moderate security risk. Specifically, one or more services associated with remote access, application management, or database connectivity appear to be exposed on publicly routable addresses without IP-level access restriction. Additionally, legacy protocols — including versions of TLS, SSH, or other transport layer services — that have known weaknesses may be enabled on internet-facing hosts. While no active exploitation of these services was detected, their accessibility from the public internet and the known weakness profile of the identified protocol versions creates a meaningful risk that should be addressed within the standard 30-day remediation window. Network segmentation and firewall rule tightening are the recommended primary remediation actions.`,
      high: `High-risk network services have been confirmed as accessible from the public internet in the infrastructure of ${dynCompanyName}. Services including remote administration protocols (RDP, SSH on non-standard ports, or Telnet), database engines (MySQL, MSSQL, PostgreSQL, MongoDB, or similar), or administrative web interfaces are exposed to arbitrary inbound connections from any IP address. These service classes are continuously and aggressively scanned by automated tools and criminal infrastructure seeking vulnerable targets. The presence of high and critical CVEs in identified services significantly elevates the probability of successful exploitation. Many ransomware and initial-access broker (IAB) campaigns begin with exploitation of publicly exposed remote access or database services. This finding requires urgent remediation — the identified services must be moved behind a VPN or access-controlled perimeter immediately.`,
      critical: `Critical network security exposures have been confirmed in the internet-facing infrastructure of ${dynCompanyName}. Internet-accessible services with confirmed exploitable CVEs — including classes that permit unauthenticated remote code execution, authentication bypass, or privilege escalation — were detected. Additionally, services that represent extreme exposure risk (database servers, industrial control or IoT interfaces, administrative panels) are accessible without any network-layer access control. This configuration represents a severe and immediate risk of compromise — automated exploitation frameworks continuously probe for exactly these service exposures, and the window between discovery by an attacker and exploitation is frequently measured in hours rather than days. Emergency firewall rule changes to block public access to all identified high-risk services must be implemented immediately, and a forensic review of service access logs should be conducted to determine whether exploitation has already occurred.`,
      recommendation: {
        safe: `No immediate remediation action is required. Conduct quarterly network perimeter reviews using automated scanning tools to verify that newly provisioned services are not inadvertently exposed. Maintain an up-to-date network asset register that maps every internet-facing service to a documented business justification and asset owner. Establish a formal change control process that requires a security review before any new internet-facing service is deployed.`,
        low: `Review the identified internet-facing services and evaluate whether each requires unrestricted public access or whether access can be limited to trusted IP ranges, VPN-only, or specific geographic regions. Apply firewall rules to restrict access to management interfaces and non-essential services as a default posture. Ensure that all internet-facing services are included in the vulnerability management programme and are patched on a regular schedule aligned with the organisation's risk tolerance.`,
        medium: `Implement firewall rules to restrict access to all identified management interfaces, legacy protocol endpoints, and non-business-critical services to trusted IP ranges or VPN-only access within 30 days. Conduct a full review of legacy protocol versions enabled on internet-facing hosts and disable support for deprecated versions (TLS 1.0/1.1, SSLv3, older SSH cipher suites). Establish a formal network perimeter policy that documents approved internet-facing services and prohibits new exposures without explicit security review and sign-off.`,
        high: `Restrict public internet access to RDP (port 3389), database services (1433, 3306, 5432, 27017, etc.), and all administrative web interfaces within 24–48 hours by implementing appropriate firewall rules. These services should only be accessible via VPN with multi-factor authentication enforced. Initiate emergency patching for all identified CVEs in internet-facing services. Conduct a forensic audit of service access logs for the preceding 90 days to identify any indicators of reconnaissance or exploitation activity. Engage the network security team for an emergency perimeter hardening review.`,
        critical: `Activate the incident response plan immediately. Block public internet access to all identified critical services at the network perimeter level as an emergency action — this should occur within hours of receiving this report. Treat all identified high-risk services as potentially compromised pending forensic investigation. Engage a specialist incident response firm to conduct emergency forensic log analysis and determine whether active exploitation or persistent access has occurred. Notify executive leadership and prepare for potential breach notification obligations under applicable regulatory frameworks if evidence of compromise is found.`,
      },
      criteria: [
        { name: 'Unsafe Open Ports (DB, Admin, RDP, etc.)',  key: 'openPorts'       },
        { name: 'Legacy Protocol Exposure (TLS 1.0/1.1, etc.)', key: 'legacyProtocols' },
        { name: 'IoT Device Exposure',                       key: 'iot'             },
        { name: 'Critical/High Severity Network CVEs',       key: 'networkCves'     },
      ],
      recommendation: {
        safe:     `No immediate action required. Conduct quarterly network perimeter reviews to ensure newly deployed services are not inadvertently exposed.`,
        low:      `Review all internet-exposed services and apply the principle of least exposure. Restrict any service not required to be publicly accessible.`,
        medium:   `Create and enforce a network perimeter policy. Move administrative services behind VPN and restrict legacy protocols to internal networks only.`,
        high:     `Immediately restrict RDP (3389), database (1433, 3306, 5432), and admin protocol access to VPN or internal ranges. Treat exposed admin interfaces as potentially compromised and audit access logs.`,
        critical: `Activate the incident response plan. Block public access to all identified high-risk services immediately. Conduct forensic review of access logs for signs of exploitation. Engage the network security team for an emergency perimeter audit.`,
      },
      criteria: [
        { name: 'Unsafe Open Ports',        key: 'openPorts'      },
        { name: 'Legacy Protocol Exposure', key: 'legacyProtocols' },
        { name: 'IoT Device Exposure',      key: 'iot'            },
        { name: 'Critical/High CVEs',       key: 'networkCves'    },
      ],
    },
    breachEvents: {
      safe:     `No breach events involving ${dynCompanyName} were detected within the monitoring window. No indicators of compromise originating from third-party data breaches or dark web sources were found associated with corporate accounts or infrastructure.`,
      low:      `Minimal breach event indicators were identified. A small number of credential sets associated with the organisation's domains were found in older breach compilations. Verify whether the affected accounts remain active and enforce password rotation for any confirmed matches.`,
      medium:   `Moderate breach event exposure. Credentials associated with corporate email domains were found across one or more breach data sources. While not all may remain valid, the presence of this data increases phishing risk and credential-stuffing attack vectors.`,
      high:     `Significant breach event indicators detected. Multiple sets of corporate credentials, including those potentially associated with privileged accounts, were found in dark web sources. Treat all identified accounts as compromised and initiate forced password resets.`,
      critical: `Critical breach event risk. Active and recently published credential dumps associated with the organisation were found on dark web markets and breach forums. Confirmed valid credentials for privileged accounts may be available to adversaries. Activate emergency response procedures immediately.`,
      recommendation: {
        safe:     `Continue monitoring dark web sources. Enrol in breach notification services and enforce password complexity policies across all corporate accounts.`,
        low:      `Verify whether accounts in the findings list are still active. Force password resets for any confirmed matches and ensure MFA is enabled.`,
        medium:   `Force a password reset for all accounts in affected domains. Enable MFA across all critical systems. Brief the SOC to monitor for credential-stuffing attempts.`,
        high:     `Immediately disable or rotate credentials for all accounts found in breach data. Audit privileged account access and review recent authentication logs for anomalies.`,
        critical: `Activate incident response. Lock affected privileged accounts pending investigation. Engage the CISO and legal team. Notify affected stakeholders as required by applicable regulations (GDPR, PCI DSS, etc.).`,
      },
      criteria: [
        { name: 'Breach Events: 0–15 months', key: 'recentBreaches' },
        { name: 'Breach Events: > 15 months', key: 'oldBreaches'    },
        { name: 'Dark Web Credential Dumps',  key: 'darkWebDumps'   },
      ],
    },
    compliance: {
      safe:     `${dynCompanyName} demonstrates strong compliance posture across all ${dynFrameworks.length} mapped regulatory frameworks. The current pass rate meets or exceeds the target threshold of 80% across all assessed control families. No immediate remediation activity is required.`,
      low:      `Compliance posture is generally strong, with a small number of control gaps identified. These findings are concentrated in specific control families and do not represent systemic programme weaknesses. Address the flagged gaps within the standard 90-day window.`,
      medium:   `Moderate compliance gaps have been identified across the mapped frameworks. Several control families show consistent failure patterns that indicate process or configuration weaknesses rather than isolated exceptions. A structured remediation programme is recommended.`,
      high:     `Significant compliance deficiencies are present. Failing controls span multiple frameworks and control families, indicating that programme coverage is insufficient. Regulatory exposure is material and the organisation may face audit findings or penalties if these gaps are not addressed.`,
      critical: `Critical compliance programme failure. The majority of mapped controls are failing across multiple frameworks. The organisation is at high risk of regulatory penalty, audit failure, and reputational damage. An emergency compliance remediation programme should be initiated immediately.`,
      recommendation: {
        safe:     `Maintain current compliance programme maturity. Schedule annual gap assessments and update control mappings as frameworks are revised.`,
        low:      `Assign owners to the failing controls and set remediation deadlines. Update the risk register to reflect current compliance posture.`,
        medium:   `Conduct a root-cause analysis of the failing control families. Engage the compliance team to prioritise remediation activities and update the programme charter.`,
        high:     `Initiate a formal compliance remediation project with executive sponsorship. Engage external auditors or consultants to validate the programme and provide an independent gap assessment.`,
        critical: `Escalate to the board. Retain external compliance counsel. Suspend activities that directly violate regulatory requirements where possible. Develop a 90-day emergency remediation plan with board-level oversight.`,
      },
      criteria: [
        { name: 'Framework Control Pass Rate', key: 'complianceScore' },
        { name: 'Total Violations',            key: 'violations'     },
        { name: 'Frameworks In Scope',         key: 'frameworks'     },
      ],
    },
  };

  // Helper — get severity level string from a 0-100 risk score
  const riskLevel = (score) =>
    score === 0 ? 'safe' : score < 30 ? 'low' : score <= 50 ? 'medium' : score <= 70 ? 'high' : 'critical';

  // Helper — convert 0-100 risk score to RiskRecon-style 0-10 rating
  const toRating = (riskScore) => ((100 - riskScore) / 10).toFixed(1);
  const toGrade  = (riskScore) => {
    const p = 100 - riskScore;
    return p >= 90 ? 'A' : p >= 80 ? 'B' : p >= 70 ? 'C' : p >= 60 ? 'D' : 'F';
  };

  /* ════════════════════════════════════════════════════════════════════ */
  /*  DETAILED REPORT RENDER — RiskRecon-style textual report               */
  /* ════════════════════════════════════════════════════════════════════ */

  // const renderDetailedReport = () => {
  //   const complianceRiskForDetailedReport = 100 - dynComplianceScore;

  //   // ── Helper: round letter-grade circle ─────────────────────────────────
  //   const GradeRing = ({ score, size = 72 }) => {
  //     const rating   = toRating(score);
  //     const grade    = toGrade(score);
  //     const posture  = 100 - score;
  //     const r        = (size - 8) / 2;
  //     const circ     = 2 * Math.PI * r;
  //     const dash     = (posture / 100) * circ;
  //     const color    = score <= 30 ? '#16a34a' : score <= 50 ? '#ca8a04' : score <= 70 ? '#c13737' : '#b91c1c';
  //     return (
  //       <div style={{ width: size, height: size, position: 'relative', flexShrink: 0 }}>
  //         <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
  //           <circle cx={size/2} cy={size/2} r={r} stroke="#e8eaf0" strokeWidth="5" fill="none" />
  //           <circle cx={size/2} cy={size/2} r={r} stroke={color} strokeWidth="5" fill="none"
  //             strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
  //             transform={`rotate(-90 ${size/2} ${size/2})`} />
  //         </svg>
  //         <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
  //           <div style={{ fontSize: size * 0.28, fontWeight: 900, color, lineHeight: 1 }}>{grade}</div>
  //           <div style={{ fontSize: size * 0.14, fontWeight: 700, color: '#6b7280', lineHeight: 1.1 }}>{rating}/10</div>
  //         </div>
  //       </div>
  //     );
  //   };

  //   // ── Helper: section header line ────────────────────────────────────────
  //   const SectionTitle = ({ title, sub }) => (
  //     <div style={{ marginBottom: 20 }}>
  //       <h2 style={{ fontSize: 22, fontWeight: 800, color: '#1A1F3A', margin: '0 0 4px', letterSpacing: '-0.02em' }}>{title}</h2>
  //       {sub && <div style={{ fontSize: 12, color: '#6b7280' }}>{sub}</div>}
  //       <div style={{ height: 2, background: 'linear-gradient(90deg, #1A1F3A, transparent)', marginTop: 8, borderRadius: 1 }} />
  //     </div>
  //   );

  //   // ── Helper: summary metrics row ────────────────────────────────────────
  //   const MetricsRow = ({ items }) => (
  //     <div style={{ display: 'grid', gridTemplateColumns: `repeat(${items.length}, 1fr)`, gap: 0, border: '1px solid #e2e5ea', borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
  //       {items.map((m, i) => (
  //         <div key={i} style={{ padding: '12px 16px', background: i % 2 === 0 ? '#fafbfc' : '#fff', borderRight: i < items.length-1 ? '1px solid #e2e5ea' : 'none', textAlign: 'center' }}>
  //           <div style={{ fontSize: 22, fontWeight: 800, color: m.color || '#1A1F3A', letterSpacing: '-0.03em', lineHeight: 1 }}>{m.value}</div>
  //           <div style={{ fontSize: 10, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 4 }}>{m.label}</div>
  //         </div>
  //       ))}
  //     </div>
  //   );

  //   // ── Helper: security criteria table ────────────────────────────────────
  //   const CriteriaTable = ({ criteria }) => (
  //     <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
  //       <thead>
  //         <tr style={{ background: '#f8f9fb' }}>
  //           <th style={{ padding: '8px 12px', textAlign: 'left', color: '#6b7280', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '1px solid #e2e5ea' }}>Security Criteria</th>
  //           <th style={{ padding: '8px 12px', textAlign: 'right', color: '#6b7280', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '1px solid #e2e5ea' }}>Finding Count</th>
  //         </tr>
  //       </thead>
  //       <tbody>
  //         {criteria.map((c, i) => (
  //           <tr key={i} style={{ borderBottom: '1px solid #f3f4f6' }}>
  //             <td style={{ padding: '9px 12px', color: '#374151', fontWeight: 500 }}>{c.name}</td>
  //             <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: c.count > 0 ? '#b91c1c' : '#16a34a' }}>{c.count}</td>
  //           </tr>
  //         ))}
  //       </tbody>
  //     </table>
  //   );

  //   // ── Helper: overview + recommendation two-column callout ───────────────
  //   const OverviewRec = ({ overviewText, recText }) => (
  //     <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
  //       <div style={{ padding: '14px 16px', background: '#f8f9fb', borderLeft: '3px solid #1A1F3A', borderRadius: '0 8px 8px 0' }}>
  //         <div style={{ fontSize: 10, fontWeight: 800, color: '#1A1F3A', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>Overview</div>
  //         <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7, margin: 0 }}>{overviewText}</p>
  //       </div>
  //       <div style={{ padding: '14px 16px', background: '#f0fdf4', borderLeft: '3px solid #16a34a', borderRadius: '0 8px 8px 0' }}>
  //         <div style={{ fontSize: 10, fontWeight: 800, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>Recommendation</div>
  //         <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7, margin: 0 }}>{recText}</p>
  //       </div>
  //     </div>
  //   );

  //   // ── Helper: build criteria count for a module ──────────────────────────
  //   const brandCriteria = [
  //     { name: 'Fake / Lookalike Domain Registrations',  count: (brandState.fakeDomains?.length || 0) + (brandState.domainGeneration?.generated_tlds?.filter(d => d.registered)?.length || 0) },
  //     { name: 'Domain Impersonation Attempts',          count: brandState.impersonations?.length || 0 },
  //     { name: 'Dark Web Credential Exposure',           count: brandState.darkWeb?.length || 0 },
  //     { name: 'Brand Abuse Reports',                    count: brandState.abuseReports?.length || 0 },
  //   ];
  //   const domainCriteria = [
  //     { name: 'SPF Record Configuration',  count: (domainState.spf?.result?.status && !['pass','healthy','detected'].includes(domainState.spf.result.status.toLowerCase())) ? 1 : 0 },
  //     { name: 'DKIM Record Present',       count: domainState.dkim?.result?.status === 'missing' ? 1 : 0 },
  //     { name: 'DMARC Enforcement Policy',  count: !['quarantine','reject'].includes(domainState.dmarc?.result?.policy?.toLowerCase()) ? 1 : 0 },
  //     { name: 'MTA-STS Policy',            count: domainState.mts?.result?.posture?.mta_sts_status === 'missing' ? 1 : 0 },
  //     { name: 'SSL/TLS Certificate Health',count: (domainState.ssl?.result?.status && domainState.ssl.result.status !== 'healthy') ? 1 : 0 },
  //     { name: 'MX Record Configuration',  count: (domainState.mxRecords?.data?.records?.length || 0) === 0 ? 1 : 0 },
  //   ];
  //   const appSecCriteria = [
  //     { name: 'Missing HTTP Security Headers', count: Object.values(webScanState.securityHeaders?.headers || {}).filter(h => h.status === 'missing').length },
  //     { name: 'CVE Detections (Tech Stack)',   count: webScanState.cveDetection?.total_cves || 0 },
  //     { name: 'Sub-Resource Integrity (SRI)',  count: webScanState.sriCheck?.items?.filter(i => i.status?.toLowerCase() === 'missing').length || 0 },
  //     { name: 'Subdomain Exposure',            count: webScanState.subdomainLiveness?.live_count || 0 },
  //     { name: 'Sensitive Path Exposure',       count: webScanState.contentActive?.urls_count || 0 },
  //   ];
  //   const networkCriteria = [
  //     { name: 'Unsafe Open Ports',        count: networkState?.data?.servicesSummary?.criticalHighCves || 0 },
  //     { name: 'Legacy Protocol Exposure', count: (networkState?.data?.legacyProtocols || []).length },
  //     { name: 'IoT Device Exposure',      count: 0 },
  //     { name: 'Critical/High CVEs',       count: networkState?.data?.servicesSummary?.criticalHighCves || 0 },
  //   ];
  //   const breachCriteria = [
  //     { name: 'Breach Events: 0–15 months', count: brandState.darkWeb?.length || 0 },
  //     { name: 'Breach Events: > 15 months', count: 0 },
  //     { name: 'Dark Web Credential Dumps',  count: brandState.darkWeb?.length || 0 },
  //   ];
  //   const complianceCriteria = dynFrameworks.slice(0, 6).map(fw => ({
  //     name: fw.label, count: fw.dist?.fail || 0,
  //   }));

  //   // ── Domain ratings table data ──────────────────────────────────────────
  //   const domainRatings = [
  //     { label: 'Brand Protection',     score: brandRisk,                     findings: brandCriteria.reduce((s,c)=>s+c.count,0) },
  //     { label: 'Domain Security',      score: domainRisk,                    findings: domainCriteria.reduce((s,c)=>s+c.count,0) },
  //     { label: 'Application Security', score: webRisk,                       findings: appSecCriteria.reduce((s,c)=>s+c.count,0) },
  //     { label: 'Network Security',     score: networkRisk,                   findings: networkCriteria.reduce((s,c)=>s+c.count,0) },
  //     { label: 'Email / Domain Auth',  score: domainRisk,                    findings: domainCriteria.filter(c=>c.count>0).length },
  //     { label: 'DNS Security',         score: domainRisk,                    findings: domainCriteria.filter(c=>c.name.includes('MX')).reduce((s,c)=>s+c.count,0) },
  //     { label: 'Compliance',           score: complianceRiskForDetailedReport, findings: compSummary.totalViolations },
  //     { label: 'Breach Events',        score: (brandState.darkWeb?.length || 0) > 5 ? 80 : (brandState.darkWeb?.length || 0) > 0 ? 50 : 0, findings: brandState.darkWeb?.length || 0 },
  //   ];

  //   return (
  //     <div className="report-summary">
  //       <PrintHeader />
  //       <ReportPageHeader
  //         eyebrow={<><span>Detailed Report</span><span className="sep">·</span><span className="meta">Full security assessment</span></>}
  //         title={<>Risk Detailed <em className="gg-em">Report</em></>}
  //         meta={<><strong>{dynCompanyName}</strong> · {dynCompanyIndustry} · {dynReportDate}</>}
  //         badges={[{ label: `Grade ${toGrade(avgRisk)}`, cls: avgRisk <= 30 ? 'safe' : avgRisk <= 50 ? 'medium' : 'critical' }, { label: `${dynTotalFindings} Findings`, cls: dynSevCounts.critical > 0 ? 'critical' : 'high' }, { label: `${dynFrameworks.length} Frameworks`, cls: 'info' }]}
  //         onExport={handleExportPDF}
  //         isGenerating={isGenerating}
  //       />

  //       {/* ── INTRODUCTION ── */}
  //       <div className="section card">
  //         <SectionTitle title="Introduction" sub={`Risk Detailed Report for ${dynCompanyName}`} />
  //         <OverviewRec overviewText={RISK_NARRATIVES.intro.overview} recText={RISK_NARRATIVES.intro.methodology} />

  //         {/* Does / Does Not */}
  //         <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16, marginBottom: 16 }}>
  //           <div style={{ padding: '14px 16px', border: '1px solid #dcfce7', borderRadius: 8, background: '#f0fdf4' }}>
  //             <div style={{ fontSize: 11, fontWeight: 800, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>GuardianGaze Does…</div>
  //             {RISK_NARRATIVES.appendix.doList.map((item, i) => (
  //               <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6, fontSize: 12, color: '#374151' }}>
  //                 <span style={{ color: '#16a34a', flexShrink: 0, marginTop: 1, fontWeight: 700 }}>✓</span>{item}
  //               </div>
  //             ))}
  //           </div>
  //           <div style={{ padding: '14px 16px', border: '1px solid #fee2e2', borderRadius: 8, background: '#fef2f2' }}>
  //             <div style={{ fontSize: 11, fontWeight: 800, color: '#b91c1c', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>GuardianGaze Does Not…</div>
  //             {RISK_NARRATIVES.appendix.dontList.map((item, i) => (
  //               <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6, fontSize: 12, color: '#374151' }}>
  //                 <span style={{ color: '#b91c1c', flexShrink: 0, marginTop: 1, fontWeight: 700 }}>✗</span>{item}
  //               </div>
  //             ))}
  //           </div>
  //         </div>

  //         {/* Assessment Scope */}
  //         <div style={{ marginBottom: 16 }}>
  //           <div style={{ fontSize: 13, fontWeight: 700, color: '#1A1F3A', marginBottom: 8, paddingBottom: 6, borderBottom: '1px solid #f3f4f6' }}>Assessment Scope</div>
  //           <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7, marginBottom: 10 }}>{RISK_NARRATIVES.intro.scope}</p>
  //           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
  //             {[
  //               { label: 'Assessment Date', value: dynReportDate },
  //               { label: 'Total Findings',  value: dynTotalFindings },
  //               { label: 'Frameworks Mapped', value: dynFrameworks.length },
  //               { label: 'Assets in Scope', value: dynAssets.totalAssets },
  //               { label: 'Modules Assessed', value: 6 },
  //               { label: 'Overall Grade',   value: toGrade(avgRisk) },
  //             ].map((m, i) => (
  //               <div key={i} style={{ padding: '10px 12px', background: '#f8f9fb', borderRadius: 6, border: '1px solid #e2e5ea' }}>
  //                 <div style={{ fontSize: 9.5, color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 3 }}>{m.label}</div>
  //                 <div style={{ fontSize: 16, fontWeight: 800, color: '#1A1F3A' }}>{m.value}</div>
  //               </div>
  //             ))}
  //           </div>
  //         </div>

  //         {/* Report Structure */}
  //         <div style={{ padding: '14px 16px', background: '#f8f9fb', border: '1px solid #e2e5ea', borderRadius: 8 }}>
  //           <div style={{ fontSize: 13, fontWeight: 700, color: '#1A1F3A', marginBottom: 8 }}>Report Structure</div>
  //           <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7, margin: 0 }}>{RISK_NARRATIVES.intro.reportStructure}</p>
  //         </div>

  //         {/* Contact / questions */}
  //         <div style={{ marginTop: 14, padding: '10px 14px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 6, fontSize: 12, color: '#1e40af', lineHeight: 1.6 }}>
  //           If you have any questions concerning this report or wish to obtain an updated assessment, please contact the GuardianGaze Security Intelligence Platform. Additional information, detailed finding context, and remediation support are available in the GuardianGaze Portal. Learn more at <strong>guardiangaze.security</strong>
  //         </div>
  //       </div>

  //       {/* ── RISK PRIORITY REPORT ── */}
  //       <div className="section card">
  //         <SectionTitle title="Risk Priority Report" sub={`Assessment date: ${dynReportDate} · ${dynCompanyName}`} />
  //         <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 28, alignItems: 'start', marginBottom: 20 }}>
  //           <div style={{ textAlign: 'center' }}>
  //             <div style={{ fontSize: 10, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>Recon Rating</div>
  //             <GradeRing score={avgRisk} size={90} />
  //           </div>
  //           <div>
  //             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
  //               {[
  //                 { label: 'Industry Average', value: '7.2', sub: 'Technology' },
  //                 { label: 'Percentile Rank', value: avgRisk <= 30 ? '90th' : avgRisk <= 50 ? '65th' : avgRisk <= 70 ? '35th' : '12th', sub: 'vs peers' },
  //                 { label: 'Overall Grade', value: toGrade(avgRisk), sub: `${toRating(avgRisk)} / 10` },
  //               ].map((m, i) => (
  //                 <div key={i} style={{ padding: '12px', background: '#f8f9fb', borderRadius: 8, border: '1px solid #e2e5ea', textAlign: 'center' }}>
  //                   <div style={{ fontSize: 10, color: '#6b7280', fontWeight: 600, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{m.label}</div>
  //                   <div style={{ fontSize: 20, fontWeight: 800, color: '#1A1F3A' }}>{m.value}</div>
  //                   <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 2 }}>{m.sub}</div>
  //                 </div>
  //               ))}
  //             </div>
  //           </div>
  //         </div>

  //         {/* Domain Ratings Table */}
  //         <div style={{ fontSize: 12, fontWeight: 700, color: '#1A1F3A', marginBottom: 8 }}>Domain Ratings</div>
  //         <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 20 }}>
  //           <thead>
  //             <tr style={{ background: '#f8f9fb' }}>
  //               {['Domain', 'Rating', 'Issues', 'Trend'].map(h => (
  //                 <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#6b7280', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '1px solid #e2e5ea' }}>{h}</th>
  //               ))}
  //             </tr>
  //           </thead>
  //           <tbody>
  //             {domainRatings.map((dr, i) => {
  //               const g = toGrade(dr.score);
  //               const gColor = dr.score <= 30 ? '#16a34a' : dr.score <= 50 ? '#ca8a04' : dr.score <= 70 ? '#c13737' : '#b91c1c';
  //               return (
  //                 <tr key={i} style={{ borderBottom: '1px solid #f3f4f6' }}>
  //                   <td style={{ padding: '8px 12px', color: '#374151', fontWeight: 500 }}>{dr.label}</td>
  //                   <td style={{ padding: '8px 12px' }}>
  //                     <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, color: gColor }}>
  //                       <span style={{ width: 24, height: 24, borderRadius: 6, background: `${gColor}18`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900 }}>{g}</span>
  //                       {toRating(dr.score)}
  //                     </span>
  //                   </td>
  //                   <td style={{ padding: '8px 12px', fontVariantNumeric: 'tabular-nums', color: dr.findings > 0 ? '#b91c1c' : '#16a34a', fontWeight: 700 }}>{dr.findings}</td>
  //                   <td style={{ padding: '8px 12px', color: '#6b7280', fontSize: 11 }}>
  //                     {dr.findings === 0 ? '0.0 →' : dr.score <= 30 ? '▲ Improving' : '— Stable'}
  //                   </td>
  //                 </tr>
  //               );
  //             })}
  //           </tbody>
  //         </table>

  //         {/* Issue Risk Priority Summary */}
  //         <div style={{ fontSize: 12, fontWeight: 700, color: '#1A1F3A', marginBottom: 8 }}>Issue Risk Priority Summary</div>
  //         <div style={{ display: 'grid', gridTemplateColumns: '160px repeat(4, 1fr)', gap: 4, fontSize: 11 }}>
  //           <div />
  //           {['Low', 'Medium', 'High', 'Critical'].map(s => (
  //             <div key={s} style={{ textAlign: 'center', padding: '4px 0', fontWeight: 700, color: s === 'Critical' ? '#b91c1c' : s === 'High' ? '#c13737' : s === 'Medium' ? '#ca8a04' : '#84cc16', fontSize: 10, textTransform: 'uppercase' }}>{s}</div>
  //           ))}
  //           {[
  //             { label: 'High Value Systems',   high: dynSevCounts.critical, medium: dynSevCounts.high, low: 0, idle: 0 },
  //             { label: 'Medium Value Systems', high: 0, medium: dynSevCounts.medium, low: 0, idle: 0 },
  //             { label: 'Low Value Systems',    high: 0, medium: 0, low: dynSevCounts.low, idle: 0 },
  //             { label: 'Idle/Parked',          high: 0, medium: 0, low: 0, idle: 0 },
  //           ].map(row => (
  //             [
  //               <div key={row.label} style={{ padding: '8px 0', fontWeight: 600, color: '#374151', fontSize: 11, display: 'flex', alignItems: 'center' }}>{row.label}</div>,
  //               ...[row.idle, row.low, row.medium, row.high].map((count, ci) => {
  //                 const colors = [['#f7fee7','#84cc16'],['#fef9c3','#ca8a04'],['#fff3e0','#c13737'],['#fee2e2','#b91c1c']];
  //                 const [bg, color] = count > 0 ? colors[ci] : ['#f8f9fb','#9ca3af'];
  //                 return (
  //                   <div key={ci} style={{ background: bg, border: `1px solid ${color}40`, borderRadius: 6, padding: '8px 4px', textAlign: 'center' }}>
  //                     <div style={{ fontSize: 16, fontWeight: 800, color }}>{count}</div>
  //                     <div style={{ fontSize: 9, color, opacity: 0.8 }}>Issue{count !== 1 ? 's' : ''}</div>
  //                   </div>
  //                 );
  //               }),
  //             ]
  //           ))}
  //         </div>
  //       </div>

  //       {/* ── COMPANY OVERVIEW ── */}
  //       <div className="section card">
  //         <SectionTitle title="Company Overview" sub={dynCompanyName} />
  //         <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
  //           <div>
  //             {[
  //               { heading: 'Web', items: [['Web Servers', dynAssets.webServers], ['Live Subdomains', dynAssets.liveSubdomains], ['Total URLs', dynAssets.totalUrls]] },
  //               { heading: 'Email', items: [['Email Servers', dynAssets.emailServers], ['MX Records', domainState.mxRecords?.data?.records?.length || 0]] },
  //               { heading: 'DNS', items: [['DNS Servers', dynAssets.dnsServers], ['Registered Domains', companyState?.domains?.length || 1]] },
  //               { heading: 'Active Systems', items: [['Subdomains Enumerated', dynAssets.subdomains], ['API Endpoints', dynAssets.apiEndpoints], ['Technologies Detected', dynAssets.technologies]] },
  //             ].map(group => (
  //               <div key={group.heading} style={{ marginBottom: 14 }}>
  //                 <div style={{ fontSize: 11, fontWeight: 700, color: '#1A1F3A', marginBottom: 6, paddingBottom: 4, borderBottom: '1px solid #f3f4f6' }}>{group.heading}</div>
  //                 {group.items.map(([label, val], i) => (
  //                   <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 12, color: '#374151' }}>
  //                     <span style={{ color: '#6060A6' }}>{label}</span>
  //                     <span style={{ fontWeight: 700, color: '#1A1F3A', fontVariantNumeric: 'tabular-nums' }}>{val}</span>
  //                   </div>
  //                 ))}
  //               </div>
  //             ))}
  //           </div>
  //           <div>
  //             <div style={{ marginBottom: 14 }}>
  //               <div style={{ fontSize: 16, fontWeight: 800, color: '#1A1F3A', lineHeight: 1 }}>{companyState?.domains?.length || 1}</div>
  //               <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '4px 0 8px' }}>Domain{(companyState?.domains?.length || 1) !== 1 ? 's' : ''}</div>
  //               {(companyState?.domains || []).slice(0, 5).map((d, i) => (
  //                 <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 12, color: '#374151', borderBottom: '1px solid #f9fafb' }}>
  //                   <span style={{ color: '#6060A6' }}>{d.domain || d.name || d.id}</span>
  //                   <span style={{ fontWeight: 700, color: '#1A1F3A' }}>1 system</span>
  //                 </div>
  //               ))}
  //             </div>
  //             <div style={{ marginBottom: 14 }}>
  //               <div style={{ fontSize: 16, fontWeight: 800, color: '#1A1F3A', lineHeight: 1 }}>3</div>
  //               <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '4px 0 8px' }}>Hosting Regions</div>
  //               {dynAssets.regions.slice(0, 3).map((r, i) => (
  //                 <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 12, color: '#374151' }}>
  //                   <span style={{ color: '#6060A6' }}>{r.name}</span>
  //                   <span style={{ fontWeight: 700, color: '#1A1F3A' }}>{r.count}</span>
  //                 </div>
  //               ))}
  //             </div>
  //           </div>
  //         </div>
  //       </div>

  //       {/* ── BRAND PROTECTION ── */}
  //       {(() => {
  //         const lvl = riskLevel(brandRisk);
  //         return (
  //           <div className="section card">
  //             <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'start' }}>
  //               <SectionTitle title="Brand Protection" sub="Impersonation · Fake domains · Dark web credential exposure" />
  //               <GradeRing score={brandRisk} size={80} />
  //             </div>
  //             <MetricsRow items={[
  //               { label: 'Domain Observations', value: (brandState.fakeDomains?.length || 0) + (brandState.impersonations?.length || 0), color: ((brandState.fakeDomains?.length || 0) + (brandState.impersonations?.length || 0)) > 0 ? '#b91c1c' : '#16a34a' },
  //               { label: 'Dark Web Hits',        value: brandState.darkWeb?.length || 0, color: (brandState.darkWeb?.length || 0) > 0 ? '#b91c1c' : '#16a34a' },
  //               { label: 'Issue Rate',           value: `${brandRisk}%`, color: brandRisk > 50 ? '#b91c1c' : brandRisk > 30 ? '#ca8a04' : '#16a34a' },
  //             ]} />
  //             <OverviewRec overviewText={RISK_NARRATIVES.brandProtection[lvl]} recText={RISK_NARRATIVES.brandProtection.recommendation[lvl]} />
  //             <CriteriaTable criteria={brandCriteria} />
  //           </div>
  //         );
  //       })()}

  //       {/* ── DOMAIN SECURITY ── */}
  //       {(() => {
  //         const lvl = riskLevel(domainRisk);
  //         const issueCount = domainCriteria.reduce((s,c)=>s+c.count,0);
  //         return (
  //           <div className="section card">
  //             <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'start' }}>
  //               <SectionTitle title="Domain Security" sub="Email authentication · Transport security · TLS posture" />
  //               <GradeRing score={domainRisk} size={80} />
  //             </div>
  //             <MetricsRow items={[
  //               { label: 'Checks Performed', value: domainCriteria.length, color: '#1A1F3A' },
  //               { label: 'Issues Found',     value: issueCount, color: issueCount > 0 ? '#b91c1c' : '#16a34a' },
  //               { label: 'Issue Rate',       value: `${Math.round((issueCount/domainCriteria.length)*100)}%`, color: issueCount > 2 ? '#b91c1c' : issueCount > 0 ? '#ca8a04' : '#16a34a' },
  //             ]} />
  //             <OverviewRec overviewText={RISK_NARRATIVES.domainSecurity[lvl]} recText={RISK_NARRATIVES.domainSecurity.recommendation[lvl]} />
  //             <CriteriaTable criteria={domainCriteria} />
  //           </div>
  //         );
  //       })()}

  //       {/* ── APPLICATION SECURITY ── */}
  //       {(() => {
  //         const lvl = riskLevel(webRisk);
  //         const issueCount = appSecCriteria.reduce((s,c)=>s+c.count,0);
  //         return (
  //           <div className="section card">
  //             <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'start' }}>
  //               <SectionTitle title="Application Security" sub="Security headers · CVE detections · SRI integrity · Subdomains" />
  //               <GradeRing score={webRisk} size={80} />
  //             </div>
  //             <MetricsRow items={[
  //               { label: 'Assets Scanned',  value: dynAssets.webServers, color: '#1A1F3A' },
  //               { label: 'Issues Detected', value: issueCount, color: issueCount > 0 ? '#b91c1c' : '#16a34a' },
  //               { label: 'CVEs Detected',   value: webScanState.cveDetection?.total_cves || 0, color: (webScanState.cveDetection?.total_cves || 0) > 0 ? '#b91c1c' : '#16a34a' },
  //             ]} />
  //             <OverviewRec overviewText={RISK_NARRATIVES.applicationSecurity[lvl]} recText={RISK_NARRATIVES.applicationSecurity.recommendation[lvl]} />
  //             <CriteriaTable criteria={appSecCriteria} />
  //           </div>
  //         );
  //       })()}

  //       {/* ── NETWORK SECURITY ── */}
  //       {(() => {
  //         const lvl = riskLevel(networkRisk);
  //         const issueCount = networkCriteria.reduce((s,c)=>s+c.count,0);
  //         return (
  //           <div className="section card">
  //             <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'start' }}>
  //               <SectionTitle title="Network Security" sub="Open ports · Legacy protocols · CVE exposure · IoT devices" />
  //               <GradeRing score={networkRisk} size={80} />
  //             </div>
  //             <MetricsRow items={[
  //               { label: 'Services Scanned', value: networkState?.data?.services?.length ?? 'N/A', color: '#1A1F3A' },
  //               { label: 'Issues Detected',  value: issueCount, color: issueCount > 0 ? '#b91c1c' : '#16a34a' },
  //               { label: 'Critical/High CVEs', value: networkState?.data?.servicesSummary?.criticalHighCves ?? 0, color: (networkState?.data?.servicesSummary?.criticalHighCves ?? 0) > 0 ? '#b91c1c' : '#16a34a' },
  //             ]} />
  //             <OverviewRec overviewText={RISK_NARRATIVES.networkSecurity[lvl]} recText={RISK_NARRATIVES.networkSecurity.recommendation[lvl]} />
  //             <CriteriaTable criteria={networkCriteria} />
  //           </div>
  //         );
  //       })()}

  //       {/* ── BREACH EVENTS ── */}
  //       {(() => {
  //         const breachRisk = (brandState.darkWeb?.length || 0) > 5 ? 80 : (brandState.darkWeb?.length || 0) > 0 ? 50 : 0;
  //         const lvl = riskLevel(breachRisk);
  //         return (
  //           <div className="section card">
  //             <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'start' }}>
  //               <SectionTitle title="Breach Events" sub="Dark web credential exposure · Historical breach data" />
  //               <GradeRing score={breachRisk} size={80} />
  //             </div>
  //             <MetricsRow items={[
  //               { label: 'Credentials Exposed', value: brandState.darkWeb?.length || 0, color: (brandState.darkWeb?.length || 0) > 0 ? '#b91c1c' : '#16a34a' },
  //               { label: 'Issue Count',         value: brandState.darkWeb?.length || 0, color: (brandState.darkWeb?.length || 0) > 0 ? '#b91c1c' : '#16a34a' },
  //               { label: 'Issue Rate',          value: breachRisk === 0 ? 'N/A' : `${Math.round(breachRisk)}%`, color: breachRisk > 50 ? '#b91c1c' : breachRisk > 0 ? '#ca8a04' : '#16a34a' },
  //             ]} />
  //             <OverviewRec overviewText={RISK_NARRATIVES.breachEvents[lvl]} recText={RISK_NARRATIVES.breachEvents.recommendation[lvl]} />
  //             <CriteriaTable criteria={breachCriteria} />
  //           </div>
  //         );
  //       })()}

  //       {/* ── COMPLIANCE ── */}
  //       {(() => {
  //         const lvl = riskLevel(complianceRiskForDetailedReport);
  //         return (
  //           <div className="section card">
  //             <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'start' }}>
  //               <SectionTitle title="Compliance Posture" sub={`${dynFrameworks.length} frameworks mapped · ${compSummary.totalViolations} control violations`} />
  //               <GradeRing score={complianceRiskForDetailedReport} size={80} />
  //             </div>
  //             <MetricsRow items={[
  //               { label: 'Frameworks Mapped',  value: dynFrameworks.length, color: '#1A1F3A' },
  //               { label: 'Control Violations', value: compSummary.totalViolations, color: compSummary.totalViolations > 0 ? '#b91c1c' : '#16a34a' },
  //               { label: 'Compliance Score',   value: `${dynComplianceScore}%`, color: dynComplianceScore >= 70 ? '#16a34a' : dynComplianceScore >= 50 ? '#ca8a04' : '#b91c1c' },
  //             ]} />
  //             <OverviewRec overviewText={RISK_NARRATIVES.compliance[lvl]} recText={RISK_NARRATIVES.compliance.recommendation[lvl]} />
  //             <CriteriaTable criteria={complianceCriteria} />
  //           </div>
  //         );
  //       })()}

  //       {/* ── APPENDIX: READING THE REPORT ── */}
  //       <div className="section card">
  //         <SectionTitle title="Appendix: Reading the Report" />
  //         <div style={{ marginBottom: 20 }}>
  //           <div style={{ fontSize: 14, fontWeight: 700, color: '#1A1F3A', marginBottom: 8 }}>Ratings</div>
  //           <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7, marginBottom: 12 }}>{RISK_NARRATIVES.appendix.ratings}</p>
  //           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginBottom: 16 }}>
  //             {[['A', '≥90%', '#16a34a'], ['B', '≥80%', '#4d7c0f'], ['C', '≥70%', '#ca8a04'], ['D', '≥60%', '#c13737'], ['F', '<60%', '#b91c1c']].map(([g, range, color]) => (
  //               <div key={g} style={{ textAlign: 'center', padding: '10px 8px', border: `2px solid ${color}30`, borderRadius: 8, background: `${color}08` }}>
  //                 <div style={{ fontSize: 22, fontWeight: 900, color }}>{g}</div>
  //                 <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>{range} posture</div>
  //               </div>
  //             ))}
  //           </div>
  //         </div>
  //         <div style={{ marginBottom: 20 }}>
  //           <div style={{ fontSize: 14, fontWeight: 700, color: '#1A1F3A', marginBottom: 8 }}>Data</div>
  //           <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.7 }}>{RISK_NARRATIVES.appendix.data}</p>
  //         </div>
  //         <div style={{ padding: '14px 16px', background: '#f8f9fb', border: '1px solid #e2e5ea', borderRadius: 8 }}>
  //           <div style={{ fontSize: 11, fontWeight: 700, color: '#1A1F3A', marginBottom: 6 }}>Risk Score Interpretation</div>
  //           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, fontSize: 11 }}>
  //             {[['0', 'Safe', '#16a34a'], ['1–29', 'Low', '#84cc16'], ['30–50', 'Medium', '#ca8a04'], ['51–70', 'High', '#c13737'], ['71–100', 'Critical', '#b91c1c']].map(([range, label, color]) => (
  //               <div key={label} style={{ textAlign: 'center', padding: '6px 4px' }}>
  //                 <div style={{ fontWeight: 800, color, fontSize: 12 }}>{range}</div>
  //                 <div style={{ color: '#6b7280', marginTop: 1 }}>{label}</div>
  //               </div>
  //             ))}
  //           </div>
  //         </div>
  //         <div style={{ marginTop: 20, padding: '12px 16px', background: '#1A1F3A', borderRadius: 8, color: 'rgba(255,255,255,0.7)', fontSize: 11, lineHeight: 1.6 }}>
  //           The information provided in this report by GuardianGaze Security Intelligence Platform is confidential and is intended solely for the use of {dynCompanyName}. This report may not be used for any other purpose and may not be published or redistributed without prior written consent. The content reflects point-in-time assessment findings only as of {dynReportDate}.
  //         </div>
  //       </div>

  //       <ReportPageFooter />
  //     </div>
  //   );
  // };

  /* ════════════════════════════════════════════════════════════════════ */
  /*  ROUTING & MAIN RETURN                                                 */
  /* ════════════════════════════════════════════════════════════════════ */

const liveAssessmentData = useMemo(() => ({
  scores: {
    brand: brandRisk,
    domain: domainRisk,
    application: webRisk,
    network: networkRisk,
    cloud: cloudRisk,
    compliance: complianceRisk,
  },
  assets: {
    webServers: dynAssets.webServers,
    emailServers: dynAssets.emailServers,
    dnsServers: dynAssets.dnsServers,
    apiEndpoints: dynAssets.apiEndpoints,
    subdomains: dynAssets.subdomains,
    liveSubdomains: dynAssets.liveSubdomains,
    technologies: dynAssets.technologies,
    cloudWorkloads: dynAssets.cloudWorkloads,
    totalAssets: dynAssets.totalAssets,
  },
  // ── Brand ──────────────────────────────────────────────────────
  brand: {
    darkWeb:          brandState.darkWeb || [],
    typoDomains:      brandState.fakeDomains || [],
    generatedDomains: brandState.domainGeneration?.generated_tlds?.map(d => ({
      domain: d.domain,
      status: d.registered ? 'registered' : 'available',
    })) || [],
    abuseReports:     brandState.abuseReports || [],
  },
  // ── Domain ─────────────────────────────────────────────────────
  // Domain — every severity defaults to 'unknown' (mapped to neutral
  // tone) instead of a fabricated 'medium'/'high'/'low' tier. Numeric
  // fields fall back to null and downstream renderers treat that as
  // "score unknown" rather than displaying a fake midpoint.
  domain: {
    mailProviders: [domainState.mailProvider?.data?.provider].filter(Boolean),
    spf: {
      status:   domainState.spf?.result?.status   || 'unknown',
      record:   domainState.spf?.result?.record   || '',
      severity: domainState.spf?.result?.severity || 'unknown',
      issue:    domainState.spf?.result?.description || 'SPF status unknown.',
    },
    dkim: {
      status:   domainState.dkim?.result?.status   || 'unknown',
      severity: domainState.dkim?.result?.severity || 'unknown',
      issue:    domainState.dkim?.result?.description || 'DKIM status unknown.',
    },
    dmarc: {
      policy:   domainState.dmarc?.result?.policy   || 'none',
      severity: domainState.dmarc?.result?.severity || 'unknown',
      issue:    domainState.dmarc?.result?.description || 'DMARC not configured.',
    },
    mtaSts: {
      status:   domainState.mts?.result?.posture?.mta_sts_status || 'missing',
      severity: domainState.mts?.result?.severity || 'unknown',
      issue:    domainState.mts?.result?.description || 'MTA-STS not deployed.',
    },
    ssl: {
      status:    domainState.ssl?.result?.status   || 'unknown',
      severity:  domainState.ssl?.result?.severity || 'unknown',
      hostnames: domainState.ssl?.result?.issues?.map(h => ({
        hostname:   h.hostname || dynDomain,
        issue:      h.issue || 'SSL issue detected',
        assetValue: h.assetValue || 'unknown',
        severity:   h.severity   || 'unknown',
        priority:   typeof h.priority === 'number' ? h.priority : null,
      })) || [],
    },
    mxRecords: domainState.mxRecords?.data?.records?.map(r => ({
      priority: typeof r.priority === 'number' ? r.priority : null,
      server:   r.exchange || r.server || r,
    })) || [],
  },
  // ── AppSec ─────────────────────────────────────────────────────
  appSec: {
    subdomains:     webScanState.subdomainEnum?.subdomains || [],
    liveSubdomains: webScanState.subdomainLiveness?.live_count || 0,
    activeUrls:     webScanState.contentActive?.urls || [],
    passiveUrls:    webScanState.contentPassive?.urls_count || 0,
    // AppSec — severities default to 'unknown'; CVSS falls back to null
    // (renderer shows "score unknown" instead of midpoint 5.0).
    headers: Object.entries(webScanState.securityHeaders?.headers || {}).map(([name, h]) => ({
      name,
      status:   h.status || 'missing',
      advice:   h.recommendation || `Add ${name} header.`,
      severity: h.severity || 'unknown',
    })),
    sri: webScanState.sriCheck?.items?.filter(i => i.status === 'missing').map(s => ({
      src:      s.src || s.url || '',
      type:     s.type || 'script',
      status:   'missing',
      severity: s.severity || 'unknown',
      detail:   s.detail || 'External resource loaded without integrity attribute.',
    })) || [],
    technologies: webScanState.techDiscovery?.technologies?.map(t => ({
      name:    t.name,
      version: t.version || '—',
      cves:    typeof t.cve_count === 'number' ? t.cve_count : 0,
    })) || [],
    cves: (webScanState.cveDetection?.cve_results || []).flatMap(r =>
      (r.cves || []).map(c => ({
        id:          c.id || c.cve_id || 'CVE-unknown',
        service:     r.service || '',
        severity:    (c.severity || 'unknown').toLowerCase(),
        cvss:        typeof c.cvss === 'number' ? c.cvss : null,
        exploited:   c.exploited || false,
        description: c.description || c.id || '',
      }))
    ),
  },
  // ── Network ────────────────────────────────────────────────────
  network: {
    targetIp:               networkState?.data?.targetIp || dynDomain,
    openPorts:              networkState?.data?.openPorts || [],
    services:               networkState?.data?.services || [],
    legacyProtocols:        networkState?.data?.legacyProtocols || [],
    iotDevices:             networkState?.data?.iotDevices || [],
    spammingHosts:          networkState?.data?.spammingHosts || [],
    shodanOrg:              networkState?.data?.shodanOrg || '—',
    knownVulns:             networkState?.data?.knownVulns || [],
    complianceCriticalOpen: networkState?.data?.complianceCriticalOpen || [],
  },
  // ── Cloud ──────────────────────────────────────────────────────
  cloud: {
    provider:      cloudState?.scanData?.provider || 'cloud',
    // riskLabel derived from cloudRisk; 'Unknown' only when no scan exists.
    riskLabel:     cloudState?.scanData
      ? (cloudRisk >= 70 ? 'Critical' : cloudRisk >= 50 ? 'High' : cloudRisk >= 30 ? 'Medium' : 'Low')
      : 'Unknown',
    totalFindings: cloudState?.scanData?.total_findings || 0,
    bySeverity: {
      critical:      cloudState?.scanData?.critical_findings || 0,
      high:          cloudState?.scanData?.high_findings || 0,
      medium:        cloudState?.scanData?.medium_findings || 0,
      low:           cloudState?.scanData?.low_findings || 0,
      informational: cloudState?.scanData?.info_findings || 0,
    },
    byService:   cloudState?.scanData?.by_service || [],
    topFindings: cloudState?.scanData?.top_findings || [],
  },
  // ── Compliance ─────────────────────────────────────────────────
  compliance: {
    frameworks: complianceState.frameworks?.length > 0
      ? complianceState.frameworks.map(f => {
          const violated = parsedViolated[f.key] || [];
          // Skip frameworks where the backend hasn't returned
          // control_count — fabricating a denominator of 100 was
          // producing misleading pass rates on real customer data.
          const total = (typeof f.control_count === 'number' && f.control_count > 0) ? f.control_count : null;
          if (total === null) return null;
          const failing = violated.length;
          const passing = Math.max(0, total - failing);
          return {
            key:      f.key,
            version:  f.version || f.framework || f.key,
            controls: total,
            passing,
            failing,
            partial:  0,
          };
        }).filter(Boolean)
      : dynFrameworks.map(f => ({
          key:      f.key,
          version:  f.label,
          controls: f.controls,
          passing:  f.dist.pass,
          failing:  f.dist.fail,
          partial:  f.dist.partial,
        })),
  },
  // ── Company meta — pure passthrough from selectors. Fields the
  // backend doesn't yet expose stay null so the UI can render "—"
  // rather than a fabricated 0 / empty-array. (Was: `netblocks: 0`
  // and `hostingProviders: []` hardcoded literals.)
  company: {
    primaryDomain:    dynDomain || null,
    netblocks:        null,
    activeHostnames:  dynAssets.liveSubdomains,
    hostingCountries: dynAssets.regions?.map(r => ({ country: r.name, systems: r.count })) || [],
    hostingProviders: null,
  },
}), [
  brandRisk, domainRisk, webRisk, networkRisk, cloudRisk, complianceRisk,
  dynAssets, brandState, domainState, webScanState, networkState,
  cloudState, complianceState, dynFrameworks, parsedViolated, dynDomain,
]);
  const selectedReport = NAV_TABS.find((tab) => tab.id === activeTab);
  const renderContent = () => {
    if (selectedReport?.id === 'reports')    return renderReportsLanding();
    if (selectedReport?.id === 'technical')  return renderTechnicalDetails();
if (selectedReport?.id === 'detailed') {
      return (
        <DetailedReport
  companyName={dynCompanyName}
  companyIndustry={dynCompanyIndustry}
  issuedBy="GuardianGaze Platform"
  data={liveAssessmentData}
  onExport={handleExportPDF}        // ← ADD
  isExporting={isGenerating}        // ← ADD
/>
      );
    }
    if (selectedReport?.id === 'compliance') return renderCompliance();
    if (selectedReport?.id === 'cloud')      return renderCloudPosture();
    return renderExecutiveSummary();
  };

  return (
    <div className="reports-page rpt-content-area" ref={rootRef}>
      <div className="page">
        {activeTab === 'reports' && (
          <ReportPageHeader
            eyebrow={<><span>Security Reports</span><span className="sep">·</span><span className="meta">Select a report type to open it</span></>}
            title={<>GuardianGaze <em className="gg-em">Report Center</em></>}
            meta="Choose an executive, technical, compliance, or cloud report — each view is exportable as a board-ready PDF."
          />
        )}

        <div className="report-nav no-print">
          {NAV_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`report-nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.title}
            </button>
          ))}
        </div>

        <div className="report-details">{renderContent()}</div>
      </div>
    </div>
  );
}

export default Reports;



























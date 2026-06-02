import { Cpu } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';
import DashboardCardSectionCounterBox from '../common/DashboardCardSectionCounterBox';
import DashboardCardSection from '../common/DashboardCardSection';
import CollapsibleTechDetail from '../common/CollapsibleTechDetail';
import StatusExplainer from '../common/StatusExplainer';
import Table from '../common/Table';
import Badge from '../common/Badge';

// Technologies considered high-value to surface at the top of the stack view
const IMPORTANT_TECH_KEYWORDS = [
    'nginx', 'apache', 'iis', 'tomcat', 'litespeed',
    'react', 'angular', 'vue', 'next.js', 'nuxt', 'jquery',
    'wordpress', 'drupal', 'joomla',
    'cloudflare', 'akamai',
    'php', 'django', 'laravel', 'rails', 'express', 'node.js', 'asp.net', 'spring',
];

const getTop5Important = (technologies) => {
    const scored = technologies.map((t) => {
        const name = (t.name || '').toLowerCase();
        const isImportant = IMPORTANT_TECH_KEYWORDS.some((kw) => name.includes(kw));
        // CVE-bearing techs are always surfaced first, then important ones
        const priority = t.cveCount > 0 ? 0 : isImportant ? 1 : 2;
        return { ...t, priority };
    });
    return scored
        .sort((a, b) => a.priority - b.priority || b.cveCount - a.cveCount)
        .slice(0, 5);
};

/**
 * TechAndCveCard
 *
 * Column 2 — Technologies & CVEs
 * Three-tab layout: Overview / CVEs / Stack.
 */
const TechAndCveCard = ({
    technologies,
    cves,
    cveDetection,
    totalCves,
    isLoading,
    activeTab,
    onTabChange,
    onSelectVuln,
}) => (
    <DashboardCard
        cardIcon={<Cpu />}
        cardIconClass="icon-globe"
        title="Technologies & CVEs"
        subtitle={`${technologies.length} detected · ${totalCves} CVE(s) · cross-referenced against NVD`}
        label={
            totalCves > 5 ? 'Critical'
            : totalCves > 0 ? 'High'
            : technologies.length > 0 ? 'Low Risk'
            : 'Pending'
        }
        infoText="Lists every technology fingerprinted from your application and maps it against the National Vulnerability Database to surface active CVEs."
        className="target-tech-card"
        isLoading={isLoading}
    >
        <div className="overflow-y-auto" style={{ maxHeight: '520px' }}>
            <StatusExplainer
                status={
                    totalCves === 0
                        ? `${technologies.length} technologies detected — no known CVEs found`
                        : `${totalCves} CVE(s) detected across ${technologies.length} technologies`
                }
                impact={
                    totalCves > 0
                        ? 'Unpatched components are the #1 cause of breaches. Review the CVE list and apply patches immediately.'
                        : 'Technology stack appears current. Continue monitoring for new disclosures.'
                }
                nextStep={
                    totalCves > 0
                        ? 'Prioritise patching components with critical and high severity CVEs.'
                        : 'Subscribe to CVE feeds for your detected technologies.'
                }
                urgent={totalCves > 0}
            />

            {/* Tab Nav */}
            <div className="flex gap-1.5 mt-2 mb-4 border-b border-gray-200 pb-2">
                {[
                    ['overview', 'Overview'],
                    ['cves', `CVEs (${totalCves})`],
                    ['stack', `Stack (${technologies.length})`],
                ].map(([key, label]) => (
                    <button
                        key={key}
                        onClick={() => onTabChange(key)}
                        className={`px-4 py-1.5 rounded-md text-xs font-semibold border-none cursor-pointer transition-all ${
                            activeTab === key
                                ? 'bg-primary text-white'
                                : 'bg-transparent text-gray-500 hover:bg-gray-100'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {/* ── Overview Tab ── */}
            {activeTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                        <DashboardCardSection title="Technology Risk Distribution">
                            <div className="p-3 bg-info-secondary/70 rounded-lg space-y-2">
                                {[
                                    { label: 'No CVEs',      count: technologies.filter((t) => t.risk === 'Safe').length,     cls: 'bg-success'  },
                                    { label: 'Has CVEs',     count: technologies.filter((t) => t.risk === 'High').length,     cls: 'bg-high'     },
                                    { label: 'Critical CVEs',count: technologies.filter((t) => t.risk === 'Critical').length, cls: 'bg-critical' },
                                ].map(({ label, count, cls }) => (
                                    <div key={label} className="flex items-center gap-2 text-[11px]">
                                        <span className="text-gray-600 w-24 shrink-0">{label}</span>
                                        <div className="flex-1 h-[6px] bg-gray-100 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-700 ${cls}`}
                                                style={{
                                                    width: `${technologies.length > 0 ? (count / technologies.length) * 100 : 0}%`,
                                                }}
                                            />
                                        </div>
                                        <span className="font-bold text-gray-800 w-5 text-right">{count}</span>
                                    </div>
                                ))}
                            </div>
                        </DashboardCardSection>

                        <DashboardCardSection title="CVE Severity Breakdown" className="mt-3">
                            <DashboardCardSectionCounterBox boxes={{
                                Critical: cveDetection?.critical_count ?? 0,
                                High:     cveDetection?.high_count     ?? 0,
                                Medium:   cveDetection?.medium_count   ?? 0,
                                Low:      cveDetection?.low_count      ?? 0,
                            }} />
                        </DashboardCardSection>
                    </div>

                    <div>
                        <DashboardCardSection title={cves.length > 0 ? 'Top CVEs' : 'Detected Technologies'}>
                            <div className="space-y-1">
                                {cves.length > 0
                                    ? cves.slice(0, 4).map((c, i) => (
                                        <div
                                            key={i}
                                            onClick={() => onSelectVuln(c)}
                                            className="flex justify-between items-center px-2.5 py-1.5 bg-gray-50 rounded-lg cursor-pointer border border-transparent hover:border-primary/30 transition-colors"
                                        >
                                            <span className="text-xs font-mono font-semibold text-primary">{c.id || c.cve_id}</span>
                                            <Badge label={c.severity} />
                                        </div>
                                    ))
                                    : technologies.slice(0, 6).map((t, i) => (
                                        <div key={i} className="flex justify-between items-center px-2.5 py-1.5 bg-gray-50 rounded-lg">
                                            <span className="text-xs font-semibold text-gray-700">{t.name}</span>
                                            {t.risk !== 'Safe' && <Badge label={t.risk} className={t.risk === 'High' ? 'high' : 'critical'} />}
                                        </div>
                                    ))
                                }
                            </div>
                        </DashboardCardSection>
                    </div>
                </div>
            )}

            {/* ── CVEs Tab ── */}
            {activeTab === 'cves' && (
                cves.length === 0 ? (
                    <p className="text-xs text-success py-3">No CVEs detected for the identified technologies.</p>
                ) : (
                    <Table header={['CVE ID', 'Component', 'CVSS', 'Severity']} maxHeight="300px">
                        {cves.map((c, i) => (
                            <tr key={i} className="tr-hover" onClick={() => onSelectVuln(c)}>
                                <td className="font-mono text-[11px] text-primary font-bold">{c.id || c.cve_id}</td>
                                <td className="text-[11px]">{c.component}</td>
                                <td className={`text-xs font-bold ${c.cvss >= 9 ? 'text-critical' : c.cvss >= 7 ? 'text-high' : 'text-medium'}`}>
                                    {c.cvss ?? '—'}
                                </td>
                                <td><Badge label={c.severity} /></td>
                            </tr>
                        ))}
                    </Table>
                )
            )}

            {/* ── Stack Tab ── */}
            {activeTab === 'stack' && (
                <div>
                    {/* Top 5 important/CVE-bearing technologies only */}
                    <p className="text-[10px] text-gray-400 mb-1.5 font-medium uppercase tracking-wide">Top 5 Notable Components</p>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                        {getTop5Important(technologies).map((t) => (
                            <Badge
                                key={t.name}
                                className={
                                    t.cveCount > 0 && t.risk === 'Critical' ? 'critical'
                                    : t.cveCount > 0 ? 'high'
                                    : 'primary'
                                }
                                label={`${t.name}${t.version && t.version !== 'Unknown' ? ' ' + t.version : ''}`}
                            />
                        ))}
                    </div>

                    {/* Full component table */}
                    <Table header={['Component', 'Version', 'CVEs', 'Risk']} maxHeight="240px">
                        {technologies.map((t, i) => (
                            <tr key={i}>
                                <td className="text-xs font-semibold">{t.name}</td>
                                <td className="font-mono text-[11px]">{t.version}</td>
                                <td className={`text-xs font-bold ${t.cveCount > 0 ? 'text-critical' : 'text-success'}`}>
                                    {t.cveCount}
                                </td>
                                <td>
                                    {t.risk !== 'Safe' && (
                                        <Badge
                                            label={t.risk}
                                            className={t.risk === 'High' ? 'high' : 'critical'}
                                        />
                                    )}
                                </td>
                            </tr>
                        ))}
                    </Table>

                    {/* {technologies.some((t) => t.cpe) && (
                        <CollapsibleTechDetail label="CPE Identifiers">
                            <DashboardCardSection title="Common Platform Enumeration">
                                {technologies.filter((t) => t.cpe).map((t, i) => (
                                    <div key={i} className="py-1.5 border-b border-gray-100 last:border-0">
                                        <p className="text-xs font-semibold text-gray-700 m-0">{t.name}</p>
                                        <p className="text-[10px] font-mono text-gray-400 m-0 break-all">{t.cpe}</p>
                                    </div>
                                ))}
                            </DashboardCardSection>
                        </CollapsibleTechDetail>
                    )} */}
                </div>
            )}
        </div>
    </DashboardCard>
);

export default TechAndCveCard;

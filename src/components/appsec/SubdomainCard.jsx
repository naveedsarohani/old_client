import { useState } from 'react';
import { Globe, ArrowUpDown } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';
import Badge from '../common/Badge';
import Table from '../common/Table';

const RISK_ORDER = { Critical: 0, High: 1, Medium: 2, Low: 3, Unknown: 4 };
const RISK_FILTERS = ['All', 'Critical', 'High', 'Medium', 'Low'];

/**
 * SubdomainCard
 *
 * Shows only live subdomains (those with an httpStatus response).
 * Includes risk filter chips and sort direction toggle.
 * Clicking a row navigates to the subdomain detail page.
 *
 * Props
 * ─────
 * subdomains         {Array}        — merged array from mergeSubdomains()
 * liveSubdomainCount {number}
 * isLoading          {boolean}
 * errorMsg           {string|null}
 * onSelectSubdomain  {func}         — called with subdomain domain string, navigates to detail page
 */
const SubdomainCard = ({
    subdomains,
    liveSubdomainCount,
    isLoading,
    errorMsg,
    onSelectSubdomain,
}) => {
    const [riskFilter, setRiskFilter] = useState('All');
    const [sortDir, setSortDir] = useState('desc'); // desc = high risk first

    // Only live subdomains (responded with an HTTP status)
    const liveSubdomains = subdomains.filter((s) => s.httpStatus !== null);

    // Apply risk filter
    const filtered = riskFilter === 'All'
        ? liveSubdomains
        : liveSubdomains.filter((s) => s.risk === riskFilter);

    // Apply sort: desc = high risk first (Critical → Low), asc = low risk first
    const sorted = [...filtered].sort((a, b) => {
        const diff = (RISK_ORDER[a.risk] ?? 5) - (RISK_ORDER[b.risk] ?? 5);
        return sortDir === 'desc' ? diff : -diff;
    });

    return (
        <DashboardCard
            cardIcon={<Globe />}
            cardIconClass="icon-globe"
            title="Subdomains Discovered"
            subtitle={`${liveSubdomainCount} live subdomains`}
            infoText="All publicly live subdomains verified via HTTP probing. Forgotten or misconfigured subdomains are a frequent attack vector for takeovers and data leaks."
            className="target-subdomains-card"
            isLoading={isLoading}
        >
            {errorMsg ? (
                <p className="text-xs text-critical py-2">{errorMsg}</p>
            ) : (
                <>
                    {/* Filter + Sort controls */}
                    <div className="flex items-center justify-between gap-2 mt-1 mb-2 flex-wrap">
                        <div className="flex gap-1 flex-wrap">
                            {RISK_FILTERS.map((f) => (
                                <button
                                    key={f}
                                    onClick={() => setRiskFilter(f)}
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border-none cursor-pointer transition-all ${
                                        riskFilter === f
                                            ? 'bg-primary text-white'
                                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                    }`}
                                >
                                    {f}
                                </button>
                            ))}
                        </div>
                        <button
                            onClick={() => setSortDir((d) => d === 'desc' ? 'asc' : 'desc')}
                            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-500 hover:bg-gray-200 border-none cursor-pointer transition-all shrink-0"
                            title={sortDir === 'desc' ? 'High risk first — click for Low first' : 'Low risk first — click for High first'}
                        >
                            <ArrowUpDown size={10} />
                            {sortDir === 'desc' ? 'High→Low' : 'Low→High'}
                        </button>
                    </div>

                    {sorted.length === 0 ? (
                        <p className="text-xs text-gray-400 py-2">
                            {liveSubdomains.length === 0
                                ? 'No live subdomains found.'
                                : `No ${riskFilter.toLowerCase()} risk subdomains.`}
                        </p>
                    ) : (
                        <div className="overflow-y-auto" style={{ maxHeight: '300px' }}>
                            <Table header={['Domain', 'IP Address', 'Risk']}>
                                {sorted.map((row, i) => (
                                    <tr
                                        key={i}
                                        className="tr-hover cursor-pointer"
                                        onClick={() => onSelectSubdomain(row.domain)}
                                    >
                                        <td><span className="bp-domain-pill">{row.domain}</span></td>
                                        <td className="text-[11px] text-gray-500 font-mono">{row.ip !== '—' ? row.ip : '—'}</td>
                                        <td><Badge label={row.risk} /></td>
                                    </tr>
                                ))}
                            </Table>
                        </div>
                    )}
                </>
            )}
        </DashboardCard>
    );
};

export default SubdomainCard;

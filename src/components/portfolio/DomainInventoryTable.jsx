import React from 'react';
import { Search, Download, FileText, RefreshCw } from 'lucide-react';
import DashboardCard from '../common/DashboardCard';
import DomainRow from './DomainRow';
import DomainScanResult from './DomainScanResult';

export default function DomainInventoryTable({
    domains,
    domainScans,
    loading,
    orchestration,
    expandedRows,
    onToggleRow,
    query,
    onQueryChange,
    activeFilter,
    onFilterChange,
    onRunScan,
    isScanning,
}) {
    const visibleRows = (() => {
        let rows = domains.map((d) => ({ domain: d, scan: domainScans[d.domain_id] || {} }));
        if (query) {
            const q = query.toLowerCase();
            rows = rows.filter((r) => r.domain.domain.toLowerCase().includes(q));
        }
        if (activeFilter === 'Score ↓') {
            rows = [...rows].sort((a, b) => {
                const aRisk = a.scan?.data?.risk_score ?? a.domain?.latest_score?.risk_score ?? 0;
                const bRisk = b.scan?.data?.risk_score ?? b.domain?.latest_score?.risk_score ?? 0;
                return bRisk - aRisk;
            });
        } else if (activeFilter === 'Critical only') {
            rows = rows.filter((r) => {
                const tier = r.scan?.data?.tier ?? r.domain?.latest_score?.tier;
                return tier === 'CRITICAL';
            });
        }
        return rows;
    })();

    return (
        <DashboardCard
            title="Domain Inventory"
            subtitle={isScanning ? 'Scanning domains sequentially...' : 'Click any row for full per-domain detail'}
            infoText="All managed domains with their current security scores, tiers, and module health."
            isLoading={loading && domains.length === 0}
        >
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
                <div className="flex min-w-[260px] flex-1 items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2">
                    <Search className="h-4 w-4 text-gray-400" />
                    <input
                        value={query}
                        onChange={(e) => onQueryChange(e.target.value)}
                        placeholder="Search domains..."
                        className="flex-1 bg-transparent text-sm text-guardian-navy placeholder:text-gray-400 focus:outline-none"
                    />
                </div>
                <div className="flex flex-wrap items-center gap-1">
                    {['All', 'Score ↓', 'Critical only'].map((f) => (
                        <button
                            key={f}
                            onClick={() => onFilterChange(f)}
                            className={`rounded-md border px-2.5 py-1.5 text-[12px] transition ${
                                activeFilter === f
                                    ? 'border-primary bg-primary-secondary text-primary font-medium'
                                    : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
                            }`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
                {!isScanning && (
                    <button
                        onClick={onRunScan}
                        className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-[12px] font-medium text-white transition hover:bg-guardian-navy"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Run Scan
                    </button>
                )}
                <button className="flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-2.5 py-1 text-[11px] text-gray-500 hover:border-gray-300 transition">
                    <Download className="h-3 w-3" />
                    CSV
                </button>
                <button className="flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-2.5 py-1 text-[11px] text-gray-500 hover:border-gray-300 transition">
                    <FileText className="h-3 w-3" />
                    PDF
                </button>
            </div>

            {/* Table */}
            <div className="overflow-auto themed-scroll" style={{ maxHeight: '480px' }}>
                <table className="table w-full">
                    <thead className="sticky top-0 z-10">
                        <tr>
                            {['Domain', 'Score', 'Trend', 'Tier', 'Modules', 'Findings', 'Scan', ''].map((h) => (
                                <th key={h}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 bg-white">
                        {visibleRows.length > 0 ? (
                            visibleRows.map(({ domain, scan }) => (
                                <React.Fragment key={domain.domain_id}>
                                    <DomainRow
                                        domain={domain}
                                        scan={scan}
                                        isActive={orchestration.currentDomainId === domain.domain_id}
                                        onOpen={() => onToggleRow(domain.domain_id)}
                                    />
                                    {expandedRows[domain.domain_id] && scan?.data && (
                                        <tr>
                                            <td colSpan={8} className="px-4 py-4 bg-gray-50 border-t border-gray-100">
                                                <DomainScanResult scanData={scan.data} />
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={8} className="text-center py-8 text-gray-400 text-[12px] italic">
                                    {query ? 'No domains match the current filters.' : 'No domains available.'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-gray-100 px-3 py-2 mt-2 text-xs text-gray-400">
                <span>{visibleRows.length} of {domains.length} domains shown</span>
            </div>
        </DashboardCard>
    );
}

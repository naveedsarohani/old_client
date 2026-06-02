/**
 * SubdomainDetail.jsx
 *
 * Detail page for a single subdomain.
 * Route: /company/:domainId/subdomain/:subdomain
 *
 * Fetches enum + liveness data, then renders the matching subdomain's
 * full details using the same layout and component patterns as other pages.
 */

import { useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft } from 'lucide-react';

import {
    fetchSubdomainEnum,
    fetchSubdomainLiveness,
    clearWebScanState,
} from '../../../features/webScanSlice';

import { mergeSubdomains } from '../../../utils/webScanUtils';
import MainContent from '../../../components/app/MainContent';
import Badge from '../../../components/common/Badge';
import DashboardCard from '../../../components/common/DashboardCard';
import DashboardCardSection from '../../../components/common/DashboardCardSection';
import DashboardCardSectionCounterBox from '../../../components/common/DashboardCardSectionCounterBox';
import Table from '../../../components/common/Table';

function SubdomainDetail() {
    const { subdomain } = useParams();
    const domainId = useSelector((s) => s.company.selectedDomainId);
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { subdomainEnum, subdomainLiveness, loading, errors } = useSelector((s) => s.webScan);

    // Data is populated by the orchestrator; no auto-dispatch on mount.

    const decodedSubdomain = decodeURIComponent(subdomain || '');

    const subdomains = useMemo(
        () => mergeSubdomains(subdomainEnum, subdomainLiveness),
        [subdomainEnum, subdomainLiveness]
    );

    const detail = useMemo(
        () => subdomains.find((s) => s.domain === decodedSubdomain),
        [subdomains, decodedSubdomain]
    );

    const livenessResult = useMemo(
        () => (subdomainLiveness?.results || []).find((r) => r.url.includes(decodedSubdomain)),
        [subdomainLiveness, decodedSubdomain]
    );

    const isLoading = loading.subdomainEnum || loading.subdomainLiveness;
    const isLive = detail?.httpStatus !== null && detail?.httpStatus !== undefined;
    const riskKey = detail?.risk?.toLowerCase();

    const headerEntries = livenessResult?.headers
        ? Object.entries(livenessResult.headers)
        : [];

    return (
        <MainContent
            title={decodedSubdomain || 'Subdomain Detail'}
            description={
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-1.5 text-sm text-primary hover:opacity-70 transition-opacity bg-transparent border-none cursor-pointer p-0 font-medium"
                >
                    <ArrowLeft size={14} />
                    Back to Application Security
                </button>
            }
        >
            <div className="bp-page">
                <div className="bp-content">
                    <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-4 items-start w-full">

                        {/* ── Column 1: Details ── */}
                        <div className="flex flex-col gap-4 min-w-0">

                            {/* Status & description */}
                            <DashboardCard
                                title="Subdomain Overview"
                                subtitle={decodedSubdomain}
                                label={detail?.risk || 'Pending'}
                                isLoading={isLoading}
                                infoText="Live HTTP probe results for this subdomain, merged with DNS enumeration data."
                            >
                                {!detail && !isLoading && (
                                    <p className="text-xs text-critical py-2">
                                        Subdomain not found in this scan. It may not have been discovered or has since gone offline.
                                    </p>
                                )}
                                {detail && (
                                    <>
                                        <DashboardCardSectionCounterBox boxes={{
                                            'HTTP Status': detail.httpStatus ?? '—',
                                            'IP Address':  detail.ip !== '—' ? detail.ip : '—',
                                            'Risk':        detail.risk,
                                        }} />
                                        <div className="mt-3 p-3 bg-info-secondary rounded-xl">
                                            <p className="text-xs text-gray-700 leading-relaxed m-0">{detail.description}</p>
                                        </div>
                                    </>
                                )}
                            </DashboardCard>

                            {/* Technical details table */}
                            {detail && (
                                <DashboardCard title="Technical Details">
                                    <div className="mt-2">
                                        <Table header={['Field', 'Value']}>
                                            {[
                                                ['Domain',       detail.domain],
                                                ['Resolved IP',  detail.ip],
                                                ['HTTP Status',  detail.status],
                                                ['Service Type', detail.type],
                                                ['Risk Level',   detail.risk],
                                                ...(livenessResult?.title   ? [['Page Title',  livenessResult.title]]   : []),
                                                ...(livenessResult?.server  ? [['Server',      livenessResult.server]]  : []),
                                                ...(livenessResult?.content_type ? [['Content-Type', livenessResult.content_type]] : []),
                                            ].map(([field, value], i) => (
                                                <tr key={i}>
                                                    <td className="text-xs font-semibold text-gray-500 w-32">{field}</td>
                                                    <td className="text-xs font-mono text-gray-800 break-all">{value || '—'}</td>
                                                </tr>
                                            ))}
                                        </Table>
                                    </div>
                                </DashboardCard>
                            )}

                            {/* Response headers */}
                            {headerEntries.length > 0 && (
                                <DashboardCard title="Response Headers">
                                    <div className="mt-2 overflow-y-auto max-h-72">
                                        <Table header={['Header', 'Value']}>
                                            {headerEntries.map(([key, val], i) => (
                                                <tr key={i}>
                                                    <td className="text-[11px] font-semibold text-gray-600 w-48 break-all">{key}</td>
                                                    <td className="text-[10px] font-mono text-gray-500 break-all">{val}</td>
                                                </tr>
                                            ))}
                                        </Table>
                                    </div>
                                </DashboardCard>
                            )}
                        </div>

                        {/* ── Column 2: Risk & actions ── */}
                        <div className="flex flex-col gap-4 min-w-0">

                            {/* Risk assessment */}
                            <DashboardCard title="Risk Assessment" isLoading={isLoading}>
                                {detail && (
                                    <div className="mt-2 space-y-1">
                                        {[
                                            { label: 'Risk Level',    value: detail.risk,  badgeClass: riskKey === 'critical' ? 'critical' : riskKey === 'high' ? 'high' : riskKey === 'medium' ? 'medium' : 'safe' },
                                            { label: 'Liveness',      value: isLive ? 'Live' : 'Offline',  badgeClass: isLive ? 'safe' : 'info' },
                                            { label: 'HTTP Response', value: detail.httpStatus ? `HTTP ${detail.httpStatus}` : 'No Response',
                                              badgeClass: detail.httpStatus === 200 ? 'safe' : detail.httpStatus >= 500 ? 'critical' : detail.httpStatus === 403 ? 'medium' : 'info' },
                                        ].map(({ label, value, badgeClass }) => (
                                            <div key={label} className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0">
                                                <span className="text-xs text-gray-500">{label}</span>
                                                <Badge label={value} className={badgeClass} />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </DashboardCard>

                            {/* Recommendation */}
                            {detail && (
                                <DashboardCard title="Recommendation">
                                    <div className="mt-3">
                                        <div className={`p-3 rounded-xl border text-xs leading-relaxed ${
                                            ['critical','high'].includes(riskKey)
                                                ? 'bg-critical-secondary border-critical/20 text-critical'
                                                : 'bg-success-secondary border-success/20 text-success'
                                        }`}>
                                            {detail.recommendation}
                                        </div>
                                    </div>
                                </DashboardCard>
                            )}

                            {/* Discovery method */}
                            <DashboardCard title="Scan Source">
                                <DashboardCardSection title="Discovery Method" className="mt-2">
                                    <div className="space-y-1.5">
                                        {[
                                            'DNS enumeration (certificate transparency, passive DNS)',
                                            ...(isLive ? ['HTTP liveness probe confirmed live'] : []),
                                        ].map((item, i) => (
                                            <div key={i} className="flex items-start gap-2">
                                                <span className="text-[10px] font-bold text-success mt-0.5">✓</span>
                                                <span className="text-[11px] text-gray-500">{item}</span>
                                            </div>
                                        ))}
                                    </div>
                                </DashboardCardSection>
                            </DashboardCard>
                        </div>
                    </div>
                </div>
            </div>
        </MainContent>
    );
}

export default SubdomainDetail;

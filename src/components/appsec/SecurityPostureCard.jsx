import { useState, useRef } from 'react';
import DashboardCard from '../common/DashboardCard';
import DashboardCardSection from '../common/DashboardCardSection';
import Badge from '../common/Badge';
import { scrollToTarget } from '../../utils/helpers';

/**
 * SecurityPostureCard
 *
 * Column 3 — Security Posture & Actions
 * Consolidated view of web application control status plus top 5 priority
 * action items. SRI check details are shown on hover since the separate card
 * has been removed.
 *
 * Props
 * ─────
 * postureChecks  {Array}       — from buildPostureChecks() in webScanUtils.js
 * priorityItems  {object}      — { fixNow: [], fixNext: [], monitor: [] }
 * sriCheck       {object|null} — raw API 06 response (for SRI tooltip)
 */
const SriPopover = ({ sriCheck }) => {
    if (!sriCheck) return <p className="text-[11px] text-gray-400">No SRI data available.</p>;
    const items = sriCheck.items || [];
    return (
        <div className="space-y-1.5">
            <div className="flex justify-between items-center border-b border-gray-100 pb-1.5 mb-1">
                <span className="text-[11px] font-bold text-gray-700">SRI Integrity Check</span>
                <Badge
                    label={sriCheck.total_issues === 0 ? 'No Violations' : `${sriCheck.total_issues} Issue(s)`}
                    className={sriCheck.total_issues === 0 ? 'safe' : 'medium'}
                />
            </div>
            <div className="text-[10px] text-gray-500 space-y-0.5">
                <div><span className="font-semibold">Domain:</span> {sriCheck.domain || '—'}</div>
                <div><span className="font-semibold">Status:</span> {sriCheck.status || '—'}</div>
                <div><span className="font-semibold">Total issues:</span> {sriCheck.total_issues ?? 0}</div>
            </div>
            {items.length > 0 && (
                <div className="mt-2 space-y-1">
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Affected Resources</p>
                    {items.slice(0, 5).map((item, i) => (
                        <div key={i} className="flex items-start gap-1.5 bg-gray-50 rounded px-2 py-1">
                            <Badge label="Missing SRI" className="medium" />
                            <span className="text-[10px] font-mono text-gray-500 break-all">{item.url}</span>
                        </div>
                    ))}
                    {items.length > 5 && (
                        <p className="text-[10px] text-gray-400">+{items.length - 5} more resource(s)</p>
                    )}
                </div>
            )}
            {items.length === 0 && (
                <p className="text-[11px] text-success">All external resources have valid SRI hashes.</p>
            )}
        </div>
    );
};

const SecurityPostureCard = ({ postureChecks, priorityItems, sriCheck }) => {
    const [sriTooltipVisible, setSriTooltipVisible] = useState(false);
    const sriRowRef = useRef(null);

    return (
        <DashboardCard
            title="Security Posture & Actions"
            infoText="Consolidated view of web application security health across all scanned control categories, with prioritised remediation actions."
        >
            <div className="mt-1 overflow-y-auto" style={{ maxHeight: '520px' }}>
                <DashboardCardSection title="Web Security Posture">
                    {postureChecks.length === 0 ? (
                        <div className="space-y-1">
                            {[...Array(4)].map((_, i) => (
                                <div key={i} className="h-6 bg-gray-100 rounded animate-pulse" />
                            ))}
                        </div>
                    ) : (
                        postureChecks.map((p) => {
                            const isSri = p.label === 'SRI Integrity Check';
                            return (
                                <div
                                    key={p.label}
                                    ref={isSri ? sriRowRef : null}
                                    className="relative flex justify-between items-center py-1.5 border-b border-gray-100 last:border-0"
                                    onMouseEnter={() => isSri && setSriTooltipVisible(true)}
                                    onMouseLeave={() => isSri && setSriTooltipVisible(false)}
                                >
                                    <span className={`text-xs ${isSri ? 'underline decoration-dotted cursor-help text-primary' : ''}`}>
                                        {p.label}
                                    </span>
                                    <Badge
                                        label={p.value}
                                        className={p.ok ? 'safe' : p.warn ? 'medium' : 'critical'}
                                    />
                                    {isSri && sriTooltipVisible && (
                                        <div
                                            className="absolute z-50 right-0 top-full mt-1 w-72 bg-white border border-gray-200 rounded-xl shadow-xl p-3"
                                            onMouseEnter={() => setSriTooltipVisible(true)}
                                            onMouseLeave={() => setSriTooltipVisible(false)}
                                        >
                                            <SriPopover sriCheck={sriCheck} />
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </DashboardCardSection>

                {(priorityItems.fixNow.length + priorityItems.fixNext.length) > 0 && (
                    <DashboardCardSection title="Priority Action Items" className="mt-5">
                        {[...priorityItems.fixNow, ...priorityItems.fixNext].slice(0, 5).map((f, i) => {
                            const isUrgent = priorityItems.fixNow.includes(f);
                            return (
                                <div
                                    key={i}
                                    onClick={() => f.scrollTarget ? scrollToTarget(f.scrollTarget) : null}
                                    className={`px-2.5 py-2 mb-1.5 rounded-lg border cursor-pointer hover:opacity-80 transition-opacity ${
                                        isUrgent
                                            ? 'bg-critical-secondary border-critical/20'
                                            : 'bg-medium-secondary border-medium/20'
                                    }`}
                                >
                                    <div className="flex justify-between mb-1">
                                        <span className={`text-sm font-bold uppercase ${isUrgent ? 'text-critical' : 'text-medium'}`}>
                                            {f.module}
                                        </span>
                                        <Badge label={isUrgent ? 'Fix Now' : 'Fix Next'} />
                                    </div>
                                    <div className="text-xs">{f.title}</div>
                                </div>
                            );
                        })}
                    </DashboardCardSection>
                )}
            </div>
        </DashboardCard>
    );
};

export default SecurityPostureCard;

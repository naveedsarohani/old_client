import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    CheckCircle2, AlertCircle, Loader2, Circle, RefreshCw, RotateCcw,
} from 'lucide-react';
import {
    retryModule, retryAllFailedModules,
    selectDomainModules, selectFailedModules, selectAnyModuleRunning,
    MODULE_NAMES,
} from '../../../features/assessmentSlice';

/**
 * AssessmentProgress — Pass C / Task 3.
 *
 * Per-module status grid for one domain in the running assessment. Each row
 * shows the module status (pending / running / success / failed); failed rows
 * carry a Retry button. The footer carries a "Retry all failed" action when
 * one or more modules are failed.
 *
 * Read-only props:
 *   companyId  — needed to dispatch retry thunks
 *   domainId   — which domain this grid belongs to
 *   label      — human label for the domain header (e.g. example.com)
 */

const FONT = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

const MODULE_LABELS = {
    brand_protection:     'Brand Protection',
    domain_security:      'Domain Security',
    application_security: 'Application Security',
    network_security:     'Network Scan',
    compliance:           'Compliance',
    scoring_engine:       'Scoring Engine',
};

const STATUS_META = {
    pending: { icon: Circle,        tone: 'text-gray-300',    bg: 'bg-gray-50',     ring: 'border-gray-100',   label: 'Pending' },
    running: { icon: Loader2,       tone: 'text-primary',     bg: 'bg-primary/5',   ring: 'border-primary/30', label: 'Running…', spin: true },
    success: { icon: CheckCircle2,  tone: 'text-success',     bg: 'bg-success/5',   ring: 'border-success/20', label: 'Success' },
    failed:  { icon: AlertCircle,   tone: 'text-critical',    bg: 'bg-critical/5',  ring: 'border-critical/20',label: 'Failed' },
};

export default function AssessmentProgress({ companyId, domainId, label }) {
    const dispatch = useDispatch();
    const modules  = useSelector((s) => selectDomainModules(s, domainId));
    const failed   = useSelector((s) => selectFailedModules(s, domainId));
    const anyRunning = useSelector((s) => selectAnyModuleRunning(s, domainId));

    if (!modules) return null;

    const onRetry = (moduleName) => {
        if (anyRunning) return; // concurrency guard
        dispatch(retryModule({ companyId, domainId, moduleName }));
    };

    const onRetryAll = () => {
        if (anyRunning || failed.length === 0) return;
        dispatch(retryAllFailedModules({ companyId, domainId }));
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm p-6 md:p-7 mb-4" style={FONT}>
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-base font-semibold text-guardian-navy">{label || domainId}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Per-module status</p>
                </div>
                {failed.length > 0 && (
                    <button
                        onClick={onRetryAll}
                        disabled={anyRunning}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-primary hover:opacity-90 disabled:opacity-50 rounded-lg transition"
                    >
                        <RotateCcw size={12} />
                        Retry {failed.length} failed
                    </button>
                )}
            </div>

            <div className="space-y-2">
                {MODULE_NAMES.map((name) => {
                    const m       = modules[name] || { status: 'pending' };
                    const meta    = STATUS_META[m.status] || STATUS_META.pending;
                    const Icon    = meta.icon;
                    return (
                        <div
                            key={name}
                            className={`flex items-center gap-3 p-3 rounded-xl border ${meta.bg} ${meta.ring} transition`}
                        >
                            <div className={`flex-shrink-0 ${meta.tone}`}>
                                <Icon size={18} className={meta.spin ? 'animate-spin' : ''} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-guardian-navy">{MODULE_LABELS[name] || name}</div>
                                <div className={`text-[11px] mt-0.5 ${meta.tone}`}>
                                    {meta.label}
                                    {m.status === 'failed' && m.error && (
                                        <span className="text-critical/80"> · {String(m.error).slice(0, 200)}</span>
                                    )}
                                </div>
                            </div>
                            {m.status === 'failed' && (
                                <button
                                    onClick={() => onRetry(name)}
                                    disabled={anyRunning}
                                    className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-critical bg-white border border-critical/30 rounded-lg hover:bg-critical/5 disabled:opacity-50 transition"
                                >
                                    <RefreshCw size={11} />
                                    Retry
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

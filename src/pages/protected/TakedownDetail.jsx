import { useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft, Archive } from 'lucide-react';

import MainContent from '../../components/app/MainContent';
import Badge from '../../components/common/Badge';
import CaseStatusBadge from '../../components/takedown/CaseStatusBadge';
import SubmissionGrid from '../../components/takedown/SubmissionGrid';
import Timeline from '../../components/takedown/Timeline';
import EvidencePanel from '../../components/takedown/EvidencePanel';
import SlaIndicator from '../../components/takedown/SlaIndicator';

import {
    fetchTakedownCase,
    archiveTakedown,
    selectTakedownCase,
    selectTakedownCaseLoading,
    selectTakedownCaseError,
    selectTakedownArchiving,
} from '../../features/takedownSlice';
import useTakedownCasePolling from '../../hooks/useTakedownCasePolling';
import { formatDate } from '../../utils/helpers';

const TakedownDetail = () => {
    const { caseId } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const tdCase = useSelector((s) => selectTakedownCase(s, caseId));
    const loading = useSelector((s) => selectTakedownCaseLoading(s, caseId));
    const error = useSelector((s) => selectTakedownCaseError(s, caseId));
    const archiving = useSelector(selectTakedownArchiving);

    // Fetch on mount + when caseId changes (e.g. user pastes a different URL).
    useEffect(() => {
        if (caseId) dispatch(fetchTakedownCase({ caseId }));
    }, [dispatch, caseId]);

    // Poll every 15s while case is non-terminal. Stops automatically on
    // resolved/rejected/expired/closed.
    useTakedownCasePolling(caseId, tdCase?.status);

    const onArchive = async () => {
        if (!caseId) return;
        if (!window.confirm('Archive this case? This soft-deletes it and the action is logged.')) return;
        try {
            await dispatch(archiveTakedown(caseId)).unwrap();
            navigate('/takedowns');
        } catch {
            /* error already toasted by axios interceptor */
        }
    };

    return (
        <MainContent
            title={tdCase?.protected_brand || 'Takedown case'}
            description={tdCase ? (tdCase.abuse_kind || '').replace(/_/g, ' ') : 'Loading…'}
            isLoading={loading && !tdCase}
        >
            <div className="mb-4">
                <Link
                    to="/takedowns"
                    className="inline-flex items-center gap-1 text-[12px] text-primary hover:underline"
                >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to takedowns
                </Link>
            </div>

            {error && (
                <div className="p-3 bg-critical-secondary text-critical text-[12px] rounded mb-4">
                    {error}
                </div>
            )}

            {tdCase && (
                <>
                    {/* ── Header strip ───────────────────────────────── */}
                    <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                            <div className="text-[11px] font-mono text-info">{tdCase.id}</div>
                            <h2 className="text-[18px] font-semibold text-gray-800">
                                {tdCase.protected_brand || 'Untitled case'}
                            </h2>
                            <div className="flex flex-wrap items-center gap-2 mt-2 text-[12px]">
                                <CaseStatusBadge status={tdCase.status} />
                                <Badge label={tdCase.severity} className={tdCase.severity} />
                                <span className="text-info">
                                    {(tdCase.abuse_kind || '').replace(/_/g, ' ')}
                                </span>
                                {tdCase.notice_kind && (
                                    <span className="text-info">· {tdCase.notice_kind.replace(/_/g, ' ')}</span>
                                )}
                            </div>
                        </div>
                        <div className="flex flex-col sm:items-end gap-1 text-[12px]">
                            <div className="flex items-center gap-2">
                                <span className="text-info">SLA:</span>
                                <SlaIndicator slaAt={tdCase.sla_due_at} />
                            </div>
                            <div className="text-info">Opened {formatDate(tdCase.created_at)}</div>
                            {tdCase.resolved_at && (
                                <div className="text-success">Resolved {formatDate(tdCase.resolved_at)}</div>
                            )}
                            <button
                                onClick={onArchive}
                                disabled={archiving}
                                className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded border border-gray-200 text-[12px] text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                                <Archive className="w-3.5 h-3.5" />
                                {archiving ? 'Archiving…' : 'Archive'}
                            </button>
                        </div>
                    </div>

                    {/* ── Targets ────────────────────────────────────── */}
                    <section className="bg-white border border-gray-200 rounded-lg p-4 mb-6">
                        <h3 className="text-[14px] font-medium text-gray-800 mb-3">Targets</h3>
                        <div className="space-y-2">
                            {(tdCase.targets || []).map((t) => (
                                <div key={t.id} className="flex items-start gap-3 text-[12px]">
                                    <div className={`mt-1 h-2 w-2 rounded-full shrink-0 ${t.is_live ? 'bg-critical' : 'bg-success'}`} />
                                    <div className="flex-1 min-w-0">
                                        <div className="font-mono break-all text-gray-700">{t.url}</div>
                                        <div className="text-[11px] text-info">
                                            {t.registrar && <>registrar: {t.registrar} · </>}
                                            {t.host_provider && <>host: {t.host_provider} · </>}
                                            {t.cdn && <>cdn: {t.cdn} · </>}
                                            evidence: {t.evidence_count ?? 0}
                                        </div>
                                    </div>
                                    <div className="text-[11px] text-info">
                                        {t.is_live ? 'live' : 'dead'}
                                    </div>
                                </div>
                            ))}
                            {(!tdCase.targets || tdCase.targets.length === 0) && (
                                <div className="text-[12px] text-info">No targets recorded.</div>
                            )}
                        </div>
                    </section>

                    {/* ── Submissions + Timeline ─────────────────────── */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                        <div className="lg:col-span-2">
                            <h3 className="text-[14px] font-medium text-gray-800 mb-3">Submissions</h3>
                            <SubmissionGrid submissions={tdCase.submissions || []} />
                        </div>
                        <div>
                            <h3 className="text-[14px] font-medium text-gray-800 mb-3">Timeline</h3>
                            <Timeline events={tdCase.events || []} />
                        </div>
                    </div>

                    {/* ── Evidence ───────────────────────────────────── */}
                    <section>
                        <h3 className="text-[14px] font-medium text-gray-800 mb-3">Evidence</h3>
                        <EvidencePanel targets={tdCase.targets || []} />
                    </section>
                </>
            )}
        </MainContent>
    );
};

export default TakedownDetail;

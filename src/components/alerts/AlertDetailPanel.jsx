import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ExternalLink, Send, FilePlus, Zap } from 'lucide-react';
import SidePanel from '../common/SidePanel';
import Badge from '../common/Badge';
import {
    transitionAlert, addAlertNote, fetchAlertIntegrations,
    createTicket, sendNotification, fanOutAlert,
    selectAlertDetail, selectAlertDetailLoading, selectAlertActionLoading,
    selectAlertIntegrations, selectFanOutResults, clearActionError,
} from '../../features/alertsSlice';
import {
    AlertStatus, AlertStatusLabel, ActiveStatuses, TerminalStatuses,
    ModuleLabel, IntegrationLabel, IntegrationMeta,
} from '../../lib/AlertingEnums';
import { formatDateTime, slaPillClasses } from '../../lib/format';
import SeverityBadge from './SeverityBadge';
import StatusBadge from './StatusBadge';

const font = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

function SectionTitle({ children }) {
    return <h3 className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold mb-2" style={font}>{children}</h3>;
}

function FactRow({ label, value }) {
    return (
        <div>
            <dt className="text-[10px] uppercase tracking-wide text-gray-400 font-medium">{label}</dt>
            <dd className="text-xs text-[#40407B] mt-0.5">{String(value ?? '—')}</dd>
        </div>
    );
}

export default function AlertDetailPanel({ onClose }) {
    const dispatch      = useDispatch();
    const alert         = useSelector(selectAlertDetail);
    const loading       = useSelector(selectAlertDetailLoading);
    const actionLoading = useSelector(selectAlertActionLoading);
    const integrations  = useSelector((s) => selectAlertIntegrations(s, alert?.id));
    const fanOutResults = useSelector((s) => selectFanOutResults(s, alert?.id));

    // company_id and domain_id required in every action body (Postman spec)
    const company  = useSelector((s) => s.company.company);
    const companyId = company?.id;
    const domainId  = useSelector((s) => s.company.selectedDomainId)
                   ?? company?.domains?.[0]?.id;

    const [note, setNote]         = useState('');
    const [feedback, setFeedback] = useState(null);

    if (!alert && !loading) return null;

    const isTerminal = TerminalStatuses.includes(alert?.status);

    const handleTransition = async (toStatus, reason) => {
        dispatch(clearActionError());
        const result = await dispatch(transitionAlert({ alertId: alert.id, toStatus, reason, companyId, domainId }));
        if (transitionAlert.fulfilled.match(result)) {
            setFeedback({ ok: true, msg: `Status: ${AlertStatusLabel[toStatus]}` });
        } else {
            setFeedback({ ok: false, msg: result.payload || 'Action failed' });
        }
    };

    const handleNote = async () => {
        if (!note.trim()) return;
        await dispatch(addAlertNote({ alertId: alert.id, note: note.trim(), companyId, domainId }));
        setNote('');
    };

    const handleTicket = async (item) => {
        const result = await dispatch(createTicket({
            alertId: alert.id,
            integration: item.integration,
            integrationId: item.connection_id,
            title: alert.title,
            description: alert.description,
            priority: alert.severity === 'critical' ? 'high' : (alert.severity ?? 'medium'),
            assignee: '',
            companyId,
            domainId,
        }));
        if (createTicket.fulfilled.match(result)) {
            setFeedback({ ok: true, msg: `Ticket created in ${IntegrationLabel[item.integration]}` });
            dispatch(fetchAlertIntegrations(alert.id));
        } else {
            setFeedback({ ok: false, msg: result.payload || 'Ticket creation failed' });
        }
    };

    const handleNotify = async (item) => {
        const result = await dispatch(sendNotification({
            alertId: alert.id,
            integration: item.integration,
            message: alert.title ?? '',
            channel: '',
            companyId,
            domainId,
        }));
        setFeedback(sendNotification.fulfilled.match(result)
            ? { ok: true,  msg: `Sent to ${IntegrationLabel[item.integration]}` }
            : { ok: false, msg: result.payload || 'Notification failed' });
    };

    // Fan-out — dispatches to ALL connected integrations simultaneously.
    const handleFanOut = async () => {
        const targets = integrations.map((i) => i.integration);
        if (!targets.length) return;
        const result = await dispatch(fanOutAlert({
            alertId: alert.id,
            integrations: targets,
            destinations: [],
            message: alert.title ?? '',
            channels: [],
            companyId,
            domainId,
        }));
        if (fanOutAlert.fulfilled.match(result)) {
            const data = result.payload?.data ?? {};
            const failed = Object.entries(data).filter(([, v]) => !v.ok).map(([k]) => k);
            setFeedback(failed.length === 0
                ? { ok: true,  msg: `Dispatched to ${targets.length} integration${targets.length !== 1 ? 's' : ''}` }
                : { ok: false, msg: `${failed.join(', ')} failed — others dispatched` }
            );
            dispatch(fetchAlertIntegrations(alert.id));
        } else {
            setFeedback({ ok: false, msg: result.payload || 'Fan-out failed' });
        }
    };

    return (
        <SidePanel
            title={alert?.title ?? 'Alert Detail'}
            subtitle={alert ? `${ModuleLabel[alert.module] ?? alert.module} · ${alert.finding_key ?? ''}` : ''}
            onClose={onClose}
        >
            {loading && <div className="px-4 py-6 text-xs text-gray-400 text-center">Loading…</div>}

            {alert && (
                <div className="p-[14px_18px] space-y-5">
                    {/* Severity + Status + SLA */}
                    <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={alert.severity} />
                        <StatusBadge status={alert.status} />
                        {alert.sla_state && (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${slaPillClasses(alert.sla_state)}`}>
                                SLA: {alert.sla_state.replace('_', ' ')}
                            </span>
                        )}
                    </div>

                    {/* Feedback */}
                    {feedback && (
                        <div className={`text-xs px-3 py-2 rounded-lg border ${feedback.ok ? 'bg-success-secondary text-success border-success/20' : 'bg-critical-secondary text-critical border-critical/20'}`}>
                            {feedback.msg}
                        </div>
                    )}

                    {/* Overview grid */}
                    <section>
                        <SectionTitle>Overview</SectionTitle>
                        <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                            <FactRow label="Score"       value={alert.final_score} />
                            <FactRow label="Confidence"  value={alert.confidence} />
                            <FactRow label="First seen"  value={formatDateTime(alert.first_seen_at)} />
                            <FactRow label="Last seen"   value={formatDateTime(alert.last_seen_at)} />
                            <FactRow label="SLA target"  value={alert.sla_target_hours ? `${alert.sla_target_hours}h` : '—'} />
                            <FactRow label="Assigned to" value={alert.assigned_to_user_id || alert.assigned_team || 'Unassigned'} />
                            <FactRow label="Asset"       value={alert.affected_asset} />
                            <FactRow label="Finding key" value={alert.finding_key} />
                        </dl>
                    </section>

                    {/* Description */}
                    {alert.description && (
                        <section>
                            <SectionTitle>Description</SectionTitle>
                            <p className="text-xs text-gray-600 leading-relaxed">{alert.description}</p>
                        </section>
                    )}

                    {/* MITRE ATT&CK */}
                    {(alert.mitre ?? []).length > 0 && (
                        <section>
                            <SectionTitle>MITRE ATT&amp;CK</SectionTitle>
                            <div className="space-y-1.5">
                                {alert.mitre.map((m, i) => (
                                    <div key={`${m.technique_id}-${i}`} className="flex items-start gap-2 text-xs">
                                        <span className="font-mono text-primary font-semibold min-w-[90px]">{m.technique_id}</span>
                                        <span className="text-gray-600 flex-1">{m.technique_name} <span className="text-gray-400">· {m.tactic_name}</span></span>
                                        <Badge label={m.relationship}
                                               className={m.relationship === 'enables' ? 'critical' : m.relationship === 'facilitates' ? 'medium' : 'info'} />
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Compliance */}
                    {(alert.compliance_refs ?? []).length > 0 && (
                        <section>
                            <SectionTitle>Compliance</SectionTitle>
                            <div className="flex flex-wrap gap-1.5">
                                {alert.compliance_refs.map((r) => (
                                    <span key={r} className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary-secondary text-primary border border-primary/10">{r}</span>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Evidence */}
                    {alert.evidence && Object.keys(alert.evidence).length > 0 && (
                        <section>
                            <SectionTitle>Evidence</SectionTitle>
                            <pre className="text-[10px] bg-[#0A0B77] text-[#EDEDFD] rounded-lg p-3 overflow-x-auto max-h-[200px] themed-scroll">
                                {JSON.stringify(alert.evidence, null, 2)}
                            </pre>
                        </section>
                    )}

                    {/* Remediation */}
                    {alert.remediation && (
                        <section>
                            <SectionTitle>Remediation</SectionTitle>
                            <p className="text-xs text-gray-600 leading-relaxed bg-info-secondary rounded-lg p-3">{alert.remediation}</p>
                        </section>
                    )}

                    {/* Existing tickets */}
                    {(alert.tickets ?? []).length > 0 && (
                        <section>
                            <SectionTitle>Tickets</SectionTitle>
                            <div className="space-y-2">
                                {alert.tickets.map((t) => {
                                    const brand = IntegrationMeta[t.integration]?.brand ?? '#6060A6';
                                    return (
                                        <div key={t.id} className="flex items-center gap-3 bg-white border border-gray-100 rounded-lg px-3 py-2">
                                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: brand }} />
                                            <div className="flex-1 min-w-0">
                                                <div className="text-xs font-semibold text-gray-800">{IntegrationLabel[t.integration]} · {t.external_id}</div>
                                                <div className="text-[10px] text-gray-400">{formatDateTime(t.created_at)}</div>
                                            </div>
                                            {t.external_url && (
                                                <a href={t.external_url} target="_blank" rel="noopener noreferrer"
                                                   className="text-[10px] text-primary hover:underline flex items-center gap-1">
                                                    Open <ExternalLink size={10} />
                                                </a>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {/* Note */}
                    <section>
                        <SectionTitle>Add Note</SectionTitle>
                        <div className="flex gap-2 items-end">
                            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)}
                                      placeholder="Add a note for the team…"
                                      className="flex-1 text-xs border border-gray-200 rounded-lg p-2 resize-none focus:outline-none focus:border-primary"
                                      style={font} />
                            <button type="button" disabled={!note.trim() || actionLoading} onClick={handleNote}
                                    className="px-3 py-1.5 text-xs font-semibold text-white bg-primary rounded-lg hover:bg-[#5050A0] disabled:opacity-50">
                                Add
                            </button>
                        </div>
                        {alert.user_notes && (
                            <pre className="mt-2 text-xs text-gray-600 bg-info-secondary rounded-lg p-3 whitespace-pre-wrap max-h-[120px] overflow-y-auto themed-scroll">
                                {alert.user_notes}
                            </pre>
                        )}
                    </section>

                    {/* Lifecycle actions */}
                    <section>
                        <SectionTitle>Actions</SectionTitle>
                        <div className="flex flex-wrap gap-2">
                            {alert.status === AlertStatus.Open && (
                                <button onClick={() => handleTransition(AlertStatus.Acknowledged)} disabled={actionLoading}
                                        className="px-3 py-1.5 text-xs font-semibold text-white bg-primary rounded-lg hover:bg-[#5050A0] disabled:opacity-50">
                                    Acknowledge
                                </button>
                            )}
                            {ActiveStatuses.includes(alert.status) && alert.status !== AlertStatus.InProgress && (
                                <button onClick={() => handleTransition(AlertStatus.InProgress)} disabled={actionLoading}
                                        className="px-3 py-1.5 text-xs font-semibold text-primary border border-primary/30 rounded-lg hover:bg-primary-secondary disabled:opacity-50">
                                    In Progress
                                </button>
                            )}
                            {!isTerminal && <>
                                <button onClick={() => handleTransition(AlertStatus.Resolved, 'remediated')} disabled={actionLoading}
                                        className="px-3 py-1.5 text-xs font-semibold text-success border border-success/30 rounded-lg hover:bg-success-secondary disabled:opacity-50">
                                    Resolve
                                </button>
                                <button onClick={() => handleTransition(AlertStatus.FalsePositive, 'false_positive')} disabled={actionLoading}
                                        className="px-3 py-1.5 text-xs font-semibold text-info border border-gray-200 rounded-lg hover:bg-info-secondary disabled:opacity-50">
                                    False Positive
                                </button>
                                <button onClick={() => handleTransition(AlertStatus.AcceptedRisk, 'accepted_risk')} disabled={actionLoading}
                                        className="px-3 py-1.5 text-xs font-semibold text-medium border border-medium/30 rounded-lg hover:bg-medium-secondary disabled:opacity-50">
                                    Accept Risk
                                </button>
                            </>}
                            {isTerminal && (
                                <button onClick={() => handleTransition(AlertStatus.Open)} disabled={actionLoading}
                                        className="px-3 py-1.5 text-xs font-semibold text-white bg-primary rounded-lg hover:bg-[#5050A0] disabled:opacity-50">
                                    Reopen
                                </button>
                            )}
                        </div>
                    </section>

                    {/* Send to integrations */}
                    {integrations.length > 0 && (
                        <section>
                            <div className="flex items-center justify-between mb-2">
                                <SectionTitle>Send to Integration</SectionTitle>
                                {integrations.length > 1 && (
                                    <button type="button" disabled={actionLoading} onClick={handleFanOut}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold text-white bg-primary rounded-lg hover:bg-[#5050A0] disabled:opacity-50">
                                        <Zap size={10} /> Fan out all
                                    </button>
                                )}
                            </div>
                            {/* Fan-out results */}
                            {fanOutResults && (
                                <div className="mb-2 space-y-1">
                                    {Object.entries(fanOutResults).map(([key, val]) => (
                                        <div key={key} className={`text-[10px] px-2 py-1 rounded flex items-center gap-1.5 ${val.ok ? 'bg-success-secondary text-success' : 'bg-critical-secondary text-critical'}`}>
                                            <span className="font-semibold">{IntegrationLabel[key] ?? key}:</span>
                                            {val.ok ? `${val.kind} created` : val.error ?? 'failed'}
                                        </div>
                                    ))}
                                </div>
                            )}
                            <div className="flex flex-wrap gap-2">
                                {integrations.map((item) => {
                                    const brand = IntegrationMeta[item.integration]?.brand ?? '#6060A6';
                                    const label = IntegrationLabel[item.integration];
                                    if (item.existing_ticket?.external_url) {
                                        return (
                                            <a key={item.integration} href={item.existing_ticket.external_url}
                                               target="_blank" rel="noopener noreferrer"
                                               className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-200 text-primary hover:bg-primary-secondary">
                                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: brand }} />
                                                View {label} <ExternalLink size={10} />
                                            </a>
                                        );
                                    }
                                    return (
                                        <button key={item.integration} type="button" disabled={actionLoading}
                                                onClick={() => item.supports_tickets ? handleTicket(item) : handleNotify(item)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-200 text-primary hover:bg-primary-secondary disabled:opacity-50">
                                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: brand }} />
                                            {item.supports_tickets ? <FilePlus size={11} /> : <Send size={11} />}
                                            {label}
                                        </button>
                                    );
                                })}
                            </div>
                        </section>
                    )}
                </div>
            )}
        </SidePanel>
    );
}

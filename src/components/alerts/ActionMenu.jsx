// Floating per-row "Send to…" menu.
// Uses Redux thunks — same pattern as every other module.
import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ExternalLink, Send, FilePlus } from 'lucide-react';
import {
    fetchAlertIntegrations, createTicket, sendNotification,
    selectAlertIntegrations, selectAlertActionLoading,
} from '../../features/alertsSlice';
import { IntegrationLabel, IntegrationMeta } from '../../lib/AlertingEnums';

const font = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

export default function ActionMenu({ alertId, anchor, onClose, onAction }) {
    const dispatch    = useDispatch();
    const ref         = useRef(null);
    const items       = useSelector((s) => selectAlertIntegrations(s, alertId));
    const isLoading   = useSelector(selectAlertActionLoading);

    // company_id + domain_id required in action bodies (Postman spec)
    const company   = useSelector((s) => s.company.company);
    const companyId = company?.id;
    const domainId  = useSelector((s) => s.company.selectedDomainId) ?? company?.domains?.[0]?.id;

    // Fetch integrations list when menu opens
    useEffect(() => {
        if (alertId) dispatch(fetchAlertIntegrations(alertId));
    }, [dispatch, alertId]);

    // Close on outside click / Escape
    useEffect(() => {
        const onDocClick = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose?.(); };
        const onKey      = (e) => { if (e.key === 'Escape') onClose?.(); };
        document.addEventListener('mousedown', onDocClick);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDocClick);
            document.removeEventListener('keydown', onKey);
        };
    }, [onClose]);

    const style = anchor
        ? { position: 'fixed', top: anchor.bottom + 6, left: Math.max(8, anchor.right - 280), width: 280, zIndex: 60 }
        : { display: 'none' };

    const handleTicket = async (item) => {
        const result = await dispatch(createTicket({
            alertId,
            integration: item.integration,
            integrationId: item.connection_id,
            ticket_type: item.integration,
            title: '',
            description: '',
            priority: 'medium',
            assignee: '',
            companyId,
            domainId,
        }));
        if (createTicket.fulfilled.match(result)) {
            onAction?.({ kind: 'ticket', integration: item.integration, result: result.payload });
            // Refresh the list so "View" replaces "Create"
            dispatch(fetchAlertIntegrations(alertId));
            onClose?.();
        } else {
            onAction?.({ kind: 'error', integration, error: result.payload });
        }
    };

    const handleNotify = async (item) => {
        const result = await dispatch(sendNotification({
            alertId,
            integration: item.integration,
            message: '',
            channel: '',
            companyId,
            domainId,
        }));
        if (sendNotification.fulfilled.match(result)) {
            onAction?.({ kind: 'notification', integration: item.integration, result: result.payload });
            onClose?.();
        } else {
            onAction?.({ kind: 'error', integration, error: result.payload });
        }
    };

    return (
        <div ref={ref} style={style} className="bg-white border border-gray-100 rounded-xl shadow-xl overflow-hidden">
            <header className="px-3.5 py-2.5 border-b border-gray-50 text-[11px] uppercase tracking-wide text-gray-400 font-semibold" style={font}>
                Send to…
            </header>

            <ul className="max-h-[280px] overflow-y-auto themed-scroll">
                {isLoading && items.length === 0 && (
                    <li className="px-3.5 py-3 text-xs text-gray-400" style={font}>Loading integrations…</li>
                )}

                {!isLoading && items.length === 0 && (
                    <li className="px-3.5 py-3 text-xs text-gray-400" style={font}>
                        No integrations connected yet.{' '}
                        <a href="/integrations" className="text-primary underline">Connect one</a>.
                    </li>
                )}

                {items.map((item) => {
                    const label = IntegrationLabel[item.integration] ?? item.integration;
                    const brand = IntegrationMeta[item.integration]?.brand ?? '#6060A6';

                    // Existing open ticket → "View …"
                    if (item.existing_ticket?.external_url) {
                        return (
                            <li key={item.integration} className="border-b border-gray-50 last:border-b-0">
                                <a href={item.existing_ticket.external_url} target="_blank" rel="noopener noreferrer"
                                   className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-gray-800 hover:bg-primary-secondary transition-colors"
                                   style={font}>
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: brand }} />
                                    <span className="flex-1">
                                        <div className="font-semibold">View in {label}</div>
                                        <div className="text-[10px] text-gray-400">{item.existing_ticket.external_id}</div>
                                    </span>
                                    <ExternalLink size={12} className="text-gray-400" />
                                </a>
                            </li>
                        );
                    }

                    // Supports ticketing → "Create … ticket"
                    if (item.supports_tickets) {
                        return (
                            <li key={item.integration} className="border-b border-gray-50 last:border-b-0">
                                <button type="button" disabled={isLoading}
                                        onClick={() => handleTicket(item)}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-gray-800 hover:bg-primary-secondary transition-colors disabled:opacity-50"
                                        style={font}>
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: brand }} />
                                    <span className="flex-1 text-left">
                                        <div className="font-semibold">Create {label} ticket</div>
                                        {item.display_name && <div className="text-[10px] text-gray-400">{item.display_name}</div>}
                                    </span>
                                    <FilePlus size={12} className="text-gray-400" />
                                </button>
                            </li>
                        );
                    }

                    // Supports messaging → "Notify …"
                    if (item.supports_messaging) {
                        return (
                            <li key={item.integration} className="border-b border-gray-50 last:border-b-0">
                                <button type="button" disabled={isLoading}
                                        onClick={() => handleNotify(item)}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-gray-800 hover:bg-primary-secondary transition-colors disabled:opacity-50"
                                        style={font}>
                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: brand }} />
                                    <span className="flex-1 text-left">
                                        <div className="font-semibold">Notify {label}</div>
                                        {item.display_name && <div className="text-[10px] text-gray-400">{item.display_name}</div>}
                                    </span>
                                    <Send size={12} className="text-gray-400" />
                                </button>
                            </li>
                        );
                    }

                    return (
                        <li key={item.integration} className="px-3.5 py-2.5 text-xs text-gray-400" style={font}>
                            {label} (not dispatchable)
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

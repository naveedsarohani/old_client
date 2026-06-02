import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle, AlertTriangle, PowerOff, Settings, PlayCircle, Trash2 } from 'lucide-react';
import { testIntegration, deleteIntegration, selectTestResults } from '../../features/integrationsSlice';
import { IntegrationLabel, IntegrationMeta } from '../../lib/AlertingEnums';
import { formatDateTime, relativeTime } from '../../lib/format';
import Badge from '../common/Badge';

const font = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

export default function IntegrationCard({ integrationKey, catalogEntry, connection, onConnect, onEdit }) {
    const dispatch   = useDispatch();
    const testResults = useSelector(selectTestResults);
    const [deleting, setDeleting] = useState(false);

    const label       = IntegrationLabel[integrationKey] ?? integrationKey;
    const brand       = IntegrationMeta[integrationKey]?.brand ?? '#6060A6';
    const isConnected = !!connection;
    const testResult  = testResults[connection?.id];
    const initials    = label.split(' ').map((w) => w[0]).slice(0, 2).join('');

    const handleTest = () => dispatch(testIntegration(connection.id));

    const handleDelete = async () => {
        if (!window.confirm(`Disconnect ${label}? Existing tickets won't be affected.`)) return;
        setDeleting(true);
        await dispatch(deleteIntegration(connection.id));
        setDeleting(false);
    };

    // Connection status pill
    let statusBadge = null;
    if (isConnected) {
        if (!connection.enabled) {
            statusBadge = <Badge label="Paused" className="info" />;
        } else if (connection.last_error_at && connection.failure_count > 0) {
            statusBadge = <Badge label="Errored" className="medium" />;
        } else {
            statusBadge = <Badge label="Connected" className="success" />;
        }
    }

    return (
        <div className="bp-card flex flex-col" style={font}>
            {/* Header */}
            <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                     style={{ backgroundColor: brand }}>
                    {initials}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-gray-800 truncate">{label}</div>
                    <div className="text-[11px] text-gray-400 mt-0.5">
                        {catalogEntry?.kind === 'ticketing' ? 'Ticketing · creates issues' : 'Messaging · sends notifications'}
                    </div>
                </div>
                {statusBadge}
            </div>

            {/* Connected metadata */}
            {isConnected && (
                <div className="grid grid-cols-2 gap-1.5 text-[11px] mb-3">
                    {connection.display_name && (
                        <>
                            <span className="text-gray-400 uppercase tracking-wide text-[10px] font-medium">Name</span>
                            <span className="text-gray-700 truncate">{connection.display_name}</span>
                        </>
                    )}
                    {connection.last_used_at && (
                        <>
                            <span className="text-gray-400 uppercase tracking-wide text-[10px] font-medium">Last used</span>
                            <span className="text-gray-700" title={formatDateTime(connection.last_used_at)}>
                                {relativeTime(connection.last_used_at)}
                            </span>
                        </>
                    )}
                    {connection.failure_count > 0 && (
                        <>
                            <span className="text-gray-400 uppercase tracking-wide text-[10px] font-medium">Failures</span>
                            <span className="text-critical font-semibold">{connection.failure_count}</span>
                        </>
                    )}
                </div>
            )}

            {/* Test result */}
            {testResult && (
                <div className={`text-[11px] rounded-lg p-2 mb-3 ${testResult.ok ? 'bg-success-secondary text-success' : 'bg-critical-secondary text-critical'}`}>
                    {testResult.message || (testResult.ok ? 'Connection successful' : 'Connection failed')}
                </div>
            )}

            {/* Actions */}
            <div className="mt-auto flex items-center gap-2 flex-wrap">
                {!isConnected && (
                    <button type="button" onClick={() => onConnect?.(integrationKey, catalogEntry)}
                            className="px-4 py-1.5 text-xs font-semibold text-white bg-primary rounded-lg hover:bg-[#5050A0] transition-colors">
                        Connect
                    </button>
                )}
                {isConnected && <>
                    <button type="button" onClick={handleTest}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-primary border border-primary/20 rounded-lg hover:bg-primary-secondary transition-colors">
                        <PlayCircle size={12} /> Test
                    </button>
                    <button type="button" onClick={() => onEdit?.(connection)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-primary border border-primary/20 rounded-lg hover:bg-primary-secondary transition-colors">
                        <Settings size={12} /> Configure
                    </button>
                    <button type="button" onClick={handleDelete} disabled={deleting}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-critical border border-critical/20 rounded-lg hover:bg-critical-secondary transition-colors disabled:opacity-50 ml-auto">
                        <Trash2 size={12} /> Disconnect
                    </button>
                </>}
            </div>
        </div>
    );
}

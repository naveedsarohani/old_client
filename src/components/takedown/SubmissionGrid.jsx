import Table from '../common/Table';
import CaseStatusBadge from './CaseStatusBadge';
import { TIER_LABEL, groupSubmissionsByTier, formatDuration } from '../../utils/takedown';

// Per-tier breakdown of all outbound submissions for a case.
// Each tier renders its own table so the dispatch fan-out is obvious.
const SubmissionGrid = ({ submissions = [] }) => {
    if (!submissions.length) {
        return (
            <div className="text-[12px] text-info border border-dashed border-gray-300 rounded p-6 text-center">
                No submissions yet.
            </div>
        );
    }

    const grouped = groupSubmissionsByTier(submissions);

    return (
        <div className="space-y-4">
            {grouped.map(([tier, subs]) => (
                <div key={tier} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                    <div className="px-4 py-2 border-b border-gray-100 text-[12px] font-medium text-gray-700 bg-gray-50">
                        {TIER_LABEL[tier] ?? tier}
                    </div>
                    <Table
                        header={['Provider', 'Status', 'Ticket', 'Time to ack', 'Time to resolve', 'Attempts']}
                        maxHeight={null}
                    >
                        {subs.map((s) => (
                            <tr key={s.id}>
                                <td className="font-mono text-[11px]">
                                    {s.provider_id}
                                    {s.was_escalated && (
                                        <span className="ml-1 text-medium text-[9px] uppercase tracking-wide">esc</span>
                                    )}
                                </td>
                                <td>
                                    <CaseStatusBadge status={s.status} kind="submission" />
                                </td>
                                <td className="text-[11px] font-mono text-info">
                                    {s.external_ticket_id || '—'}
                                </td>
                                <td className="text-[11px]">{formatDuration(s.time_to_ack_seconds)}</td>
                                <td className="text-[11px]">{formatDuration(s.time_to_resolve_seconds)}</td>
                                <td className="text-[11px]">{s.attempt_count}</td>
                            </tr>
                        ))}
                    </Table>
                </div>
            ))}
        </div>
    );
};

export default SubmissionGrid;

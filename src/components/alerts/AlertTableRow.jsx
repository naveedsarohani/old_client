import { MoreHorizontal } from 'lucide-react';
import { formatDate, formatImpact, relativeTime } from '../../lib/format';
import { ModuleLabel } from '../../lib/AlertingEnums';
import SeverityBadge from './SeverityBadge';
import StatusBadge from './StatusBadge';

export default function AlertTableRow({ alert, isSelected, onSelect, onClick, onActionMenu }) {
    const font = { fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

    const handleRowClick = (e) => {
        if (e.target.closest('[data-no-row-click]')) return;
        onClick?.(alert.id);
    };

    return (
        <tr onClick={handleRowClick} className="tr-hover cursor-pointer">
            <td className="py-3 px-3" data-no-row-click>
                <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onSelect?.(alert.id)}
                    className="w-[15px] h-[15px] rounded border border-gray-200 cursor-pointer"
                    aria-label={`Select ${alert.title}`}
                />
            </td>
            <td className="py-3 px-3">
                <SeverityBadge severity={alert.severity} />
            </td>
            <td className="py-3 px-3 text-xs text-[#40407B] font-medium" style={font}>
                {ModuleLabel[alert.module] ?? alert.module}
            </td>
            <td className="py-3 px-3 text-xs" style={font}>
                <div className="font-semibold text-gray-800">{alert.title}</div>
                {alert.finding_key && (
                    <div className="text-[10px] text-gray-400 font-mono mt-0.5">{alert.finding_key}</div>
                )}
            </td>
            <td className="py-3 px-3 text-xs text-gray-600 max-w-[160px] truncate" style={font}>
                {alert.affected_asset || '—'}
            </td>
            <td className="py-3 px-3 text-xs text-gray-500" style={font}>
                {formatDate(alert.first_seen_at)}
            </td>
            <td className="py-3 px-3 text-xs" style={font}
                title={alert.sla_breach_at ? relativeTime(alert.sla_breach_at) : ''}>
                {alert.sla_breach_at ? (
                    <span className={alert.sla_state === 'breached' ? 'text-critical font-semibold' : 'text-gray-600'}>
                        {formatDate(alert.sla_breach_at)}
                    </span>
                ) : '—'}
            </td>
            <td className="py-3 px-3 text-xs text-gray-500" style={font}>
                {alert.assigned_to_user_id || alert.assigned_team || 'Unassigned'}
            </td>
            <td className="py-3 px-3 text-xs font-semibold text-gray-700" style={font}>
                {formatImpact(alert.final_score)}
            </td>
            <td className="py-3 px-3">
                <StatusBadge status={alert.status} />
            </td>
            <td className="py-3 px-3" data-no-row-click>
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onActionMenu?.(alert, e); }}
                    className="p-1.5 rounded hover:bg-primary-secondary text-primary transition-colors"
                    aria-label="Alert actions"
                >
                    <MoreHorizontal size={15} />
                </button>
            </td>
        </tr>
    );
}

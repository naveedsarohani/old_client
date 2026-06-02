import { CheckCircle, AlertCircle, XCircle, ChevronRight } from 'lucide-react';
import Badge from './Badge';

const StatusRow = ({ label, ok, warn, onClick, statusTextOverride }) => {
    const Icon = ok ? CheckCircle : warn ? AlertCircle : XCircle;
    const colorClass = ok ? 'text-success' : warn ? 'text-medium' : 'text-critical';
    const statusText = statusTextOverride || (ok ? 'Protected' : warn ? 'Needs Attention' : 'Urgent');
    const badgeType = ok ? 'safe' : warn ? 'medium' : 'critical';

    return (
        <div
            className={`flex items-center justify-between py-1.5 px-3 rounded-lg hover:bg-info-secondary transition-colors ${onClick ? 'cursor-pointer' : ''}`}
            onClick={onClick}
        >
            <div className="flex items-center gap-2">
                <Icon size={14} className={colorClass} />
                <span className="text-xs font-semibold text-guardian-navy">{label}</span>
            </div>
            <div className="flex items-center gap-1">
                <Badge label={statusText} className={badgeType} />
                {onClick && <ChevronRight size={12} className="text-gray-400 shrink-0" />}
            </div>
        </div>
    );
};

export default StatusRow;

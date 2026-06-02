import { AlertStatusLabel } from '../../lib/AlertingEnums';
import { statusDotClass, statusTextClass } from '../../lib/format';

export default function StatusBadge({ status }) {
    if (!status) return null;
    return (
        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusTextClass(status)}`}
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
            <span className={`w-1.5 h-1.5 rounded-full ${statusDotClass(status)}`} />
            {AlertStatusLabel[status] ?? status}
        </span>
    );
}

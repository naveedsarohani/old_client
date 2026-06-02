// Uses existing Badge — no new colors.
import Badge from '../common/Badge';
export default function SeverityBadge({ severity }) {
    if (!severity) return null;
    return <Badge label={severity} className={severity} />;
}

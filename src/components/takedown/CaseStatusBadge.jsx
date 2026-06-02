import Badge from '../common/Badge';
import {
    CASE_STATUS_LABELS,
    CASE_STATUS_BADGE_CLASS,
    SUBMISSION_STATUS_BADGE_CLASS,
} from '../../utils/takedown';

// Renders either a case status or a submission status using the shared
// Badge component so severity tokens (bg-critical / text-medium / …)
// stay consistent with the rest of the dashboard.
const CaseStatusBadge = ({ status, kind = 'case' }) => {
    if (!status) return null;
    const className = kind === 'submission'
        ? (SUBMISSION_STATUS_BADGE_CLASS[status] || 'info')
        : (CASE_STATUS_BADGE_CLASS[status] || 'info');
    const label = kind === 'case'
        ? (CASE_STATUS_LABELS[status] || status)
        : status;
    return <Badge label={label} className={className} />;
};

export default CaseStatusBadge;

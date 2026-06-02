import { Link } from 'react-router-dom';
import Table from '../common/Table';
import Badge from '../common/Badge';
import CaseStatusBadge from './CaseStatusBadge';
import SlaIndicator from './SlaIndicator';
import { formatDate } from '../../utils/helpers';

const CasesTable = ({ cases = [], emptyMessage = 'No cases yet.' }) => {
    return (
        <Table
            header={['Case', 'Brand / URL', 'Severity', 'Status', 'SLA', 'Opened']}
            maxHeight={null}
            emptyMessage={emptyMessage}
        >
            {cases.map((c) => (
                <tr key={c.id} className="tr-hover">
                    <td className="font-mono text-[11px]">
                        <Link to={`/takedowns/${c.id}`} className="text-primary hover:underline">
                            {c.id}
                        </Link>
                    </td>
                    <td>
                        <div className="text-[13px] font-medium text-gray-800">
                            {c.protected_brand || '—'}
                        </div>
                        <div className="text-[11px] text-info truncate max-w-md">
                            {c.targets?.[0]?.url || ''}
                        </div>
                    </td>
                    <td><Badge label={c.severity} className={c.severity} /></td>
                    <td><CaseStatusBadge status={c.status} /></td>
                    <td className="text-[12px]"><SlaIndicator slaAt={c.sla_due_at} /></td>
                    <td className="text-[11px] text-info">{formatDate(c.created_at)}</td>
                </tr>
            ))}
        </Table>
    );
};

export default CasesTable;

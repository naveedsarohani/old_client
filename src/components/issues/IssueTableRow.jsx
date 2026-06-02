import SeverityBadge from './SeverityBadge';
import StatusBadge from './StatusBadge';
import EyeIcon from '../icons/EyeIcon';
import { formatImpact } from '../../pages/IssuesFormatters';

const IssueTableRow = ({ issue, isSelected, onSelect, onClick }) => {
  return (
    <tr 
      className="border-b border-[#E7E7F9] hover:bg-[#F4F5FB] cursor-pointer transition-colors"
      onClick={() => onClick(issue.id)}
    >
      <td className="py-4 px-3">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => {
            e.stopPropagation();
            onSelect(issue.id);
          }}
          onClick={(e) => e.stopPropagation()}
          className="w-[15px] h-[15px] rounded-[3px] border border-[#E1E1F2] cursor-pointer"
        />
      </td>
      <td className="py-4 px-3">
        <SeverityBadge severity={issue.severity} />
      </td>
      <td className="py-4 px-3 text-xs font-medium text-[#A5A6D0]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        {issue.category}
      </td>
      <td className="py-4 px-3 text-xs font-medium text-[#A5A6D0]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        {issue.title}
      </td>
      <td className="py-4 px-3 text-xs font-medium text-[#A5A6D0]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        {issue.asset}
      </td>
      <td className="py-4 px-3 text-xs font-medium text-[#A5A6D0]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        {issue.source}
      </td>
      <td className="py-4 px-3 text-xs font-medium text-[#A5A6D0]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        {issue.discovered}
      </td>
      <td className="py-4 px-3 text-xs font-medium text-[#A5A6D0]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        {issue.slaDue}
      </td>
      <td className="py-4 px-3 text-xs font-medium text-[#A5A6D0]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        {issue.owner}
      </td>
      <td className="py-4 px-3 text-xs font-medium text-[#A5A6D0]" style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        {formatImpact(issue.impact)}
      </td>
      <td className="py-4 px-3">
        <StatusBadge status={issue.status} />
      </td>
      <td className="py-4 px-3">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClick(issue.id);
          }}
          className="hover:bg-gray-100 p-1 rounded transition-colors"
        >
          <EyeIcon size={18} color="#A5A6D0" />
        </button>
      </td>
    </tr>
  );
};

export default IssueTableRow;

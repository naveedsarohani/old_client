import { IssueStatus } from '../../pages/IssuesEnums';

const StatusBadge = ({ status }) => {
  const getStyles = () => {
    switch (status) {
      case IssueStatus.Open:
        return 'text-[#EF3737]';
      case IssueStatus.Ignored:
        return 'text-[#FFBE0C]';
      case IssueStatus.Resolved:
        return 'bg-gradient-to-br from-[#00BC8B] to-[#00BC56] text-transparent bg-clip-text';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <span
      className={`text-xs font-medium ${getStyles()}`}
      style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
    >
      {status}
    </span>
  );
};

export default StatusBadge;
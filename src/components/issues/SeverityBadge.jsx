import { IssueSeverity } from '../../pages/IssuesEnums';

const SeverityBadge = ({ severity }) => {
  const getStyles = () => {
    switch (severity) {
      case IssueSeverity.Critical:
        return 'bg-[#FEE2E2] text-[#EF3737] px-3 py-1 rounded-full';
      case IssueSeverity.High:
        return 'bg-[#FEF3C7] text-[#FA5607] px-3 py-1 rounded-full';
      case IssueSeverity.Medium:
        return 'bg-[#FEF9C3] text-[#FA9E15] px-3 py-1 rounded-full';
      case IssueSeverity.Low:
        return 'bg-[#D1FAE5] text-[#00BC8B] px-3 py-1 rounded-full';
      default:
        return 'bg-gray-100 text-gray-600 px-3 py-1 rounded-full';
    }
  };

  return (
    <span
      className={`text-[10px] font-normal capitalize inline-block ${getStyles()}`}
      style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
    >
      {severity}
    </span>
  );
};

export default SeverityBadge;

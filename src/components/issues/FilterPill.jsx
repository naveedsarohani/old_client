import { IssueSeverity } from '../../pages/IssuesEnums';

const FilterPill = ({ severity, active, onClick }) => {
  const getStyles = () => {
    const baseStyles = 'px-3 py-1 rounded-full text-[10px] font-normal capitalize cursor-pointer transition-all';
    
    switch (severity) {
      case IssueSeverity.Critical:
        return `${baseStyles} ${active ? 'bg-gradient-to-br from-[#EF3737] to-[#EF3737] text-white' : 'border border-[#EF3737] bg-gradient-to-br from-[#EF3737] to-[#EF3737] text-transparent bg-clip-text'}`;
      case IssueSeverity.High:
        return `${baseStyles} ${active ? 'bg-[#FA5607] text-white' : 'border border-[#FA5607] text-[#FA5607]'}`;
      case IssueSeverity.Medium:
        return `${baseStyles} ${active ? 'bg-gradient-to-br from-[#FA9E15] to-[#FFB800] text-white' : 'border border-[#FA9E15] bg-gradient-to-br from-[#FA9E15] to-[#FFB800] text-transparent bg-clip-text'}`;
      case IssueSeverity.Low:
        return `${baseStyles} ${active ? 'bg-gradient-to-br from-[#00BC8B] to-[#00BC56] text-white' : 'border border-[#00BC8B] bg-gradient-to-br from-[#00BC8B] to-[#00BC56] text-transparent bg-clip-text'}`;
      default:
        return baseStyles;
    }
  };

  return (
    <button
      onClick={onClick}
      className={getStyles()}
      style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
    >
      {severity}
    </button>
  );
};

export default FilterPill;

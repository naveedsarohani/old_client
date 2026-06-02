const ActionButton = ({ icon, label, onClick, colorClass = "border-primary" }) => {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 border-2 ${colorClass} rounded-lg hover:opacity-80 transition-opacity bg-white`}
    >
      {icon && <img src={icon} alt={label} className="w-6 h-6" />}
      <span 
        className="text-xs font-medium text-[#40407B]"
        style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
      >
        {label}
      </span>
    </button>
  );
};

export default ActionButton;

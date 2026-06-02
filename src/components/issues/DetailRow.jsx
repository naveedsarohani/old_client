const DetailRow = ({ label, children }) => {
  return (
    <div className="grid grid-cols-2 border-b border-[#E1E1F2] last:border-b-0">
      <div className="py-4 px-6 border-r border-[#E1E1F2]">
        <span 
          className="text-base font-medium text-[#A5A6D0]"
          style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}
        >
          {label}
        </span>
      </div>
      <div className="py-4 px-6">
        {children}
      </div>
    </div>
  );
};

export default DetailRow;

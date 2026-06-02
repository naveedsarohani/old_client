import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ChevronDown } from 'lucide-react';

const PaginationControls = ({ currentPage, totalPages, onPageChange }) => {
  const getPageNumbers = () => {
    const pages = [];

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage, '...', totalPages);
      }
    }

    return pages;
  };

  return (
    <div className="flex items-center justify-between mt-6">
      {/* Left side - Page buttons */}
      <div className="flex items-center gap-[5px]">
        <button
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          className="w-8 h-8 flex items-center justify-center text-[#6B7280] hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronsLeft size={16} />
        </button>
        <button
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="w-8 h-8 flex items-center justify-center text-[#6B7280] hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={16} />
        </button>

        {getPageNumbers().map((page, idx) => (
          typeof page === 'number' ? (
            <button
              key={idx}
              onClick={() => onPageChange(page)}
              className={`min-w-[32px] h-8 px-2 flex items-center justify-center rounded text-[13px] font-semibold transition-colors ${
                currentPage === page
                  ? 'bg-primary text-white'
                  : 'text-[#6B7280] hover:bg-gray-100'
              }`}
            >
              {page}
            </button>
          ) : (
            <span
              key={idx}
              className="min-w-[32px] h-8 px-2 flex items-center justify-center text-[13px] font-semibold text-[#6B7280]"
            >
              {page}
            </span>
          )
        ))}

        <button
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="w-8 h-8 flex items-center justify-center text-[#6B7280] hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronRight size={16} />
        </button>
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
          className="w-8 h-8 flex items-center justify-center text-[#6B7280] hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronsRight size={16} />
        </button>
      </div>

      {/* Right side - Page selector */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-[#6B7280]">
          Page
        </span>
        <div className="relative">
          <select
            value={currentPage}
            onChange={(e) => onPageChange(Number(e.target.value))}
            className="appearance-none border border-[#DDDDDD] rounded-lg px-3 py-1.5 pr-8 text-sm font-semibold text-[#6B7280] cursor-pointer focus:outline-none focus:border-primary"
          >
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <option key={page} value={page}>
                {page}
              </option>
            ))}
          </select>
          <ChevronDown
            size={10}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none"
          />
        </div>
        <span className="text-sm font-semibold text-[#6B7280]">
          of {totalPages}
        </span>
      </div>
    </div>
  );
};

export default PaginationControls;

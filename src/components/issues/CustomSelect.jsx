import { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

const CustomSelect = ({ value, onChange, options, placeholder, type }) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (selectRef.current && !selectRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getOptionColor = (option) => {
    if (type === 'severity') {
      switch (option.toLowerCase()) {
        case 'critical':
          return 'text-[#EF3737]';
        case 'high':
          return 'text-[#FA5607]';
        case 'medium':
          return 'text-[#FA9E15]';
        case 'low':
          return 'text-[#00BC8B]';
        default:
          return 'text-[#A5A6D0]';
      }
    } else if (type === 'status') {
      switch (option.toLowerCase()) {
        case 'open':
          return 'text-[#EF3737]';
        case 'ignored':
          return 'text-[#FFBE0C]';
        case 'resolved':
          return 'text-[#00BC8B]';
        case 'pending':
          return 'text-[#FA9E15]';
        default:
          return 'text-[#A5A6D0]';
      }
    } else if (type === 'owner') {
      return 'text-[#A5A6D0]';
    }
    return 'text-[#A5A6D0]';
  };

  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className="relative" ref={selectRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="appearance-none border border-[#A5A6D0] rounded-md px-3 py-1.5 pr-8 text-sm bg-white cursor-pointer focus:outline-none focus:border-primary shadow-sm w-full text-left"
        style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: 400 }}
      >
        <span className={selectedOption ? getOptionColor(selectedOption.label) : 'text-[#7A7AC9]'}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown 
          size={10} 
          className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7A7AC9] pointer-events-none"
        />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-[#E1E1F2] rounded-md shadow-lg max-h-60 overflow-auto">
          {options.map((option) => (
            <div
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`px-3 py-2 cursor-pointer hover:bg-gray-50 text-sm ${getOptionColor(option.label)}`}
              style={{ fontFamily: "'Roobert', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontWeight: 500 }}
            >
              {option.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomSelect;

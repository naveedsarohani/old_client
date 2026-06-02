import { useState } from 'react';
import { ChevronDown, Code2 } from 'lucide-react';

const CollapsibleTechDetail = ({ label = 'Technical Details', children, defaultOpen = false }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="mt-3">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-3 w-full text-left px-4 py-3 rounded-lg bg-info-secondary hover:bg-gray-100 border border-info/10 hover:border-gray-200 transition-all duration-200 cursor-pointer group"
            >
                <Code2 size={16} className="text-primary shrink-0" />
                <span className="text-[13px] font-semibold text-primary flex-1">{label}</span>
                <ChevronDown
                    size={18}
                    className={`text-info group-hover:text-gray-600 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>

            <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-[2000px] opacity-100 mt-2' : 'max-h-0 opacity-0'}`}
            >
                {children}
            </div>
        </div>
    );
};

export default CollapsibleTechDetail;

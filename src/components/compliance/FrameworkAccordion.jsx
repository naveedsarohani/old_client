import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FrameworkAccordion = ({ frameworks, controls, renderControl, renderEmpty }) => {
    const [openFrameworks, setOpenFrameworks] = useState(() => {
        if (!frameworks || frameworks.length === 0) return new Set();
        return new Set([frameworks[0].name]);
    });

    const toggle = (name) => {
        setOpenFrameworks((prev) => {
            const next = new Set(prev);
            if (next.has(name)) next.delete(name);
            else next.add(name);
            return next;
        });
    };

    if (!frameworks || frameworks.length === 0) return null;

    return (
        <div className="space-y-2 mt-3">
            {frameworks.map((fw) => {
                const isOpen = openFrameworks.has(fw.name);
                const fwControls = controls.filter((c) => c.rawControl?.frameworkName === fw.name);
                const failedCount = fwControls.filter((c) => c.status === 'Failed').length;

                return (
                    <div key={fw.name} className="rounded-lg border border-gray-100 overflow-hidden">
                        <button
                            onClick={() => toggle(fw.name)}
                            className="flex items-center justify-between w-full px-3 py-2.5 bg-primary-secondary hover:bg-primary/15 border border-primary/10 hover:border-primary/20 transition-all duration-200 cursor-pointer text-left"
                        >
                            <span className="text-[13px] font-semibold text-primary">{fw.name}</span>
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-medium text-gray-500">
                                    {fw.total} Controls | {failedCount} Failed
                                </span>
                                <ChevronDown
                                    size={16}
                                    className={`text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                                />
                            </div>
                        </button>

                        <div
                            className={`overflow-hidden transition-all duration-300 ease-in-out ${
                                isOpen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'
                            }`}
                        >
                            <div className="p-2 max-h-[400px] overflow-y-auto overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600 pb-4">
                                {fwControls.length > 0 ? (
                                    <div className="space-y-1.5">
                                        {fwControls.map((c, i) => renderControl(c, i))}
                                    </div>
                                ) : (
                                    renderEmpty?.(fw) ?? null
                                )}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default FrameworkAccordion;

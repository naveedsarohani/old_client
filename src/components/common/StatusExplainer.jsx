import { useState } from 'react';
import { MessageCircle, AlertCircle, ArrowRight, Zap, ChevronDown } from 'lucide-react';

/**
 * StatusExplainer — plain-language breakdown of a security finding.
 * Props:
 *   status   — one-line summary ("SPF not found")
 *   impact   — what could go wrong if left unaddressed
 *   nextStep — the recommended fix / first action to take
 *   urgent   — if true, highlights the nextStep as a "Fix Now" call-to-action
 */
const StatusExplainer = ({ status, impact, nextStep, urgent = false }) => {
    const [isOpen, setIsOpen] = useState(false);

    if (!status && !impact && !nextStep) return null;

    return (
        <div className={`rounded-xl overflow-hidden mb-4 border transition-colors duration-300 ${isOpen ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-100 hover:border-gray-200'}`}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative w-full text-left p-4 cursor-pointer group outline-none border-none bg-transparent hover:bg-gray-100/50 transition-colors block"
                title={isOpen ? "Hide details" : "View detailed explanation"}
            >
                <div className="absolute left-4 top-4 mt-0.5">
                    {urgent ? (
                        <Zap size={16} className="text-critical" />
                    ) : (
                        <MessageCircle size={16} className="text-primary" />
                    )}
                </div>

                <div className="absolute right-3 top-3 flex items-center justify-center p-1.5 rounded-lg text-gray-400 group-hover:text-gray-800 group-hover:bg-gray-200/50 transition-all">
                    <ChevronDown size={18} className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                </div>

                <div className="ml-0">
                    {status && (
                        <p className={`ml-7 text-[13px] font-semibold leading-relaxed m-0 pr-8 ${urgent ? 'text-critical' : 'text-gray-900'}`}>
                            {status}
                        </p>
                    )}

                    {nextStep && (
                        <div className={`mt-1.5 flex items-start gap-1.5 ${urgent ? 'text-critical/90' : 'text-success'}`}>
                            <div className="shrink-0 mt-[2px]">
                                {urgent ? <Zap size={13} /> : <ArrowRight size={13} />}
                            </div>
                            <p className="text-[13px] m-0 leading-relaxed font-semibold">
                                {urgent ? 'Fix Now: ' : 'Next Step: '}
                                <span className="font-normal text-gray-700">{nextStep}</span>
                            </p>
                        </div>
                    )}
                </div>
            </button>

            <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
            >
                <div className="overflow-hidden">
                    <div className="">
                        {impact && (
                            <div className="bg-primary-secondary p-4">
                                <div className="flex items-center gap-2 mb-2.5">
                                    <AlertCircle size={15} className="text-primary" />
                                    <p className="text-[11px] font-bold text-primary m-0 uppercase tracking-wider">Impact Analysis</p>
                                </div>
                                <p className="text-[13px] text-gray-700 leading-relaxed m-0">
                                    {impact}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StatusExplainer;


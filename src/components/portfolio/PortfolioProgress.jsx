import { Loader2, Activity } from 'lucide-react';

export default function PortfolioProgress({ orchestration, currentDomain }) {
    if (!orchestration.running) return null;

    const progress = orchestration.total > 0
        ? ((orchestration.currentIndex + 1) / orchestration.total) * 100
        : 0;

    return (
        <div className="rounded-lg border overflow-hidden flex bg-primary-secondary border-primary/25">
            <div className="flex items-start gap-3 px-4 py-3.5 flex-1 min-w-0">
                <div className="p-1.5 rounded-lg shrink-0 mt-0.5 bg-primary-secondary border border-primary/25">
                    <Activity size={16} className="text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold uppercase tracking-wide mb-0.5 text-primary">
                        Scan in Progress
                    </p>
                    <p className="text-[13px] text-guardian-navy font-medium leading-relaxed m-0">
                        Processing {orchestration.currentIndex + 1} of {orchestration.total} domains
                        {currentDomain && (
                            <span className="text-primary"> — {currentDomain.domain}</span>
                        )}
                    </p>
                    <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-primary rounded-full transition-all duration-500"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            </div>
            <div className="shrink-0 self-start mt-3.5 mr-3">
                <Loader2 size={16} className="animate-spin text-primary" />
            </div>
        </div>
    );
}

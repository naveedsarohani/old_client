import { Activity, AlertTriangle, Loader2 } from 'lucide-react';

const SCAN_STEPS = ['Submitted', 'Shodan lookup', 'Port scanning', 'Analysis'];

function getActiveStep(rawData) {
    if (!rawData) return 0;
    const { status, shodan_done_at, completed_at } = rawData.raw_result || {};
    if (completed_at) return 3;
    if (status === 'running' && shodan_done_at) return 2;
    if (status === 'running') return 1;
    return 0;
}

function NetworkScanStatus({ scanStatus, rawData, polling }) {
    if (!scanStatus || scanStatus === 'completed') return null;

    const isFailed   = scanStatus === 'failed';
    const activeStep = getActiveStep(rawData);

    return (
        <div className={`flex items-center gap-3 p-3 rounded-xl border mb-4 ${
            isFailed ? 'bg-critical-secondary border-critical/20' : 'bg-primary/5 border-primary/20'
        }`}>
            <div className={`p-2 rounded-lg shrink-0 ${isFailed ? 'bg-critical-secondary' : 'bg-primary/10'}`}>
                {isFailed
                    ? <AlertTriangle size={16} className="text-critical" />
                    : polling
                        ? <Loader2 size={16} className="text-primary animate-spin" />
                        : <Activity size={16} className="text-primary animate-pulse" />
                }
            </div>

            <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold text-gray-800">
                    {isFailed ? 'Scan encountered an error' : 'Network scan in progress'}
                </div>
                <div className="text-[11px] text-gray-500 mt-0.5">
                    {isFailed
                        ? 'Partial results from Shodan are displayed below.'
                        : 'Partial results shown — page updates automatically as scanning progresses.'}
                </div>
            </div>

            {!isFailed && (
                <div className="hidden md:flex items-center gap-1 shrink-0">
                    {SCAN_STEPS.map((step, i) => (
                        <div key={step} className="flex items-center gap-1">
                            <div
                                className={`flex items-center justify-center w-5 h-5 rounded-full text-[9px] font-bold border transition-colors ${
                                    i <= activeStep
                                        ? 'bg-primary text-white border-primary'
                                        : 'bg-white text-gray-400 border-gray-200'
                                }`}
                                title={step}
                            >
                                {i + 1}
                            </div>
                            {i < SCAN_STEPS.length - 1 && (
                                <div className={`w-4 h-px transition-colors ${i < activeStep ? 'bg-primary' : 'bg-gray-200'}`} />
                            )}
                        </div>
                    ))}
                </div>
            )}

            {polling && !isFailed && (
                <span className="hidden sm:block text-[10px] text-primary font-semibold animate-pulse shrink-0">
                    Updating…
                </span>
            )}
        </div>
    );
}

export default NetworkScanStatus;

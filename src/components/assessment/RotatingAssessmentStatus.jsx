import { useEffect, useRef, useState, useMemo } from 'react';
import { Shield, Mail, Code, Globe, Clipboard, Cloud, Activity } from 'lucide-react';

/**
 * RotatingAssessmentStatus
 *
 * Replaces the static "Processing domain X of Y" text with a contextual,
 * module-aware rotating message. The active module comes from the
 * assessment slice — `phase` is the human-readable label the slice sets
 * to the current module before each orchestrator call.
 *
 * Each module has its own pool of contextual messages. The active pool
 * is cycled through with a 2.4-second cadence so users see the platform
 * "thinking" through the steps of the current scan rather than a static
 * label. When the orchestrator moves to the next module, the pool is
 * swapped and the cycle resets.
 *
 * Props
 *   phase            — current module label from state.assessment.phase
 *   currentDomain    — number (1-indexed) of the domain currently being scanned
 *   totalDomains     — total domains in the run
 *   domainLabel      — optional hostname being scanned (rendered as eyebrow)
 *   isComplete       — when true, suppresses rotation and shows "All checks complete"
 */

const MODULE_MESSAGES = {
    'Brand Protection': [
        { icon: Shield, msg: 'Scanning typo-squatted lookalike domains…' },
        { icon: Shield, msg: 'Checking dark-web breach exposure…' },
        { icon: Shield, msg: 'Analyzing domain abuse intelligence…' },
        { icon: Shield, msg: 'Running WHOIS registrar intelligence…' },
        { icon: Shield, msg: 'Generating TLD-variation watch list…' },
    ],
    'Domain Security': [
        { icon: Mail, msg: 'Validating SPF authentication record…' },
        { icon: Mail, msg: 'Checking DKIM key integrity…' },
        { icon: Mail, msg: 'Inspecting DMARC enforcement policy…' },
        { icon: Mail, msg: 'Verifying MTA-STS / TLS-RPT posture…' },
        { icon: Mail, msg: 'Probing SSL/TLS certificate health…' },
        { icon: Mail, msg: 'Resolving MX records & mail provider…' },
    ],
    'Application Security': [
        { icon: Code, msg: 'Discovering live subdomains…' },
        { icon: Code, msg: 'Analyzing security response headers…' },
        { icon: Code, msg: 'Detecting fingerprintable web technologies…' },
        { icon: Code, msg: 'Running CVE correlation across detected stack…' },
        { icon: Code, msg: 'Verifying Subresource Integrity (SRI)…' },
        { icon: Code, msg: 'Crawling content surfaces for exposed assets…' },
    ],
    'Network Security': [
        { icon: Globe, msg: 'Initiating infrastructure port scan…' },
        { icon: Globe, msg: 'Enumerating exposed network services…' },
        { icon: Globe, msg: 'Correlating live hosts to known CVEs…' },
        { icon: Globe, msg: 'Fingerprinting outdated service banners…' },
        { icon: Globe, msg: 'Mapping legacy protocol exposure…' },
        { icon: Globe, msg: 'Assembling network attack-surface map…' },
    ],
    'Compliance': [
        { icon: Clipboard, msg: 'Mapping findings to PCI-DSS controls…' },
        { icon: Clipboard, msg: 'Cross-referencing ISO 27001 obligations…' },
        { icon: Clipboard, msg: 'Evaluating SOC 2 trust criteria…' },
        { icon: Clipboard, msg: 'Aligning to NIST CSF 2.0…' },
        { icon: Clipboard, msg: 'Tallying CIS v8 control gaps…' },
    ],
    'Cloud Security': [
        { icon: Cloud, msg: 'Probing connected cloud accounts…' },
        { icon: Cloud, msg: 'Auditing IAM permission surface…' },
        { icon: Cloud, msg: 'Detecting misconfigured storage buckets…' },
        { icon: Cloud, msg: 'Inspecting network security groups…' },
        { icon: Cloud, msg: 'Correlating cloud findings to CSPM controls…' },
    ],
};

const FALLBACK_POOL = [
    { icon: Activity, msg: 'Coordinating orchestrator pipeline…' },
    { icon: Activity, msg: 'Persisting scan results to your secure tenant…' },
    { icon: Activity, msg: 'Refreshing scoring engine inputs…' },
];

const ROTATION_INTERVAL_MS = 2400;

const RotatingAssessmentStatus = ({
    phase,
    currentDomain,
    totalDomains,
    domainLabel,
    isComplete = false,
}) => {
    const pool = useMemo(() => {
        if (!phase) return FALLBACK_POOL;
        return MODULE_MESSAGES[phase] ?? FALLBACK_POOL;
    }, [phase]);

    const [idx, setIdx] = useState(0);
    // Track the most recent (phase, currentDomain) so we can reset the
    // cycle on transitions WITHOUT a separate setState-in-effect (which
    // the project's lint config rejects). The interval-effect reads the
    // ref each tick and falls back to 0 when the key changes.
    const cycleKey = `${phase ?? ''}|${currentDomain ?? ''}`;
    const cycleKeyRef = useRef(cycleKey);

    // Cycle through the active pool while the assessment is running.
    // On transition (phase or currentDomain change), the next tick reads
    // the stale cycleKey from the ref and resets the index to 0.
    useEffect(() => {
        if (isComplete) return;
        if (pool.length <= 1) return;
        const t = setInterval(() => {
            setIdx((prev) => {
                if (cycleKeyRef.current !== cycleKey) {
                    cycleKeyRef.current = cycleKey;
                    return 0;
                }
                return (prev + 1) % pool.length;
            });
        }, ROTATION_INTERVAL_MS);
        return () => clearInterval(t);
    }, [pool, isComplete, cycleKey]);

    const current = isComplete
        ? { icon: Activity, msg: 'All checks complete — finalizing results…' }
        : pool[idx] ?? pool[0];

    const Icon = current.icon;

    return (
        <div className="flex items-start gap-3" aria-live="polite" aria-atomic="true">
            <div className="mt-0.5 w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                <Icon size={16} />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                        {phase || 'Coordinating'}
                    </span>
                    {totalDomains > 0 && (
                        <span className="text-[10px] font-semibold text-gray-400">
                            · Domain {currentDomain} of {totalDomains}
                        </span>
                    )}
                    {domainLabel && (
                        <span className="text-[10px] font-mono text-gray-400 truncate max-w-[200px]">
                            · {domainLabel}
                        </span>
                    )}
                </div>
                {/* Crossfade key on the message text so the swap animates */}
                <p
                    key={`${phase}:${idx}`}
                    className="text-[13px] font-medium text-guardian-navy leading-relaxed mt-0.5 transition-opacity duration-300 animate-[fadeIn_300ms_ease-out]"
                >
                    {current.msg}
                </p>
            </div>
        </div>
    );
};

export default RotatingAssessmentStatus;

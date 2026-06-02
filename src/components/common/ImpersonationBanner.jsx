import { useEffect, useState, useCallback } from 'react';
import { ShieldAlert, X } from 'lucide-react';

/**
 * Persistent banner shown whenever an admin is impersonating the current
 * user. Mounted in MainLayout above the header; renders nothing unless
 * the impersonation hook reports an active session.
 *
 * Behaviour:
 *   - Visible only when `active` is true (driven by useImpersonationCheck).
 *   - Never dismissable. The "End session" button calls onEndSession,
 *     which hits the backend end endpoint and reloads the page.
 *   - Live countdown to JWT expiry so the user knows when the session
 *     will auto-terminate.
 */
export default function ImpersonationBanner({
    active,
    adminEmail,
    targetEmail,
    expiresAt,
    onEndSession,
}) {
    const [remaining, setRemaining] = useState(null);
    const [ending,    setEnding]    = useState(false);

    const computeRemaining = useCallback(() => {
        if (!expiresAt) return null;
        const ms = new Date(expiresAt).getTime() - Date.now();
        if (ms <= 0) return '00:00';
        const min = Math.floor(ms / 60000);
        const sec = Math.floor((ms % 60000) / 1000);
        return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    }, [expiresAt]);

    useEffect(() => {
        if (!active) return;
        setRemaining(computeRemaining());
        const t = setInterval(() => setRemaining(computeRemaining()), 1000);
        return () => clearInterval(t);
    }, [active, computeRemaining]);

    const handleEnd = async () => {
        if (ending) return;
        setEnding(true);
        try {
            await onEndSession();
            window.location.reload();
        } catch (e) {
            console.error('Failed to end impersonation:', e);
            setEnding(false);
        }
    };

    if (!active) return null;

    return (
        <div className="sticky top-0 z-[9999] bg-amber-500 text-amber-950 shadow-md">
            <div className="max-w-screen-2xl mx-auto px-4 py-2.5 flex items-center gap-3 text-sm">
                <ShieldAlert size={18} className="flex-shrink-0" />
                <div className="flex-1 min-w-0">
                    <strong className="font-semibold">Admin viewing as you</strong>{' '}
                    — <span className="font-mono">{adminEmail}</span>{' '}
                    is logged in as <span className="font-mono">{targetEmail}</span>.
                    Their actions are recorded under their identity, not yours.
                </div>
                {remaining && (
                    <div className="font-mono font-semibold text-xs px-2 py-0.5 bg-amber-600/30 rounded">
                        ends in {remaining}
                    </div>
                )}
                <button type="button" onClick={handleEnd} disabled={ending}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-900 text-amber-50 hover:bg-amber-950 disabled:opacity-50 rounded text-xs font-medium">
                    <X size={12} /> {ending ? 'Ending…' : 'End session'}
                </button>
            </div>
        </div>
    );
}

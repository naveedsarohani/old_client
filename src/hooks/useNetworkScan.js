import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    startNetworkScan,
    pollNetworkJob,
    selectNetworkByDomain,
} from '../features/networkSlice';

// Terminal statuses must match the TERMINAL Set in networkSlice.js
const TERMINAL = new Set(['completed', 'failed', 'error']);
function isTerminal(status) {
    return TERMINAL.has(status?.toLowerCase?.());
}

/**
 * Shared network-scan orchestration hook.
 *
 * Handles:
 *   1. POST /network-scan  (skip if already completed/failed)
 *   2. GET  /network-scan/{jobId} polling  (skip if cached or already terminal)
 *   3. Automatic cleanup of the interval on completion / unmount
 *   4. Guards against duplicate dispatches on StrictMode remounts
 *
 * Both NetworkSecurity.jsx and ResultsDashboard.jsx consume this hook so
 * the behaviour is identical and Redux remains the single source of truth.
 */
export function useNetworkScan(domainId) {
    const dispatch = useDispatch();
    const networkDomain = useSelector((state) => selectNetworkByDomain(state, domainId));

    const intervalRef = useRef(null);
    const hasInitiatedRef = useRef(false);

    // ── Step 1: Initiate scan ───────────────────────────────────────────────
    useEffect(() => {
        if (!domainId) return;
        if (isTerminal(networkDomain?.scanStatus) || networkDomain?.completed) return;
        if (hasInitiatedRef.current) return;

        hasInitiatedRef.current = true;
        dispatch(startNetworkScan(domainId));
    }, [dispatch, domainId, networkDomain?.scanStatus, networkDomain?.completed]);

    // ── Step 2: Poll until terminal ─────────────────────────────────────────
    useEffect(() => {
        // Always clear any existing interval before deciding what to do next
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }

        if (!domainId) return;
        if (!networkDomain?.jobId) return;

        // Cached or terminal — no polling needed
        if (networkDomain?.cached) return;
        if (isTerminal(networkDomain?.scanStatus) || networkDomain?.completed) return;

        intervalRef.current = setInterval(() => {
            dispatch(
                pollNetworkJob({
                    jobId: networkDomain.jobId,
                    domainId,
                })
            );
        }, 5000);

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        };
    }, [
        dispatch,
        domainId,
        networkDomain?.jobId,
        networkDomain?.scanStatus,
        networkDomain?.cached,
        networkDomain?.completed,
    ]);

    return networkDomain;
}

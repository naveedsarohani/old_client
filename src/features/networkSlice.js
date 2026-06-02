import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiRequest from "../utils/axiosInstance";
import { transformNetworkData } from "../utils/networkUtils";

const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

// ─── Minimal dev-fallback matching real API response shape ────────────────────
const MOCK_RAW = {
    target_ip: '0.0.0.0',
    domain: '',
    job_id: 'mock-job',
    status: 'completed',
    scan_strategy: 'verify_only',
    shodan_reported_ports: [80, 443],
    nmap_confirmed_open: [80, 443],
    stale_in_shodan: [],
    compliance_critical_open: [80, 443],
    service_details: [
        { name: 'http',  port: 80,  state: 'open', product: '', version: '', extrainfo: '', transport: 'tcp' },
        { name: 'https', port: 443, state: 'open', product: '', version: '', extrainfo: '', transport: 'tcp' },
    ],
    shodan_metadata: {
        org: 'Example Org', error: null, hostnames: [], known_vulns: [], last_update: null,
    },
    raw_result: {
        error: null, job_id: 'mock-job', result: null, status: 'completed',
        strategy: 'verify_only', target_ip: '0.0.0.0',
        started_at: null, completed_at: null, submitted_at: null, shodan_done_at: null,
    },
    source: false,
};

// ─── Terminal status guard ────────────────────────────────────────────────────
// Backend statuses: pending, running, completed, failed, error.
// 'error' is terminal — the job failed irrecoverably and should not
// be polled again.
const TERMINAL = new Set(['completed', 'failed', 'error']);

function isTerminal(status) {
    return TERMINAL.has(status?.toLowerCase?.());
}

// ─── Empty per-domain state (singleton so selector stays stable) ───────────
const EMPTY_DOMAIN_STATE = Object.freeze({
    loading:      false,
    polling:      false,
    scanStatus:   null,
    jobId:        null,
    error:        null,
    rawData:      null,
    data:         null,
    lastFetched:  null,
    completed:    false,
    cached:       false,
    pollFailures: 0,
});

const emptyDomainState = () => ({ ...EMPTY_DOMAIN_STATE });

const getDomainEntry = (state, domainId) => {
    if (!state.byDomainId[domainId]) {
        state.byDomainId[domainId] = emptyDomainState();
    }
    return state.byDomainId[domainId];
};

function applyRawData(domainState, rawData) {
    domainState.rawData    = rawData;
    domainState.lastFetched = Date.now();

    // Backend nests scan details under `scan` key (GET /network-scan/{jobId});
    // POST /network-scan returns the scan record directly.
    const scanData = rawData?.scan || rawData;
    // Use nullish coalescing so an empty string doesn't keep a stale value.
    domainState.jobId      = scanData?.job_id ?? domainState.jobId;
    domainState.scanStatus = scanData?.status ?? domainState.scanStatus;

    const transformed = transformNetworkData(rawData);
    if (transformed) {
        domainState.data = transformed;
    }
}

// Step 1 — POST to initiate scan, receive job_id + initial Shodan data
export const startNetworkScan = createAsyncThunk(
    'network/startScan',
    async (domainId, { rejectWithValue }) => {
        try {
            const res = await apiRequest.post('/network-scan', { domain_id: domainId }, API_CONFIG);
            return {
                domainId,
                data: res.data.data,
                cached: res.data.cached ?? false,
            };
        } catch (error) {
            return rejectWithValue({ domainId, error: error.message });
        }
    },
    {
        condition: (domainId, { getState }) => {
            if (!domainId) return false;
            const domainState = getState().network.byDomainId[domainId];
            // Skip if already loading for this domain
            if (domainState?.loading) return false;
            // Skip if already completed (cached or terminal)
            if (domainState?.completed) return false;
            // Skip if already in any terminal state (completed OR failed)
            if (isTerminal(domainState?.scanStatus)) return false;
            return true;
        },
    }
);

// Step 2 — GET to poll for updated scan result by job_id
export const pollNetworkJob = createAsyncThunk(
    'network/pollJob',
    async ({ jobId, domainId }, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get(`/network-scan/${jobId}`, API_CONFIG);
            return { domainId, data: res.data.data };
        } catch (error) {
            return rejectWithValue({ domainId, error: error.message });
        }
    },
    {
        condition: ({ jobId, domainId }, { getState }) => {
            if (!jobId || !domainId) return false;
            const domainState = getState().network.byDomainId[domainId];
            // Skip if already polling for this domain (prevent duplicate in-flight requests)
            if (domainState?.polling) return false;
            // Skip if already in terminal state
            if (isTerminal(domainState?.scanStatus)) return false;
            return true;
        },
    }
);

// Alias kept for any callers that imported fetchNetworkScan
export const fetchNetworkScan = startNetworkScan;

// ─────────────────────────────────────────────────────────────────────────────

const networkSlice = createSlice({
    name: 'network',
    initialState: {
        byDomainId: {},
    },
    reducers: {
        clearNetworkState: (state) => {
            state.byDomainId = {};
        },
        clearNetworkDomain: (state, action) => {
            const domainId = action.payload;
            if (domainId) {
                delete state.byDomainId[domainId];
            }
        },
    },
    extraReducers: (builder) => {
        builder
            // ── Start scan ────────────────────────────────────────────────────
            .addCase(startNetworkScan.pending, (state, action) => {
                const domainId = action.meta.arg;
                const entry = getDomainEntry(state, domainId);
                entry.loading = true;
                entry.error   = null;
                // Preserve existing scanStatus/jobId if already terminal — avoids
                // the dependency-array re-trigger that causes an infinite loop
                if (!isTerminal(entry.scanStatus)) {
                    entry.scanStatus = null;
                    entry.jobId      = null;
                }
            })
            .addCase(startNetworkScan.fulfilled, (state, action) => {
                const { domainId, data, cached } = action.payload;
                const entry = getDomainEntry(state, domainId);
                entry.cached = cached ?? false;
                applyRawData(entry, data);
                if (isTerminal(entry.scanStatus)) {
                    entry.loading      = false;
                    entry.completed    = true;
                    entry.polling      = false;
                    entry.pollFailures = 0;
                }
            })
            .addCase(startNetworkScan.rejected, (state, action) => {
                const domainId = action.payload?.domainId || action.meta.arg;
                const entry = getDomainEntry(state, domainId);
                entry.loading      = false;
                entry.error        = action.payload?.error || 'Scan failed';
                entry.scanStatus   = 'failed';
                entry.completed    = true;   // prevent further retries
                entry.pollFailures = 0;
                applyRawData(entry, MOCK_RAW);
            })

            // ── Poll job ──────────────────────────────────────────────────────
            .addCase(pollNetworkJob.pending, (state, action) => {
                const domainId = action.meta.arg?.domainId;
                if (domainId) {
                    const entry = getDomainEntry(state, domainId);
                    entry.polling = true;
                }
            })
            .addCase(pollNetworkJob.fulfilled, (state, action) => {
                const { domainId, data } = action.payload;
                const entry = getDomainEntry(state, domainId);
                entry.polling      = false;
                entry.pollFailures = 0;
                applyRawData(entry, data);
                if (isTerminal(entry.scanStatus)) {
                    entry.loading   = false;
                    entry.completed = true;
                }
            })
            .addCase(pollNetworkJob.rejected, (state, action) => {
                const domainId = action.meta.arg?.domainId;
                if (domainId) {
                    const entry = getDomainEntry(state, domainId);
                    entry.polling = false;
                    entry.pollFailures = (entry.pollFailures || 0) + 1;
                    // After 3 consecutive poll failures, give up and mark as failed
                    if (entry.pollFailures >= 3) {
                        entry.loading    = false;
                        entry.scanStatus = 'failed';
                        entry.completed  = true;
                        entry.error      = action.payload?.error || 'Poll failed after 3 retries';
                    }
                }
            });
    },
});

// ─── Selectors ───────────────────────────────────────────────────────────────
export const selectNetworkByDomain = (state, domainId) => state.network.byDomainId[domainId] || emptyDomainState();
export const selectNetworkData       = (state, domainId) => selectNetworkByDomain(state, domainId).data;
export const selectNetworkLoading    = (state, domainId) => selectNetworkByDomain(state, domainId).loading;
export const selectNetworkPolling    = (state, domainId) => selectNetworkByDomain(state, domainId).polling;
export const selectNetworkScanStatus = (state, domainId) => selectNetworkByDomain(state, domainId).scanStatus;
export const selectNetworkJobId      = (state, domainId) => selectNetworkByDomain(state, domainId).jobId;
export const selectNetworkRawData    = (state, domainId) => selectNetworkByDomain(state, domainId).rawData;
export const selectNetworkError      = (state, domainId) => selectNetworkByDomain(state, domainId).error;
export const selectNetworkCompleted  = (state, domainId) => selectNetworkByDomain(state, domainId).completed;
export const selectNetworkCached     = (state, domainId) => selectNetworkByDomain(state, domainId).cached;
export const selectNetworkPollFailures = (state, domainId) => selectNetworkByDomain(state, domainId).pollFailures;

// Backward-compat selector for components that don't pass domainId explicitly
// Returns the most recently fetched domain entry
export const selectMostRecentNetwork = (state) => {
    const entries = Object.values(state.network.byDomainId);
    if (entries.length === 0) return emptyDomainState();
    return entries.reduce((latest, current) =>
        (current.lastFetched || 0) > (latest.lastFetched || 0) ? current : latest
    );
};

export const { clearNetworkState, clearNetworkDomain } = networkSlice.actions;
export default networkSlice.reducer;

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';

const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

// Step 1 — POST /cloud-security/connect
// Saves credentials server-side (encrypted), returns connection_id
export const connectCloud = createAsyncThunk(
    'cloud/connect',
    async ({ provider, method, companyId, ...creds }, { rejectWithValue }) => {
        try {
            const res = await apiRequest.post(
                '/cloud-security/connect',
                { provider, method, company_id: companyId, ...creds },
                API_CONFIG
            );
            return res.data?.data;
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || err.message || 'Connection failed');
        }
    }
);

// Step 2 — POST /cloud-security/scan
// Triggers a scan using the saved connection_id, returns scan_id
// Pass { connectionId, refresh: true } to force a fresh scan (bypass cache)
export const startCloudScan = createAsyncThunk(
    'cloud/startScan',
    async (payload, { rejectWithValue }) => {
        try {
            const connectionId = typeof payload === 'string' ? payload : payload.connectionId;
            const refresh = typeof payload === 'string' ? false : payload.refresh;
            const res = await apiRequest.post('/cloud-security/scan', { connection_id: connectionId, refresh }, API_CONFIG);
            return res.data?.data;
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || err.message || 'Failed to start scan');
        }
    }
);

// Step 3 — GET /cloud-security/scan/{scanId}
// Poll until status === 'completed' | 'failed'
export const getCloudScan = createAsyncThunk(
    'cloud/getScan',
    async (scanId, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get(`/cloud-security/scan/${scanId}`, API_CONFIG);
            return res.data?.data;
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch scan');
        }
    }
);

// Fetch scan history for a company
export const fetchCloudScans = createAsyncThunk(
    'cloud/fetchScans',
    async (companyId, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get('/cloud-security/scans', {
                params: { company_id: companyId },
                ...API_CONFIG,
            });
            return res.data?.data ?? [];
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch scan history');
        }
    }
);

// Fetch connection status for all providers
export const fetchCloudConnections = createAsyncThunk(
    'cloud/fetchConnections',
    async (companyId, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get('/cloud-security/connections', {
                params: { company_id: companyId },
                ...API_CONFIG,
            });
            return res.data?.data ?? {};
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch connections');
        }
    }
);

const cloudSlice = createSlice({
    name: 'cloud',
    initialState: {
        connectionId: null,
        scanId:       null,
        provider:     null,
        scanData:     null,   // completed scan result (findings + summary)
        status:       null,   // 'pending' | 'running' | 'completed' | 'failed'
        loading:      false,
        error:        null,
        scans:        [],     // scan history list
        scansLoading: false,
        scansError:   null,
        connections:  {},     // connection status for each provider
        connectionsLoading: false,
        connectionsError: null,
    },
    reducers: {
        clearCloud: (state) => {
            state.connectionId = null;
            state.scanId       = null;
            state.provider     = null;
            state.scanData     = null;
            state.status       = null;
            state.error        = null;
            state.scans          = [];
            state.scansLoading   = false;
            state.scansError     = null;
            state.connections    = {};
            state.connectionsLoading = false;
            state.connectionsError   = null;
        },
    },
    extraReducers: (builder) => {
        builder
            // connectCloud
            .addCase(connectCloud.pending, (state) => {
                state.loading = true;
                state.error   = null;
            })
            .addCase(connectCloud.fulfilled, (state, action) => {
                state.loading      = false;
                state.connectionId = action.payload?.connection_id ?? null;
                state.provider     = action.payload?.provider ?? null;
            })
            .addCase(connectCloud.rejected, (state, action) => {
                state.loading = false;
                state.error   = action.payload;
            })

            // startCloudScan
            .addCase(startCloudScan.pending, (state) => {
                state.loading = true;
                state.error   = null;
            })
            .addCase(startCloudScan.fulfilled, (state, action) => {
                state.loading = false;
                state.scanId  = action.payload?.scan_id ?? null;
                state.status  = action.payload?.status ?? 'pending';
            })
            .addCase(startCloudScan.rejected, (state, action) => {
                state.loading = false;
                state.error   = action.payload;
            })

            // getCloudScan (poll — keep loading false to avoid spinner on each poll)
            .addCase(getCloudScan.fulfilled, (state, action) => {
                state.status   = action.payload?.status ?? null;
                if (action.payload?.status === 'completed') {
                    state.scanData = action.payload;
                }
                // Preserve existing scanData for running/pending/failed so the
                // dashboard remains visible while a new scan is in progress.
            })
            .addCase(getCloudScan.rejected, (state, action) => {
                state.error = action.payload;
            })

            // fetchCloudScans (scan history)
            .addCase(fetchCloudScans.pending, (state) => {
                state.scansLoading = true;
                state.scansError   = null;
            })
            .addCase(fetchCloudScans.fulfilled, (state, action) => {
                state.scansLoading = false;
                state.scans        = action.payload ?? [];
            })
            .addCase(fetchCloudScans.rejected, (state, action) => {
                state.scansLoading = false;
                state.scansError   = action.payload;
            })
            // fetchCloudConnections
            .addCase(fetchCloudConnections.pending, (state) => {
                state.connectionsLoading = true;
                state.connectionsError   = null;
            })
            .addCase(fetchCloudConnections.fulfilled, (state, action) => {
                state.connectionsLoading = false;
                state.connections        = action.payload ?? {};
            })
            .addCase(fetchCloudConnections.rejected, (state, action) => {
                state.connectionsLoading = false;
                state.connectionsError   = action.payload;
            });
    },
});

export const { clearCloud } = cloudSlice.actions;
export default cloudSlice.reducer;

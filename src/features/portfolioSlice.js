import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { portfolioAPI } from '../services/api';

export const fetchPortfolioDomains = createAsyncThunk(
    'portfolio/fetchDomains',
    async (companyId, { rejectWithValue }) => {
        try {
            const response = await portfolioAPI.list({ company_id: companyId });
            return response.data;
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || 'Failed to fetch domains');
        }
    }
);

export const fetchPortfolioSummary = createAsyncThunk(
    'portfolio/fetchSummary',
    async (companyId, { rejectWithValue }) => {
        try {
            const response = await portfolioAPI.getSummary(companyId);
            return response.data;
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || 'Failed to fetch summary');
        }
    }
);

export const processPortfolioDomain = createAsyncThunk(
    'portfolio/processDomain',
    async (payload, { rejectWithValue }) => {
        try {
            const response = await portfolioAPI.processDomain(payload);
            return response.data;
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || 'Failed to process domain');
        }
    }
);

export const fetchPortfolioScanStatus = createAsyncThunk(
    'portfolio/fetchScanStatus',
    async (scanId, { rejectWithValue }) => {
        try {
            const response = await portfolioAPI.getScanStatus(scanId);
            return response.data;
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || 'Failed to fetch scan status');
        }
    }
);

// Thunk: run domain scan + auto-poll until completed, storing results per domainId
export const runDomainScanWithPolling = createAsyncThunk(
    'portfolio/runDomainScanWithPolling',
    async ({ domainId }, { dispatch, rejectWithValue }) => {
        try {
            // Step 1: Trigger the scan
            dispatch(setDomainScan({ domainId, patch: { status: 'processing', loading: true, error: null, scanId: null, data: null } }));

            const processRes = await dispatch(processPortfolioDomain({ domain_id: domainId })).unwrap();
            const scanData = processRes?.data || {};
            const scanId = scanData.scan_id;

            if (!scanId) {
                dispatch(setDomainScan({ domainId, patch: { status: 'failed', loading: false, error: 'No scan ID returned' } }));
                return rejectWithValue('No scan ID returned');
            }

            dispatch(setDomainScan({ domainId, patch: { scanId, status: scanData.status || 'processing' } }));

            // If already completed (cached), fetch status immediately
            if (scanData.status === 'completed') {
                const statusRes = await dispatch(fetchPortfolioScanStatus(scanId)).unwrap();
                const result = statusRes?.data || {};
                dispatch(setDomainScan({ domainId, patch: { status: 'completed', loading: false, data: result } }));
                return result;
            }

            // Step 2: Poll until completed (max 36 x 5s = 3 min)
            for (let i = 0; i < 36; i++) {
                await new Promise(r => setTimeout(r, 5000));
                try {
                    const statusRes = await dispatch(fetchPortfolioScanStatus(scanId)).unwrap();
                    const result = statusRes?.data || {};
                    dispatch(setDomainScan({ domainId, patch: { status: result.status, data: result } }));
                    if (result.status === 'completed' || result.status === 'failed') {
                        dispatch(setDomainScan({ domainId, patch: { loading: false } }));
                        return result;
                    }
                } catch {
                    // continue polling on transient errors
                }
            }

            // Timeout
            dispatch(setDomainScan({ domainId, patch: { status: 'timeout', loading: false, error: 'Scan timed out after 3 minutes' } }));
            return rejectWithValue('Scan timed out');
        } catch (err) {
            dispatch(setDomainScan({ domainId, patch: { status: 'failed', loading: false, error: err?.message || 'Scan failed' } }));
            return rejectWithValue(err?.message || 'Scan failed');
        }
    }
);

// Thunk: run sequential domain scan across all domains, one at a time
export const runPortfolioSequentialScan = createAsyncThunk(
    'portfolio/runSequentialScan',
    async ({ domains }, { dispatch, rejectWithValue }) => {
        if (!domains || domains.length === 0) {
            return rejectWithValue('No domains to scan');
        }

        dispatch(setOrchestration({
            running: true,
            status: 'running',
            currentIndex: 0,
            total: domains.length,
            currentDomainId: domains[0]?.domain_id,
        }));

        try {
            for (let i = 0; i < domains.length; i++) {
                const domain = domains[i];
                const domainId = domain.domain_id;

                dispatch(setOrchestration({
                    currentIndex: i,
                    currentDomainId: domainId,
                }));

                // Mark domain as processing
                dispatch(setDomainScan({
                    domainId,
                    patch: { status: 'processing', loading: true, error: null },
                }));

                // Step 1: Process domain
                let processRes;
                try {
                    processRes = await dispatch(processPortfolioDomain({ domain_id: domainId })).unwrap();
                } catch (err) {
                    dispatch(setDomainScan({
                        domainId,
                        patch: { status: 'failed', loading: false, error: err?.message || 'Process failed' },
                    }));
                    continue;
                }

                const processData = processRes?.data || processRes || {};
                const scanId = processData.scan_id;

                if (!scanId) {
                    dispatch(setDomainScan({
                        domainId,
                        patch: { status: 'failed', loading: false, error: 'No scan ID returned' },
                    }));
                    continue;
                }

                dispatch(setDomainScan({
                    domainId,
                    patch: { scanId, status: 'processing' },
                }));

                // Step 2: Poll status until complete
                let completed = false;
                let result = null;
                const maxPolls = 60;

                for (let poll = 0; poll < maxPolls; poll++) {
                    await new Promise(r => setTimeout(r, 3000));
                    try {
                        const statusRes = await dispatch(fetchPortfolioScanStatus(scanId)).unwrap();
                        const statusData = statusRes?.data || statusRes || {};
                        result = statusData;

                        dispatch(setDomainScan({
                            domainId,
                            patch: { status: statusData.status || 'processing', data: result },
                        }));

                        if (statusData.status === 'completed') {
                            completed = true;
                            break;
                        }
                        if (statusData.status === 'failed') {
                            break;
                        }
                    } catch {
                        // Continue polling on transient errors
                    }
                }

                dispatch(setDomainScan({
                    domainId,
                    patch: {
                        status: completed ? 'completed' : (result?.status || 'timeout'),
                        loading: false,
                        data: result,
                    },
                }));
            }

            dispatch(setOrchestration({
                running: false,
                status: 'completed',
                currentDomainId: null,
            }));

            return { success: true };
        } catch (err) {
            dispatch(setOrchestration({
                running: false,
                status: 'failed',
                currentDomainId: null,
            }));
            return rejectWithValue(err?.message || 'Sequential scan failed');
        }
    }
);

const portfolioSlice = createSlice({
    name: 'portfolio',
    initialState: {
        domains: [],
        summary: null,
        loading: false,
        error: null,
        summaryError: null,
        scanStatus: null,
        scanLoading: false,
        scanError: null,
        // Per-domain scan tracking: { [domainId]: { scanId, status, data, loading, error } }
        domainScans: {},
        // Sequential scan orchestration state
        orchestration: {
            running: false,
            status: 'idle',
            currentIndex: 0,
            total: 0,
            currentDomainId: null,
        },
    },
    reducers: {
        resetPortfolio: (state) => {
            state.domains = [];
            state.summary = null;
            state.error = null;
        },
        setDomainScan: (state, action) => {
            const { domainId, patch } = action.payload;
            state.domainScans[domainId] = {
                ...(state.domainScans[domainId] || {}),
                ...patch,
            };
        },
        clearDomainScan: (state, action) => {
            delete state.domainScans[action.payload];
        },
        // Legacy actions kept for backward compat with assessmentSlice
        startDomainScanPolling: (state, action) => {
            const { domainId, scanId } = action.payload;
            if (!state.domainScans[domainId]) state.domainScans[domainId] = {};
            state.domainScans[domainId].scanId = scanId;
            state.domainScans[domainId].polling = true;
            state.domainScans[domainId].status = 'processing';
            state.domainScans[domainId].loading = true;
        },
        updateDomainScanStatus: (state, action) => {
            const { domainId, status, data, error } = action.payload;
            if (!state.domainScans[domainId]) state.domainScans[domainId] = {};
            state.domainScans[domainId].status = status;
            if (data) state.domainScans[domainId].data = data;
            if (error) state.domainScans[domainId].error = error;
            if (status === 'completed' || status === 'failed') {
                state.domainScans[domainId].polling = false;
                state.domainScans[domainId].loading = false;
            }
        },
        stopDomainScanPolling: (state, action) => {
            const domainId = action.payload;
            if (state.domainScans[domainId]) {
                state.domainScans[domainId].polling = false;
                state.domainScans[domainId].loading = false;
            }
        },
        setOrchestration: (state, action) => {
            state.orchestration = {
                ...state.orchestration,
                ...action.payload,
            };
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchPortfolioDomains.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchPortfolioDomains.fulfilled, (state, action) => {
                state.loading = false;
                state.domains = action.payload?.data?.domains || [];
            })
            .addCase(fetchPortfolioDomains.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })
            .addCase(fetchPortfolioSummary.pending, (state) => {
                state.summaryError = null;
            })
            .addCase(fetchPortfolioSummary.fulfilled, (state, action) => {
                state.summary = action.payload?.data;
            })
            .addCase(fetchPortfolioSummary.rejected, (state, action) => {
                state.summary = null;
                state.summaryError = action.payload;
            })
            .addCase(processPortfolioDomain.pending, (state) => {
                state.scanLoading = true;
                state.scanError = null;
            })
            .addCase(processPortfolioDomain.fulfilled, (state, action) => {
                state.scanLoading = false;
                state.scanStatus = action.payload?.data;
            })
            .addCase(processPortfolioDomain.rejected, (state, action) => {
                state.scanLoading = false;
                state.scanError = action.payload;
            })
            .addCase(fetchPortfolioScanStatus.pending, (state) => {
                state.scanLoading = true;
                state.scanError = null;
            })
            .addCase(fetchPortfolioScanStatus.fulfilled, (state, action) => {
                state.scanLoading = false;
                state.scanStatus = action.payload?.data;
            })
            .addCase(fetchPortfolioScanStatus.rejected, (state, action) => {
                state.scanLoading = false;
                state.scanError = action.payload;
            })
            .addCase(runPortfolioSequentialScan.rejected, (state, action) => {
                state.orchestration.running = false;
                state.orchestration.status = 'failed';
                state.error = action.payload;
            });
    },
});

export const {
    resetPortfolio,
    setDomainScan,
    clearDomainScan,
    startDomainScanPolling,
    updateDomainScanStatus,
    stopDomainScanPolling,
    setOrchestration,
} = portfolioSlice.actions;

export default portfolioSlice.reducer;
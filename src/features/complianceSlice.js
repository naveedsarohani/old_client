import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';

const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

// GET  /web-scans/compliance/frameworks  →  { success, data: { count, frameworks: [{key, framework, version, control_count, ...}] } }
// POST /web-scans/compliance/map         →  { success, data: { detected_findings: {}, violated_controls: { "PCI DSS": [...] }, total_violations? } }
export const fetchComplianceData = createAsyncThunk(
    'compliance/fetchData',
    async (domainId, { rejectWithValue }) => {
        try {
            const [fwRes, mapRes] = await Promise.all([
                apiRequest.get('/web-scans/compliance/frameworks', API_CONFIG),
                apiRequest.post('/web-scans/compliance/map', { domain_id: domainId }, API_CONFIG),
            ]);
            return {
                frameworks: fwRes.data?.data?.frameworks ?? [],
                report:     mapRes.data?.data ?? {},
                source:     mapRes.data?.source ?? null,
            };
        } catch (err) {
            return rejectWithValue(
                err.response?.data?.message || err.message || 'Compliance API not available'
            );
        }
    },
    { condition: (domainId, { getState }) => getState().compliance.loadedDomainId !== domainId }
);

const complianceSlice = createSlice({
    name: 'compliance',
    initialState: { loadedDomainId: null, report: null, frameworks: [], loading: false, error: null, source: null },
    reducers: {
        clearCompliance: (state) => {
            state.loadedDomainId = null;
            state.report     = null;
            state.frameworks = [];
            state.error      = null;
            state.source     = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchComplianceData.pending, (state) => {
                state.loading = true;
                state.error   = null;
            })
            .addCase(fetchComplianceData.fulfilled, (state, action) => {
                state.loading    = false;
                state.frameworks = action.payload.frameworks;
                state.loadedDomainId = action.meta.arg;
                state.report     = action.payload.report;
                state.source     = action.payload.source;
            })
            .addCase(fetchComplianceData.rejected, (state, action) => {
                state.loading = false;
                state.error   = action.payload;
            });
    },
});

export const { clearCompliance } = complianceSlice.actions;
export default complianceSlice.reducer;

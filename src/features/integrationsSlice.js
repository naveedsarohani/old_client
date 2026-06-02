// Uses apiRequest from axiosInstance — same auth interceptor as every other module.
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';

// suppressLogout: true prevents axiosInstance from redirecting to /login on 401.
const API_CONFIG = { showSuccessToast: false, showErrorToast: false, suppressLogout: true };

const unwrap = (res) => res.data?.data ?? res.data;

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const fetchIntegrationCatalog = createAsyncThunk(
    'integrations/fetchCatalog',
    async (_, { rejectWithValue }) => {
        try {
            // Returns { jira: { kind, config:[], credentials:[] }, slack: {...}, ... }
            return unwrap(await apiRequest.get('/integrations/catalog', API_CONFIG));
        } catch (err) { return rejectWithValue(err.message); }
    }
);

export const fetchCompanyIntegrations = createAsyncThunk(
    'integrations/fetchConnections',
    async (companyId, { rejectWithValue }) => {
        try {
            // Returns [{ id, integration, display_name, enabled, last_used_at, failure_count, ... }]
            const data = unwrap(await apiRequest.get(`/companies/${companyId}/integrations`, API_CONFIG));
            return Array.isArray(data) ? data : [];
        } catch (err) { return rejectWithValue(err.message); }
    }
);

export const createIntegration = createAsyncThunk(
    'integrations/create',
    async ({ companyId, payload }, { rejectWithValue }) => {
        try {
            return unwrap(await apiRequest.post(`/companies/${companyId}/integrations`, payload, API_CONFIG));
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || err.message);
        }
    }
);

export const updateIntegration = createAsyncThunk(
    'integrations/update',
    async ({ connectionId, payload }, { rejectWithValue }) => {
        try {
            return unwrap(await apiRequest.patch(`/integrations/${connectionId}`, payload, API_CONFIG));
        } catch (err) {
            return rejectWithValue(err.response?.data?.message || err.message);
        }
    }
);

export const testIntegration = createAsyncThunk(
    'integrations/test',
    async (connectionId, { rejectWithValue }) => {
        try {
            // Returns { ok: true|false, message: "..." }
            const result = unwrap(await apiRequest.post(`/integrations/${connectionId}/test`, {}, API_CONFIG));
            return { connectionId, result };
        } catch (err) {
            // A failed test is a result, not a crash
            return { connectionId, result: { ok: false, message: err.message } };
        }
    }
);

export const deleteIntegration = createAsyncThunk(
    'integrations/delete',
    async (connectionId, { rejectWithValue }) => {
        try {
            await apiRequest.delete(`/integrations/${connectionId}`, API_CONFIG);
            return connectionId;
        } catch (err) { return rejectWithValue(err.message); }
    }
);

// ─── Slice ───────────────────────────────────────────────────────────────────

const integrationsSlice = createSlice({
    name: 'integrations',
    initialState: {
        catalog: {},        // { jira: {kind, config, credentials}, slack: {...}, ... }
        connections: [],    // [{ id, integration, display_name, enabled, ... }]
        catalogLoading: false,
        connectionsLoading: false,
        mutating: false,
        error: null,
        testResults: {},    // { connectionId: { ok, message } }
    },
    reducers: {
        clearError(state)              { state.error = null; },
        clearTestResult(state, action) { delete state.testResults[action.payload]; },
    },
    extraReducers: (builder) => {
        builder
            // Catalog
            .addCase(fetchIntegrationCatalog.pending,   (s) => { s.catalogLoading = true; })
            .addCase(fetchIntegrationCatalog.fulfilled, (s, a) => { s.catalogLoading = false; s.catalog = a.payload ?? {}; })
            .addCase(fetchIntegrationCatalog.rejected,  (s, a) => { s.catalogLoading = false; s.error = a.payload; })

            // Connections
            .addCase(fetchCompanyIntegrations.pending,   (s) => { s.connectionsLoading = true; })
            .addCase(fetchCompanyIntegrations.fulfilled, (s, a) => { s.connectionsLoading = false; s.connections = a.payload; })
            .addCase(fetchCompanyIntegrations.rejected,  (s, a) => { s.connectionsLoading = false; s.error = a.payload; })

            // Create
            .addCase(createIntegration.pending,   (s) => { s.mutating = true; s.error = null; })
            .addCase(createIntegration.fulfilled, (s, a) => {
                s.mutating = false;
                if (a.payload?.id) {
                    const others = s.connections.filter(c => c.integration !== a.payload.integration);
                    s.connections = [...others, a.payload];
                }
            })
            .addCase(createIntegration.rejected,  (s, a) => { s.mutating = false; s.error = a.payload; })

            // Update
            .addCase(updateIntegration.pending,   (s) => { s.mutating = true; s.error = null; })
            .addCase(updateIntegration.fulfilled, (s, a) => {
                s.mutating = false;
                if (a.payload?.id) {
                    s.connections = s.connections.map(c => c.id === a.payload.id ? a.payload : c);
                }
            })
            .addCase(updateIntegration.rejected,  (s, a) => { s.mutating = false; s.error = a.payload; })

            // Test — never rejects, always resolves with { ok, message }
            .addCase(testIntegration.fulfilled, (s, a) => {
                s.testResults[a.payload.connectionId] = a.payload.result;
            })

            // Delete
            .addCase(deleteIntegration.fulfilled, (s, a) => {
                s.connections = s.connections.filter(c => c.id !== a.payload);
            });
    },
});

export const { clearError: clearIntegrationsError, clearTestResult } = integrationsSlice.actions;

export const selectCatalog              = (s) => s.integrations.catalog;
export const selectConnections          = (s) => s.integrations.connections;
export const selectCatalogLoading       = (s) => s.integrations.catalogLoading;
export const selectConnectionsLoading   = (s) => s.integrations.connectionsLoading;
export const selectIntegrationsMutating = (s) => s.integrations.mutating;
export const selectIntegrationsError    = (s) => s.integrations.error;
export const selectTestResults          = (s) => s.integrations.testResults;

export default integrationsSlice.reducer;

// Uses apiRequest from axiosInstance — same auth interceptor as every other module.
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';

// suppressLogout: true prevents axiosInstance from redirecting to /login on 401.
// Alerts/integrations endpoints may not be deployed yet — fail gracefully instead.
const API_CONFIG = { showSuccessToast: false, showErrorToast: false, suppressLogout: true };

// Backend response shape: axios response → .data = { success, data, meta? }
// .data.data = the actual payload
const unwrap      = (res) => res.data?.data ?? res.data;
const unwrapPaged = (res) => res.data;   // keep { success, data:[], meta:{} } together

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const fetchAlertsList = createAsyncThunk(
    'alerts/fetchList',
    async ({ companyId, params = {} }, { rejectWithValue }) => {
        try {
            return unwrapPaged(await apiRequest.get(`/companies/${companyId}/alerts`, { params, ...API_CONFIG }));
        } catch (err) { return rejectWithValue(err.message); }
    }
);

export const fetchAlertsStats = createAsyncThunk(
    'alerts/fetchStats',
    async (companyId, { rejectWithValue }) => {
        try {
            // Backend: DELETE /companies/{company}/alerts/stats
            // Returns { total, open, critical, high, medium, low, breached, at_risk, by_module }
            return unwrap(await apiRequest.get(`/companies/${companyId}/alerts/stats`, API_CONFIG));
        } catch (err) { return rejectWithValue(err.message); }
    }
);

export const fetchAlertDetail = createAsyncThunk(
    'alerts/fetchDetail',
    async (alertId, { rejectWithValue }) => {
        try {
            return unwrap(await apiRequest.get(`/alerts/${alertId}`, API_CONFIG));
        } catch (err) { return rejectWithValue(err.message); }
    }
);

export const transitionAlert = createAsyncThunk(
    'alerts/transition',
    async ({ alertId, toStatus, reason, note }, { rejectWithValue }) => {
        try {
            const data = unwrap(await apiRequest.post(
                `/alerts/${alertId}/transition`,
                { to_status: toStatus, reason, note },
                API_CONFIG
            ));
            return { alertId, data };
        } catch (err) { return rejectWithValue(err.message); }
    }
);

export const assignAlert = createAsyncThunk(
    'alerts/assign',
    async ({ alertId, userId, team }, { rejectWithValue }) => {
        try {
            const data = unwrap(await apiRequest.post(
                `/alerts/${alertId}/assign`,
                { user_id: userId, team },
                API_CONFIG
            ));
            return { alertId, data };
        } catch (err) { return rejectWithValue(err.message); }
    }
);

export const addAlertNote = createAsyncThunk(
    'alerts/addNote',
    async ({ alertId, note }, { rejectWithValue }) => {
        try {
            const data = unwrap(await apiRequest.post(`/alerts/${alertId}/notes`, { note }, API_CONFIG));
            return { alertId, data };
        } catch (err) { return rejectWithValue(err.message); }
    }
);

export const fetchAlertIntegrations = createAsyncThunk(
    'alerts/fetchIntegrations',
    async (alertId, { rejectWithValue }) => {
        try {
            // Returns [{ integration, connection_id, supports_tickets, supports_messaging, existing_ticket }]
            const data = unwrap(await apiRequest.get(`/alerts/${alertId}/integrations/list`, API_CONFIG));
            return { alertId, data: Array.isArray(data) ? data : [] };
        } catch (err) { return rejectWithValue(err.message); }
    }
);

export const createTicket = createAsyncThunk(
    'alerts/createTicket',
    async ({ alertId, integration }, { rejectWithValue }) => {
        try {
            const data = unwrap(await apiRequest.post(`/alerts/${alertId}/tickets`, { integration }, API_CONFIG));
            return { alertId, data };
        } catch (err) { return rejectWithValue(err.message); }
    }
);

export const sendNotification = createAsyncThunk(
    'alerts/sendNotification',
    async ({ alertId, integration }, { rejectWithValue }) => {
        try {
            const data = unwrap(await apiRequest.post(`/alerts/${alertId}/notifications`, { integration }, API_CONFIG));
            return { alertId, data };
        } catch (err) { return rejectWithValue(err.message); }
    }
);

// Fan-out — dispatches to multiple integrations in one backend call.
// Response shape: { jira: {ok, kind, id, external_id}, slack: {ok,...}, pagerduty: {ok:false, error:...} }
export const fanOutAlert = createAsyncThunk(
    'alerts/fanOut',
    async ({ alertId, integrations }, { rejectWithValue }) => {
        try {
            const data = unwrap(await apiRequest.post(`/alerts/${alertId}/fanout`, { integrations }, API_CONFIG));
            return { alertId, data };
        } catch (err) { return rejectWithValue(err.message); }
    }
);

// ─── Slice ───────────────────────────────────────────────────────────────────

const alertsSlice = createSlice({
    name: 'alerts',
    initialState: {
        list: [],
        meta: { total: 0, last_page: 1, current_page: 1, per_page: 25 },
        listLoading: false,
        listError: null,
        stats: null,
        detail: null,
        detailLoading: false,
        detailError: null,
        integrationsByAlert: {},
        actionLoading: false,
        actionError: null,
        fanOutResults: {},
    },
    reducers: {
        clearDetail(state)       { state.detail = null; state.detailError = null; },
        clearActionError(state)  { state.actionError = null; },
        clearFanOutResults(state, action) { delete state.fanOutResults[action.payload]; },
    },
    extraReducers: (builder) => {
        builder
            // List
            .addCase(fetchAlertsList.pending,   (s) => { s.listLoading = true; s.listError = null; })
            .addCase(fetchAlertsList.fulfilled, (s, a) => {
                s.listLoading = false;
                s.list = a.payload?.data ?? a.payload ?? [];
                s.meta = a.payload?.meta ?? s.meta;
            })
            .addCase(fetchAlertsList.rejected,  (s, a) => { s.listLoading = false; s.listError = a.payload; })

            // Stats — payload = { total, open, critical, high, medium, low, breached, at_risk, by_module }
            .addCase(fetchAlertsStats.fulfilled, (s, a) => { s.stats = a.payload; })

            // Detail — payload = actual alert object
            .addCase(fetchAlertDetail.pending,   (s) => { s.detailLoading = true; s.detailError = null; })
            .addCase(fetchAlertDetail.fulfilled, (s, a) => { s.detailLoading = false; s.detail = a.payload; })
            .addCase(fetchAlertDetail.rejected,  (s, a) => { s.detailLoading = false; s.detailError = a.payload; })

            // Transition
            .addCase(transitionAlert.pending,   (s) => { s.actionLoading = true; s.actionError = null; })
            .addCase(transitionAlert.fulfilled, (s, a) => {
                s.actionLoading = false;
                if (s.detail?.id === a.payload.alertId && a.payload.data) {
                    s.detail = { ...s.detail, ...a.payload.data };
                }
                s.list = s.list.map(item =>
                    item.id === a.payload.alertId ? { ...item, ...(a.payload.data ?? {}) } : item
                );
            })
            .addCase(transitionAlert.rejected,  (s, a) => { s.actionLoading = false; s.actionError = a.payload; })

            // Assign
            .addCase(assignAlert.fulfilled, (s, a) => {
                if (s.detail?.id === a.payload.alertId && a.payload.data) {
                    s.detail = { ...s.detail, ...a.payload.data };
                }
            })

            // Note
            .addCase(addAlertNote.fulfilled, (s, a) => {
                if (s.detail?.id === a.payload.alertId && a.payload.data) {
                    s.detail = { ...s.detail, ...a.payload.data };
                }
            })

            // Per-alert integrations
            .addCase(fetchAlertIntegrations.fulfilled, (s, a) => {
                s.integrationsByAlert[a.payload.alertId] = a.payload.data;
            })

            // Ticket
            .addCase(createTicket.pending,   (s) => { s.actionLoading = true; s.actionError = null; })
            .addCase(createTicket.fulfilled, (s) => { s.actionLoading = false; })
            .addCase(createTicket.rejected,  (s, a) => { s.actionLoading = false; s.actionError = a.payload; })

            // Notification
            .addCase(sendNotification.pending,   (s) => { s.actionLoading = true; s.actionError = null; })
            .addCase(sendNotification.fulfilled, (s) => { s.actionLoading = false; })
            .addCase(sendNotification.rejected,  (s, a) => { s.actionLoading = false; s.actionError = a.payload; })

            // Fan-out
            .addCase(fanOutAlert.pending,   (s) => { s.actionLoading = true; s.actionError = null; })
            .addCase(fanOutAlert.fulfilled, (s, a) => {
                s.actionLoading = false;
                s.fanOutResults[a.payload.alertId] = a.payload.data;
            })
            .addCase(fanOutAlert.rejected,  (s, a) => { s.actionLoading = false; s.actionError = a.payload; });
    },
});

export const { clearDetail, clearActionError, clearFanOutResults } = alertsSlice.actions;

export const selectAlertsList         = (s) => s.alerts.list;
export const selectAlertsMeta         = (s) => s.alerts.meta;
export const selectAlertsListLoading  = (s) => s.alerts.listLoading;
export const selectAlertsStats        = (s) => s.alerts.stats;
export const selectAlertDetail        = (s) => s.alerts.detail;
export const selectAlertDetailLoading = (s) => s.alerts.detailLoading;
export const selectAlertActionLoading = (s) => s.alerts.actionLoading;
export const selectAlertActionError   = (s) => s.alerts.actionError;
export const selectAlertIntegrations  = (s, alertId) => s.alerts.integrationsByAlert[alertId] ?? [];
export const selectFanOutResults      = (s, alertId) => s.alerts.fanOutResults[alertId] ?? null;

export default alertsSlice.reducer;

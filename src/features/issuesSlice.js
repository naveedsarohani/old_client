import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import toast from 'react-hot-toast';
import apiRequest from '../utils/axiosInstance';

/**
 * issuesSlice — user-side ticket queue (the company-scoped Issues page).
 *
 * Backed by `/issues` (list), `/issue/{id}` (detail), and the new
 * `/issues/{id}/transition` endpoint (enterprise state machine). The
 * admin-side cross-tenant view lives in adminSlice; this slice is purely
 * the per-company queue the operating company's analysts work from.
 *
 * Status integers map to the enterprise lifecycle labels enforced by
 * Issue::STATUS_LABELS in the backend. The same mapping is duplicated
 * here as a frontend constant so badges/filters can resolve labels
 * without an extra round-trip.
 */

const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

const getError = (e) =>
    e?.response?.data?.message || e?.message || 'Issue request failed';

// Mirror Issue::STATUS_LABELS in app/Models/Issue.php. If a new status is
// added on the backend, add it here too — the order of keys here drives
// the order of pills/filters in the UI.
export const ISSUE_STATUS = {
    OPEN:          1,
    IN_PROGRESS:   2,
    RESOLVED:      3,
    CLOSED:        4,
    IGNORED:       5,
    INVESTIGATING: 6,
    ESCALATED:     7,
};

export const ISSUE_STATUS_LABELS = {
    [ISSUE_STATUS.OPEN]:          'open',
    [ISSUE_STATUS.IN_PROGRESS]:   'in_progress',
    [ISSUE_STATUS.INVESTIGATING]: 'investigating',
    [ISSUE_STATUS.ESCALATED]:     'escalated',
    [ISSUE_STATUS.RESOLVED]:      'resolved',
    [ISSUE_STATUS.CLOSED]:        'closed',
    [ISSUE_STATUS.IGNORED]:       'ignored',
};

// Badge tone — keeps the visual mapping in one place so the user-side
// Issues page and any future ticket-queue card render identically.
export const ISSUE_STATUS_TONE = {
    [ISSUE_STATUS.OPEN]:          'critical',
    [ISSUE_STATUS.IN_PROGRESS]:   'medium',
    [ISSUE_STATUS.INVESTIGATING]: 'medium',
    [ISSUE_STATUS.ESCALATED]:     'high',
    [ISSUE_STATUS.RESOLVED]:      'success',
    [ISSUE_STATUS.CLOSED]:        'info',
    [ISSUE_STATUS.IGNORED]:       'info',
};

export const labelForIssueStatus = (status) =>
    ISSUE_STATUS_LABELS[Number(status)] ?? 'unknown';
export const toneForIssueStatus = (status) =>
    ISSUE_STATUS_TONE[Number(status)] ?? 'info';

// ── Thunks ────────────────────────────────────────────────────────────────

export const fetchIssues = createAsyncThunk(
    'issues/fetchIssues',
    async ({ companyId } = {}, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get('/issues', {
                ...API_CONFIG,
                params: { company_id: companyId },
            });
            return { companyId, data: res.data?.data ?? [] };
        } catch (e) {
            return rejectWithValue({ companyId, error: getError(e) });
        }
    },
    {
        condition: ({ companyId } = {}, { getState }) => {
            if (!companyId) return false;
            return !getState().issues.byCompany[companyId]?.loading;
        },
    },
);

export const fetchIssueStatistics = createAsyncThunk(
    'issues/fetchStatistics',
    async ({ companyId } = {}, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get('/issues/statistics', {
                ...API_CONFIG,
                params: { company_id: companyId },
            });
            return { companyId, data: res.data?.data ?? null };
        } catch (e) {
            return rejectWithValue({ companyId, error: getError(e) });
        }
    },
);

export const transitionIssue = createAsyncThunk(
    'issues/transition',
    async ({ issueId, toStatus, reason, assignedToUserId }, { rejectWithValue }) => {
        try {
            const body = {
                to_status: toStatus,
                ...(reason !== undefined ? { reason } : {}),
                ...(assignedToUserId !== undefined ? { assigned_to_user_id: assignedToUserId } : {}),
            };
            const res = await apiRequest.post(`/issues/${issueId}/transition`, body, API_CONFIG);
            return res.data?.data ?? res.data;
        } catch (e) {
            return rejectWithValue(getError(e));
        }
    },
);

// ── Slice ────────────────────────────────────────────────────────────────

const initialState = {
    // Keyed by companyId so cache survives company switches.
    byCompany: {},   // { [companyId]: { data, loading, error, loadedAt } }
    statsByCompany: {}, // { [companyId]: { data, loading, error } }
    transitioning: false,
    transitionError: null,
};

const issuesSlice = createSlice({
    name: 'issues',
    initialState,
    reducers: {
        clearIssueErrors: (state) => {
            state.transitionError = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchIssues.pending, (state, action) => {
                const { companyId } = action.meta.arg;
                state.byCompany[companyId] = {
                    ...(state.byCompany[companyId] || {}),
                    loading: true, error: null,
                };
            })
            .addCase(fetchIssues.fulfilled, (state, action) => {
                const { companyId, data } = action.payload;
                state.byCompany[companyId] = {
                    data, loading: false, error: null,
                    loadedAt: new Date().toISOString(),
                };
            })
            .addCase(fetchIssues.rejected, (state, action) => {
                const companyId = action.payload?.companyId ?? action.meta.arg?.companyId;
                if (!companyId) return;
                state.byCompany[companyId] = {
                    ...(state.byCompany[companyId] || {}),
                    loading: false,
                    error: action.payload?.error || 'Failed to load issues',
                };
            })

            .addCase(fetchIssueStatistics.pending, (state, action) => {
                const { companyId } = action.meta.arg;
                state.statsByCompany[companyId] = {
                    ...(state.statsByCompany[companyId] || {}),
                    loading: true, error: null,
                };
            })
            .addCase(fetchIssueStatistics.fulfilled, (state, action) => {
                const { companyId, data } = action.payload;
                state.statsByCompany[companyId] = {
                    data, loading: false, error: null,
                };
            })
            .addCase(fetchIssueStatistics.rejected, (state, action) => {
                const companyId = action.payload?.companyId ?? action.meta.arg?.companyId;
                if (!companyId) return;
                state.statsByCompany[companyId] = {
                    ...(state.statsByCompany[companyId] || {}),
                    loading: false,
                    error: action.payload?.error || 'Failed to load statistics',
                };
            })

            .addCase(transitionIssue.pending, (state) => {
                state.transitioning = true;
                state.transitionError = null;
            })
            .addCase(transitionIssue.fulfilled, (state, action) => {
                state.transitioning = false;
                const updated = action.payload;
                if (!updated?.id) return;
                // Patch the in-place row in the per-company cache so the
                // table re-renders without a full refetch.
                Object.values(state.byCompany).forEach((entry) => {
                    if (!entry?.data) return;
                    const idx = entry.data.findIndex((i) => i.id === updated.id);
                    if (idx !== -1) {
                        entry.data[idx] = { ...entry.data[idx], ...updated };
                    }
                });
                toast.success(`Issue moved to ${updated.status_label || 'new state'}.`);
            })
            .addCase(transitionIssue.rejected, (state, action) => {
                state.transitioning = false;
                state.transitionError = action.payload;
                toast.error(action.payload || 'State transition failed.');
            });
    },
});

export const { clearIssueErrors } = issuesSlice.actions;
export default issuesSlice.reducer;

// ── Selectors ────────────────────────────────────────────────────────────
export const selectIssues = (state, companyId) =>
    state.issues.byCompany[companyId]?.data || [];
export const selectIssuesLoading = (state, companyId) =>
    !!state.issues.byCompany[companyId]?.loading;
export const selectIssuesError = (state, companyId) =>
    state.issues.byCompany[companyId]?.error || null;
export const selectIssueStats = (state, companyId) =>
    state.issues.statsByCompany[companyId]?.data || null;
export const selectIssueTransitioning = (state) => state.issues.transitioning;
export const selectIssueTransitionError = (state) => state.issues.transitionError;

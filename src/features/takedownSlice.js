import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';
import toast from 'react-hot-toast';

// Silent GETs (UI surfaces loading + error inline); user actions
// (createTakedown / archiveTakedown / bulkOpenCandidates) toast on
// success from inside the slice.
const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

const getError = (e) =>
    e?.response?.data?.message || e?.message || 'Takedown request failed';

// ── Thunks ────────────────────────────────────────────────────────────────

export const fetchTakedowns = createAsyncThunk(
    'takedown/fetchTakedowns',
    async ({ companyId, filters = {} } = {}, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get('/takedowns', { ...API_CONFIG, params: filters });
            return {
                companyId,
                data: res.data?.data ?? [],
                meta: res.data?.meta ?? null,
                filters,
            };
        } catch (e) {
            return rejectWithValue({ companyId, error: getError(e) });
        }
    },
    {
        condition: ({ companyId } = {}, { getState }) => {
            if (!companyId) return false;
            return !getState().takedown.casesByCompany[companyId]?.loading;
        },
    }
);

export const fetchTakedownCase = createAsyncThunk(
    'takedown/fetchTakedownCase',
    async ({ caseId }, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get(`/takedowns/${caseId}`, API_CONFIG);
            return { caseId, data: res.data?.data ?? res.data };
        } catch (e) {
            return rejectWithValue({ caseId, error: getError(e) });
        }
    },
    {
        // Polling needs `force: true` to bypass the loading-dedupe.
        condition: ({ caseId, force = false }, { getState }) => {
            if (!caseId) return false;
            if (force) return true;
            return !getState().takedown.casesById[caseId]?.loading;
        },
    }
);

export const createTakedown = createAsyncThunk(
    'takedown/createTakedown',
    async (input, { rejectWithValue }) => {
        try {
            const res = await apiRequest.post('/takedowns', input, API_CONFIG);
            return res.data?.data ?? res.data;
        } catch (e) {
            return rejectWithValue(getError(e));
        }
    }
);

export const archiveTakedown = createAsyncThunk(
    'takedown/archiveTakedown',
    async (caseId, { rejectWithValue }) => {
        try {
            await apiRequest.delete(`/takedowns/${caseId}`, API_CONFIG);
            return { caseId };
        } catch (e) {
            return rejectWithValue(getError(e));
        }
    }
);

export const fetchTakedownCandidates = createAsyncThunk(
    'takedown/fetchTakedownCandidates',
    async ({ companyId, filters = {} } = {}, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get('/takedowns/candidates', { ...API_CONFIG, params: filters });
            return {
                companyId,
                data: res.data?.data ?? [],
                meta: res.data?.meta ?? null,
                filters,
            };
        } catch (e) {
            return rejectWithValue({ companyId, error: getError(e) });
        }
    },
    {
        condition: ({ companyId } = {}, { getState }) => {
            if (!companyId) return false;
            return !getState().takedown.candidatesByCompany[companyId]?.loading;
        },
    }
);

export const bulkOpenCandidates = createAsyncThunk(
    'takedown/bulkOpenCandidates',
    async ({ candidate_ids, group_by_host = false, severity }, { rejectWithValue }) => {
        try {
            const body = { candidate_ids, group_by_host };
            if (severity) body.severity = severity;
            const res = await apiRequest.post('/takedowns/candidates/bulk-open', body, API_CONFIG);
            return res.data;
        } catch (e) {
            return rejectWithValue(getError(e));
        }
    }
);

export const fetchTakedownStats = createAsyncThunk(
    'takedown/fetchTakedownStats',
    async ({ companyId } = {}, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get('/takedowns/stats', API_CONFIG);
            return { companyId, data: res.data };
        } catch (e) {
            return rejectWithValue({ companyId, error: getError(e) });
        }
    },
    {
        condition: ({ companyId } = {}, { getState }) => {
            if (!companyId) return false;
            return !getState().takedown.statsByCompany[companyId]?.loading;
        },
    }
);

// ── Slice ────────────────────────────────────────────────────────────────

const initialState = {
    // List view, keyed by companyId so cache survives domain switches.
    casesByCompany: {},      // { [companyId]: { data, meta, filters, loading, error, loadedAt } }
    // Detail view, keyed by caseId for O(1) drill-in.
    casesById: {},           // { [caseId]: { data, loading, error, loadedAt } }
    // Candidate findings to promote to cases.
    candidatesByCompany: {}, // { [companyId]: { data, meta, filters, loading, error, loadedAt } }
    // Dashboard stats.
    statsByCompany: {},      // { [companyId]: { data, loading, error, loadedAt } }
    // User-action flags
    creating: false,
    createError: null,
    bulkOpening: false,
    bulkOpenError: null,
    archiving: false,
};

const takedownSlice = createSlice({
    name: 'takedown',
    initialState,
    reducers: {
        clearCreateError: (state) => { state.createError = null; },
        clearBulkOpenError: (state) => { state.bulkOpenError = null; },
        invalidateCompanyTakedownCaches: (state, action) => {
            const companyId = action.payload;
            if (!companyId) return;
            delete state.casesByCompany[companyId];
            delete state.candidatesByCompany[companyId];
            delete state.statsByCompany[companyId];
        },
    },
    extraReducers: (builder) => {
        builder
            // ── fetchTakedowns ───────────────────────────────────────────
            .addCase(fetchTakedowns.pending, (state, action) => {
                const { companyId } = action.meta.arg;
                state.casesByCompany[companyId] = {
                    ...(state.casesByCompany[companyId] || {}),
                    loading: true, error: null,
                };
            })
            .addCase(fetchTakedowns.fulfilled, (state, action) => {
                const { companyId, data, meta, filters } = action.payload;
                state.casesByCompany[companyId] = {
                    data, meta, filters,
                    loading: false, error: null,
                    loadedAt: new Date().toISOString(),
                };
                // Hydrate per-case cache so opening detail from a list click
                // does not trigger an extra fetch.
                const now = new Date().toISOString();
                data.forEach((c) => {
                    if (c?.id && !state.casesById[c.id]?.data) {
                        state.casesById[c.id] = {
                            data: c, loading: false, error: null, loadedAt: now,
                        };
                    }
                });
            })
            .addCase(fetchTakedowns.rejected, (state, action) => {
                const companyId = action.payload?.companyId ?? action.meta.arg?.companyId;
                if (!companyId) return;
                state.casesByCompany[companyId] = {
                    ...(state.casesByCompany[companyId] || {}),
                    loading: false,
                    error: action.payload?.error || 'Failed to load takedown cases.',
                };
            })

            // ── fetchTakedownCase ────────────────────────────────────────
            .addCase(fetchTakedownCase.pending, (state, action) => {
                const { caseId } = action.meta.arg;
                state.casesById[caseId] = {
                    ...(state.casesById[caseId] || {}),
                    loading: true, error: null,
                };
            })
            .addCase(fetchTakedownCase.fulfilled, (state, action) => {
                const { caseId, data } = action.payload;
                state.casesById[caseId] = {
                    data, loading: false, error: null,
                    loadedAt: new Date().toISOString(),
                };
            })
            .addCase(fetchTakedownCase.rejected, (state, action) => {
                const caseId = action.payload?.caseId ?? action.meta.arg?.caseId;
                if (!caseId) return;
                state.casesById[caseId] = {
                    ...(state.casesById[caseId] || {}),
                    loading: false,
                    error: action.payload?.error || 'Failed to load case.',
                };
            })

            // ── createTakedown ───────────────────────────────────────────
            .addCase(createTakedown.pending, (state) => {
                state.creating = true;
                state.createError = null;
            })
            .addCase(createTakedown.fulfilled, (state, action) => {
                state.creating = false;
                const newCase = action.payload;
                if (newCase?.id) {
                    const now = new Date().toISOString();
                    state.casesById[newCase.id] = {
                        data: newCase, loading: false, error: null, loadedAt: now,
                    };
                    const companyId = newCase.company_id;
                    if (companyId && state.casesByCompany[companyId]?.data) {
                        state.casesByCompany[companyId].data = [
                            newCase,
                            ...state.casesByCompany[companyId].data,
                        ];
                    }
                    // Stats invalidation — counts will be stale until refetch.
                    if (companyId) delete state.statsByCompany[companyId];
                }
                toast.success('Takedown case opened.');
            })
            .addCase(createTakedown.rejected, (state, action) => {
                state.creating = false;
                state.createError = action.payload;
            })

            // ── archiveTakedown ──────────────────────────────────────────
            .addCase(archiveTakedown.pending, (state) => { state.archiving = true; })
            .addCase(archiveTakedown.fulfilled, (state, action) => {
                state.archiving = false;
                const { caseId } = action.payload;
                delete state.casesById[caseId];
                Object.values(state.casesByCompany).forEach((entry) => {
                    if (entry?.data) {
                        entry.data = entry.data.filter((c) => c.id !== caseId);
                    }
                });
                toast.success('Case archived.');
            })
            .addCase(archiveTakedown.rejected, (state) => { state.archiving = false; })

            // ── fetchTakedownCandidates ──────────────────────────────────
            .addCase(fetchTakedownCandidates.pending, (state, action) => {
                const { companyId } = action.meta.arg;
                state.candidatesByCompany[companyId] = {
                    ...(state.candidatesByCompany[companyId] || {}),
                    loading: true, error: null,
                };
            })
            .addCase(fetchTakedownCandidates.fulfilled, (state, action) => {
                const { companyId, data, meta, filters } = action.payload;
                state.candidatesByCompany[companyId] = {
                    data, meta, filters,
                    loading: false, error: null,
                    loadedAt: new Date().toISOString(),
                };
            })
            .addCase(fetchTakedownCandidates.rejected, (state, action) => {
                const companyId = action.payload?.companyId ?? action.meta.arg?.companyId;
                if (!companyId) return;
                state.candidatesByCompany[companyId] = {
                    ...(state.candidatesByCompany[companyId] || {}),
                    loading: false,
                    error: action.payload?.error || 'Failed to load candidates.',
                };
            })

            // ── bulkOpenCandidates ───────────────────────────────────────
            .addCase(bulkOpenCandidates.pending, (state) => {
                state.bulkOpening = true;
                state.bulkOpenError = null;
            })
            .addCase(bulkOpenCandidates.fulfilled, (state, action) => {
                state.bulkOpening = false;
                const opened = action.payload?.opened ?? 0;
                // Cases list + stats are stale; let the page refetch them.
                Object.keys(state.casesByCompany).forEach((cid) => {
                    delete state.casesByCompany[cid];
                });
                Object.keys(state.candidatesByCompany).forEach((cid) => {
                    delete state.candidatesByCompany[cid];
                });
                Object.keys(state.statsByCompany).forEach((cid) => {
                    delete state.statsByCompany[cid];
                });
                toast.success(`Opened ${opened} takedown case${opened === 1 ? '' : 's'}.`);
            })
            .addCase(bulkOpenCandidates.rejected, (state, action) => {
                state.bulkOpening = false;
                state.bulkOpenError = action.payload;
            })

            // ── fetchTakedownStats ───────────────────────────────────────
            .addCase(fetchTakedownStats.pending, (state, action) => {
                const { companyId } = action.meta.arg;
                state.statsByCompany[companyId] = {
                    ...(state.statsByCompany[companyId] || {}),
                    loading: true, error: null,
                };
            })
            .addCase(fetchTakedownStats.fulfilled, (state, action) => {
                const { companyId, data } = action.payload;
                state.statsByCompany[companyId] = {
                    data, loading: false, error: null,
                    loadedAt: new Date().toISOString(),
                };
            })
            .addCase(fetchTakedownStats.rejected, (state, action) => {
                const companyId = action.payload?.companyId ?? action.meta.arg?.companyId;
                if (!companyId) return;
                state.statsByCompany[companyId] = {
                    ...(state.statsByCompany[companyId] || {}),
                    loading: false,
                    error: action.payload?.error || 'Failed to load stats.',
                };
            });
    },
});

export const {
    clearCreateError,
    clearBulkOpenError,
    invalidateCompanyTakedownCaches,
} = takedownSlice.actions;

export default takedownSlice.reducer;

// ── Selectors ────────────────────────────────────────────────────────────

export const selectTakedownCases = (state, companyId) =>
    state.takedown.casesByCompany[companyId]?.data || [];
export const selectTakedownCasesMeta = (state, companyId) =>
    state.takedown.casesByCompany[companyId]?.meta || null;
export const selectTakedownCasesLoading = (state, companyId) =>
    !!state.takedown.casesByCompany[companyId]?.loading;
export const selectTakedownCasesError = (state, companyId) =>
    state.takedown.casesByCompany[companyId]?.error || null;

export const selectTakedownCase = (state, caseId) =>
    state.takedown.casesById[caseId]?.data || null;
export const selectTakedownCaseLoading = (state, caseId) =>
    !!state.takedown.casesById[caseId]?.loading;
export const selectTakedownCaseError = (state, caseId) =>
    state.takedown.casesById[caseId]?.error || null;

export const selectTakedownCandidates = (state, companyId) =>
    state.takedown.candidatesByCompany[companyId]?.data || [];
export const selectTakedownCandidatesLoading = (state, companyId) =>
    !!state.takedown.candidatesByCompany[companyId]?.loading;
export const selectTakedownCandidatesError = (state, companyId) =>
    state.takedown.candidatesByCompany[companyId]?.error || null;

export const selectTakedownStats = (state, companyId) =>
    state.takedown.statsByCompany[companyId]?.data || null;
export const selectTakedownStatsLoading = (state, companyId) =>
    !!state.takedown.statsByCompany[companyId]?.loading;

export const selectTakedownCreating = (state) => state.takedown.creating;
export const selectTakedownCreateError = (state) => state.takedown.createError;
export const selectTakedownBulkOpening = (state) => state.takedown.bulkOpening;
export const selectTakedownBulkOpenError = (state) => state.takedown.bulkOpenError;
export const selectTakedownArchiving = (state) => state.takedown.archiving;

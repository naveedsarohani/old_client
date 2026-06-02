/**
 * benchmarkSlice.js
 *
 * Industry benchmark state. Mirrors the per-company shape used in
 * scoringSlice.byCompany so consumers feel familiar.
 *
 * Single thunk: fetchBenchmark({ companyId, force }).
 * Backend route: GET /api/benchmark/company/{companyId}.
 *
 * The backend handles caching (1h + event-busted), so the slice only
 * needs request deduping + the latest-fetched payload per company.
 */

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';

const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

const getError = (error) =>
    error.response?.data?.message || error.message || 'Benchmark API request failed';

// ─── Thunk ────────────────────────────────────────────────────────────────────
export const fetchBenchmark = createAsyncThunk(
    'benchmark/fetch',
    async ({ companyId }, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get(`/benchmark/company/${companyId}`, API_CONFIG);
            return { companyId, data: res.data?.data ?? res.data };
        } catch (error) {
            return rejectWithValue({ companyId, error: getError(error) });
        }
    },
    {
        condition: ({ companyId, force = false }, { getState }) => {
            if (!companyId) return false;
            if (force) return true;
            const entry = getState().benchmark.byCompany[companyId];
            // Skip if already loaded and not currently fetching
            return !entry?.data && !entry?.loading;
        },
    },
);

// ─── Slice ────────────────────────────────────────────────────────────────────
const benchmarkSlice = createSlice({
    name: 'benchmark',
    initialState: {
        byCompany: {},
        // { [companyId]: { data, loading, error, loadedAt } }
    },
    reducers: {
        clearBenchmark: (state, action) => {
            const companyId = action.payload;
            if (companyId) {
                delete state.byCompany[companyId];
            } else {
                state.byCompany = {};
            }
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchBenchmark.pending, (state, action) => {
                const { companyId } = action.meta.arg;
                state.byCompany[companyId] = {
                    ...(state.byCompany[companyId] || {}),
                    loading: true,
                    error: null,
                };
            })
            .addCase(fetchBenchmark.fulfilled, (state, action) => {
                const { companyId, data } = action.payload;
                state.byCompany[companyId] = {
                    data,
                    loading: false,
                    error: null,
                    loadedAt: new Date().toISOString(),
                };
            })
            .addCase(fetchBenchmark.rejected, (state, action) => {
                const { companyId, error } = action.payload || {};
                if (!companyId) return;
                state.byCompany[companyId] = {
                    ...(state.byCompany[companyId] || {}),
                    loading: false,
                    error,
                };
            });
    },
});

export const { clearBenchmark } = benchmarkSlice.actions;
export default benchmarkSlice.reducer;

// ─── Selectors ────────────────────────────────────────────────────────────────
export const selectBenchmarkEntry = (state, companyId) =>
    state.benchmark.byCompany[companyId] || null;

export const selectBenchmark = (state, companyId) =>
    state.benchmark.byCompany[companyId]?.data || null;

export const selectBenchmarkLoading = (state, companyId) =>
    !!state.benchmark.byCompany[companyId]?.loading;

export const selectBenchmarkError = (state, companyId) =>
    state.benchmark.byCompany[companyId]?.error || null;

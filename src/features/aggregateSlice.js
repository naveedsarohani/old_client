import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';

const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

/**
 * Fetch company-wide aggregate security score.
 *
 * ── PLACEHOLDER ──────────────────────────────────────────────────────────────
 * Endpoint: GET /company/:companyId/aggregate-score
 *
 * Expected response shape:
 * {
 *   success: true,
 *   data: {
 *     overallScore:  68,          // 0-100, higher = more risk
 *     overallGrade: "C",          // A / B / C / D / F
 *     posture:      32,           // 100 - overallScore
 *     trend:        "improving",  // "improving" | "stable" | "declining"
 *     trendDelta:   -3,           // change vs previous period
 *     moduleScores: {
 *       brand:      45,
 *       domain:     58,
 *       app:        70,
 *       network:    73,
 *       compliance: 64,           // % compliant (higher = better)
 *       cloud:      52,
 *     },
 *     lastUpdated: "2026-05-08T10:00:00Z"
 *   }
 * }
 *
 * When the API is ready:
 *   1. Remove the condition-check mock below (it forces the thunk to skip if
 *      data is already loaded for this company).
 *   2. Replace the URL string with your real endpoint.
 *   3. Adjust the payload mapping in fulfilled if the shape differs.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const fetchAggregateScore = createAsyncThunk(
  'aggregate/fetchScore',
  async (companyId, { rejectWithValue }) => {
    try {
      const res = await apiRequest.get(`/company/${companyId}/aggregate-score`, API_CONFIG);
      return res.data;
    } catch (err) {
      // API not available yet — return a rejected value so callers can fall back
      // gracefully to the locally-computed score
      return rejectWithValue(err.response?.data?.message || err.message || 'Aggregate API not available');
    }
  },
  {
    // Cache: skip refetch if already loaded for the same company
    condition: (companyId, { getState }) =>
      getState().aggregate.loadedCompanyId !== companyId,
  }
);

const aggregateSlice = createSlice({
  name: 'aggregate',
  initialState: {
    data:            null,   // server aggregate payload
    loading:         false,
    error:           null,
    loadedCompanyId: null,
  },
  reducers: {
    clearAggregate: (state) => {
      state.data            = null;
      state.error           = null;
      state.loadedCompanyId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAggregateScore.pending, (state) => {
        state.loading = true;
        state.error   = null;
      })
      .addCase(fetchAggregateScore.fulfilled, (state, action) => {
        state.loading         = false;
        state.data            = action.payload?.data ?? action.payload;
        state.loadedCompanyId = action.meta.arg;
      })
      .addCase(fetchAggregateScore.rejected, (state, action) => {
        state.loading = false;
        state.error   = action.payload;
        // Keep loadedCompanyId null so a retry is allowed
      });
  },
});

export const { clearAggregate } = aggregateSlice.actions;
export default aggregateSlice.reducer;

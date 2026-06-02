import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { mitreAPI } from '../services/api';

// Accepts { domainId, companyId } — calls domain endpoint if domainId present,
// otherwise falls back to company endpoint. Stored keyed by domainId ?? companyId.
export const fetchMitreData = createAsyncThunk(
    'mitre/fetchMitreData',
    async ({ domainId, companyId }, { rejectWithValue }) => {
        const key = domainId || companyId;
        try {
            const res = domainId
                ? await mitreAPI.getDomainMitre(domainId)
                : await mitreAPI.getCompanyMitre(companyId);
            const payload = res.data?.data ?? res.data;
            return { key, data: payload };
        } catch (err) {
            return rejectWithValue({ key, error: err.message });
        }
    },
    {
        // Skip fetch if data is already cached for this key (same pattern as all other slices)
        condition: ({ domainId, companyId }, { getState }) => {
            const key   = domainId || companyId;
            const entry = getState().mitre?.byKey?.[key];
            return !entry?.data && !entry?.loading;
        },
    }
);

const emptyEntry = () => ({ loading: false, data: null, error: null });

const mitreSlice = createSlice({
    name: 'mitre',
    initialState: { byKey: {} },
    reducers: {
        clearMitreEntry(state, action) {
            delete state.byKey[action.payload];
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchMitreData.pending, (state, action) => {
                const { domainId, companyId } = action.meta.arg;
                const key = domainId || companyId;
                state.byKey[key] = { ...emptyEntry(), loading: true };
            })
            .addCase(fetchMitreData.fulfilled, (state, action) => {
                const { key, data } = action.payload;
                state.byKey[key] = { loading: false, data, error: null };
            })
            .addCase(fetchMitreData.rejected, (state, action) => {
                const { key, error } = action.payload ?? {};
                const { domainId, companyId } = action.meta.arg;
                const k = key ?? domainId ?? companyId;
                state.byKey[k] = { loading: false, data: null, error: error ?? 'Failed to load' };
            });
    },
});

export const { clearMitreEntry } = mitreSlice.actions;

export const selectMitreEntry = (state, key) =>
    state.mitre?.byKey?.[key] ?? emptyEntry();

export default mitreSlice.reducer;

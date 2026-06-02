import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiRequest from "../utils/axiosInstance";
import { getStorageItem, removeStorageItem, setStorageItem } from "../utils/storage";
import { ExtractAndFormatErrors } from "../utils/helpers";
import toast from "react-hot-toast";
import { setSelectedDomainId as domainSetSelectedDomainId, getDomains } from './domainSlice';

export const getCompany = createAsyncThunk('company/getCompany',
    async (id, { rejectWithValue }) => {
        try {
            return (await apiRequest.get(`/company/${id}`)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const addCompany = createAsyncThunk('company/createCompany',
    async (data, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/company', data, { showSuccessToast: false })).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

// Canonical alias — same thunk, single action type
export const createCompany = addCompany;

export const updateCompany = createAsyncThunk('company/updateCompany',
    async ({ id, data }, { rejectWithValue }) => {
        try {
            return (await apiRequest.put(`/company/${id}`, data, { showSuccessToast: false })).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const deleteCompany = createAsyncThunk('company/deleteCompany',
    async (id, { rejectWithValue }) => {
        try {
            return (await apiRequest.delete(`/company/${id}`)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

// Pass C / Task 6 — logo / company-picture upload removed from the UI.
// LOGO_* constants previously exported here are no longer needed.

const companySlice = createSlice({
    name: 'companySlice',
    initialState: {
        company: getStorageItem('company'),
        loading: false,
        errors: {},
        selectedDomainId: null,
    },
    reducers: {
        updateDefaultCompany: (state, action) => {
            const merged = { ...state.company, ...action.payload };
            state.company = merged;
            setStorageItem('company', merged);
        }
    },
    extraReducers: (builder) => {
        builder
            // Sync selectedDomainId from domainSlice (single source of truth)
            .addCase(domainSetSelectedDomainId, (state, action) => {
                state.selectedDomainId = action.payload;
            })
            // Auto-select on domain hydration (mirrors domainSlice logic)
            .addCase(getDomains.fulfilled, (state, action) => {
                const domains = action.payload.data || action.payload || [];
                if (!state.selectedDomainId && domains.length > 0) {
                    const first = domains.find((d) => d.scanned_at != null) ?? domains[0];
                    if (first) state.selectedDomainId = first.id;
                }
            })
            // getCompany
            .addCase(getCompany.pending, (state) => {
                state.loading = true;
            })
            .addCase(getCompany.fulfilled, (state, action) => {
                state.loading = false;
                const data = action.payload.data || action.payload;
                state.company = data;
                setStorageItem('company', data);
            })
            .addCase(getCompany.rejected, (state) => {
                state.loading = false;
            })

            // addCompany / createCompany
            .addCase(addCompany.pending, (state) => {
                state.loading = true;
                state.errors = {};
            })
            .addCase(addCompany.fulfilled, (state, action) => {
                state.loading = false;
                const data = action.payload.data || action.payload;
                state.company = data;
                setStorageItem('company', data);
                toast.success('The company has been added.');
            })
            .addCase(addCompany.rejected, (state, action) => {
                state.loading = false;
                state.errors = ExtractAndFormatErrors(action.payload?.errors || {});
            })

            // updateCompany
            .addCase(updateCompany.pending, (state) => {
                state.loading = true;
                state.errors = {};
            })
            .addCase(updateCompany.fulfilled, (state, action) => {
                state.loading = false;
                const updated = action.payload.data || action.payload;
                const merged = { ...state.company, ...updated };
                state.company = merged;
                setStorageItem('company', merged);
            })
            .addCase(updateCompany.rejected, (state, action) => {
                state.loading = false;
                state.errors = ExtractAndFormatErrors(action.payload?.errors || {});
            })

            // deleteCompany
            .addCase(deleteCompany.pending, (state) => {
                state.loading = true;
            })
            .addCase(deleteCompany.fulfilled, (state) => {
                state.loading = false;
                state.company = null;
                removeStorageItem('company');
                toast.success('The company has been deleted.');
            })
            .addCase(deleteCompany.rejected, (state) => {
                state.loading = false;
            })

    },
});

export const { updateDefaultCompany } = companySlice.actions;
export default companySlice.reducer;

// Re-export from domainSlice so existing importers of this module don't break
export { setSelectedDomainId } from './domainSlice';

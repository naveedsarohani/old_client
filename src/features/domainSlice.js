import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiRequest from "../utils/axiosInstance";
import { readError } from "../utils/helpers";
import toast from "react-hot-toast";

const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

const domainLoaded = (id, { getState }) => getState().domain.loadedDomainId !== id;

// ── Security check thunks ────────────────────────────────────────────────────

export const domainMailProvider = createAsyncThunk('domain/mailProvider', async (id, { rejectWithValue }) => {
    try {
        return (await apiRequest.post('/domain-security/mail-provider', { domain_id: id }, API_CONFIG)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
}, { condition: domainLoaded });

export const domainSpfCheck = createAsyncThunk('domain/spf-check', async (id, { rejectWithValue }) => {
    try {
        return (await apiRequest.post('/domain-security/spf-check', { domain_id: id }, API_CONFIG)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
}, { condition: domainLoaded });

export const domainDkimCheck = createAsyncThunk('domain/dkim-check', async (id, { rejectWithValue }) => {
    try {
        return (await apiRequest.post('/domain-security/dkim-check', { domain_id: id }, API_CONFIG)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
}, { condition: domainLoaded });

export const domainDmarcCheck = createAsyncThunk('domain/dmarc-check', async (id, { rejectWithValue }) => {
    try {
        return (await apiRequest.post('/domain-security/dmarc-check', { domain_id: id }, API_CONFIG)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
}, { condition: domainLoaded });

export const domainMTS = createAsyncThunk('domain/mail-transport-security', async (id, { rejectWithValue }) => {
    try {
        return (await apiRequest.post('/domain-security/mail-transport-security', { domain_id: id }, API_CONFIG)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
}, { condition: domainLoaded });

export const domainSslScan = createAsyncThunk('domain/ssl-scan', async (id, { rejectWithValue }) => {
    try {
        return (await apiRequest.post('/domain-security/ssl-scan', { domain_id: id }, API_CONFIG)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
}, { condition: domainLoaded });

export const domainMxRecords = createAsyncThunk('domain/mx-records', async (id, { rejectWithValue }) => {
    try {
        return (await apiRequest.post('/domain-security/mx-records', { domain_id: id }, API_CONFIG)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
}, { condition: domainLoaded });

export const startPortScan = createAsyncThunk('domain/startPortScan', async (domain_id, { rejectWithValue }) => {
    try {
        return (await apiRequest.post('/port-scan', { domain_id }, API_CONFIG)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
});

// ── Domain CRUD thunks ───────────────────────────────────────────────────────

export const getDomains = createAsyncThunk('domain/getDomains', async (_, { rejectWithValue }) => {
    try {
        return (await apiRequest.get('/domains')).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
});

export const getDomainById = createAsyncThunk('domain/getDomainById', async (id, { rejectWithValue }) => {
    try {
        return (await apiRequest.get(`/domain/${id}`)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
});

export const markDomainScanned = createAsyncThunk('domain/markDomainScanned', async (id, { rejectWithValue }) => {
    try {
        return (await apiRequest.patch(`/domain/${id}/scanned`)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
});

export const createDomain = createAsyncThunk('domain/createDomain', async (data, { rejectWithValue }) => {
    try {
        return (await apiRequest.post('/domain', data, API_CONFIG)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
});

export const updateDomain = createAsyncThunk('domain/updateDomain', async ({ id, data }, { rejectWithValue }) => {
    try {
        return (await apiRequest.put(`/domain/${id}`, data, API_CONFIG)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
});

export const deleteDomain = createAsyncThunk('domain/deleteDomain', async (id, { rejectWithValue }) => {
    try {
        return (await apiRequest.delete(`/domain/${id}`)).data;
    } catch (err) { return rejectWithValue(readError(err.response?.data)); }
});

// ── State ────────────────────────────────────────────────────────────────────

const initialState = {
    loadedDomainId: null,

    // Global selected domain (single source of truth)
    selectedDomainId: null,
    hydrated: false,

    // Security check results
    mailProvider: null,
    spf: null,
    dkim: null,
    dmarc: null,
    mts: null,
    ssl: null,
    mxRecords: null,
    portScan: null,

    // Domain CRUD
    domains: [],
    domainsLoading: false,
    domainsError: null,

    loading: {
        mailProvider: false,
        spf: false,
        dkim: false,
        dmarc: false,
        mts: false,
        ssl: false,
        mxRecords: false,
        portScan: false,
    },

    errors: {
        mailProvider: null,
        spf: null,
        dkim: null,
        dmarc: null,
        mts: null,
        ssl: null,
        mxRecords: null,
        portScan: null,
    }
};

const domainSlice = createSlice({
    name: 'domainSlice',
    initialState,
    reducers: {
        /**
         * Reset cached per-domain SCAN RESULT fields only.
         *
         * Intentionally PRESERVES the canonical domain list, the
         * `hydrated` flag, `selectedDomainId`, and `domainsLoading`.
         *
         * Why this matters: the assessment orchestrator dispatches
         * `clearDomainState()` between each domain to flush stale
         * per-check caches (mailProvider, spf, dkim, …) so the next
         * domain re-fetches fresh data. If this reducer also wiped
         * `domains` and `hydrated`, MainLayout's hydration effect
         *   `if (!hydrated) dispatch(getDomains())`
         * would refire INSIDE the assessment loop and trigger a
         * duplicate `/domains` fetch on every iteration. See Issue #2
         * in the recent architectural review.
         */
        clearDomainState: (state) => {
            state.loadedDomainId = null;
            state.mailProvider   = null;
            state.spf            = null;
            state.dkim           = null;
            state.dmarc          = null;
            state.mts            = null;
            state.ssl            = null;
            state.mxRecords      = null;
            state.portScan       = null;
            Object.keys(state.loading).forEach((k) => { state.loading[k] = false; });
            Object.keys(state.errors).forEach((k) => { state.errors[k] = null; });
        },
        setSelectedDomainId: (state, action) => {
            state.selectedDomainId = action.payload;
        },
    },
    extraReducers: (builder) => {
        const handlePending = (key) => (state) => {
            state.loading[key] = true;
            state.errors[key] = null;
        };
        const handleFulfilled = (key) => (state, action) => {
            state.loading[key] = false;
            state[key] = action.payload?.data || action.payload;
            state.errors[key] = null;
            state.loadedDomainId = action.meta.arg;
        };
        const handleRejected = (key) => (state, action) => {
            state.loading[key] = false;
            state.errors[key] = action.payload;
        };

        builder
            // Security checks
            .addCase(domainMailProvider.pending, handlePending('mailProvider'))
            .addCase(domainMailProvider.fulfilled, handleFulfilled('mailProvider'))
            .addCase(domainMailProvider.rejected, handleRejected('mailProvider'))

            .addCase(domainSpfCheck.pending, handlePending('spf'))
            .addCase(domainSpfCheck.fulfilled, handleFulfilled('spf'))
            .addCase(domainSpfCheck.rejected, handleRejected('spf'))

            .addCase(domainDkimCheck.pending, handlePending('dkim'))
            .addCase(domainDkimCheck.fulfilled, handleFulfilled('dkim'))
            .addCase(domainDkimCheck.rejected, handleRejected('dkim'))

            .addCase(domainDmarcCheck.pending, handlePending('dmarc'))
            .addCase(domainDmarcCheck.fulfilled, handleFulfilled('dmarc'))
            .addCase(domainDmarcCheck.rejected, handleRejected('dmarc'))

            .addCase(domainMTS.pending, handlePending('mts'))
            .addCase(domainMTS.fulfilled, handleFulfilled('mts'))
            .addCase(domainMTS.rejected, handleRejected('mts'))

            .addCase(domainSslScan.pending, handlePending('ssl'))
            .addCase(domainSslScan.fulfilled, handleFulfilled('ssl'))
            .addCase(domainSslScan.rejected, handleRejected('ssl'))

            .addCase(domainMxRecords.pending, handlePending('mxRecords'))
            .addCase(domainMxRecords.fulfilled, handleFulfilled('mxRecords'))
            .addCase(domainMxRecords.rejected, handleRejected('mxRecords'))

            .addCase(startPortScan.pending, handlePending('portScan'))
            .addCase(startPortScan.fulfilled, handleFulfilled('portScan'))
            .addCase(startPortScan.rejected, handleRejected('portScan'))

            // Domain CRUD
            .addCase(getDomains.pending, (state) => {
                state.domainsLoading = true;
                state.domainsError = null;
            })
            .addCase(getDomains.fulfilled, (state, action) => {
                state.domainsLoading = false;
                state.hydrated = true;
                state.domains = action.payload.data || action.payload || [];
                // Auto-select first scanned domain if nothing is selected yet
                if (!state.selectedDomainId && state.domains.length > 0) {
                    const first = state.domains.find((d) => d.scanned_at != null) ?? state.domains[0];
                    if (first) state.selectedDomainId = first.id;
                }
            })
            .addCase(getDomains.rejected, (state, action) => {
                state.domainsLoading = false;
                state.domainsError = action.payload;
            })

            .addCase(getDomainById.pending, (state) => {
                state.domainsLoading = true;
                state.domainsError = null;
            })
            .addCase(getDomainById.fulfilled, (state, action) => {
                state.domainsLoading = false;
                const domain = action.payload.data || action.payload;
                if (domain?.id) {
                    const idx = state.domains.findIndex(d => d.id === domain.id);
                    if (idx >= 0) state.domains[idx] = domain;
                    else state.domains.push(domain);
                }
            })
            .addCase(getDomainById.rejected, (state, action) => {
                state.domainsLoading = false;
                state.domainsError = action.payload;
            })

            // markDomainScanned writes a single scanned_at timestamp on a
            // domain row. It intentionally does NOT flip `domainsLoading`
            // because that flag is consumed by the global domains list
            // (e.g., MainContent page-loader, Assessment page guards) —
            // flickering it for a timestamp write made the Assessment page
            // flash spinners between each domain's per-module orchestrator
            // run. The thunk still surfaces its own error to callers.
            .addCase(markDomainScanned.fulfilled, (state, action) => {
                const domain = action.payload.data || action.payload;
                if (domain?.id) {
                    const idx = state.domains.findIndex(d => d.id === domain.id);
                    if (idx >= 0) state.domains[idx] = domain;
                    else state.domains.push(domain);
                }
            })
            .addCase(markDomainScanned.rejected, (state, action) => {
                state.domainsError = action.payload;
            })

            .addCase(createDomain.pending, (state) => {
                state.domainsLoading = true;
                state.domainsError = null;
            })
            .addCase(createDomain.fulfilled, (state, action) => {
                state.domainsLoading = false;
                const newDomain = action.payload.data || action.payload;
                state.domains = [...state.domains, newDomain];
                // Auto-select newly-added domain if none is currently selected
                if (!state.selectedDomainId && newDomain?.id) {
                    state.selectedDomainId = newDomain.id;
                }
                toast.success('Domain added successfully.');
            })
            .addCase(createDomain.rejected, (state, action) => {
                state.domainsLoading = false;
                state.domainsError = action.payload;
            })

            .addCase(updateDomain.pending, (state) => {
                state.domainsLoading = true;
                state.domainsError = null;
            })
            .addCase(updateDomain.fulfilled, (state, action) => {
                state.domainsLoading = false;
                const updated = action.payload.data || action.payload;
                state.domains = state.domains.map(d => d.id === updated.id ? updated : d);
                toast.success('Domain updated successfully.');
            })
            .addCase(updateDomain.rejected, (state, action) => {
                state.domainsLoading = false;
                state.domainsError = action.payload;
            })

            .addCase(deleteDomain.pending, (state) => {
                state.domainsLoading = true;
                state.domainsError = null;
            })
            .addCase(deleteDomain.fulfilled, (state, action) => {
                state.domainsLoading = false;
                state.domains = state.domains.filter(d => d.id !== action.meta.arg);
                // If the deleted domain was selected, fall back to the next available
                if (state.selectedDomainId === action.meta.arg) {
                    const next = state.domains[0] ?? null;
                    state.selectedDomainId = next?.id ?? null;
                }
                toast.success('Domain deleted successfully.');
            })
            .addCase(deleteDomain.rejected, (state, action) => {
                state.domainsLoading = false;
                state.domainsError = action.payload;
            });
    },
});

export const { clearDomainState, setSelectedDomainId } = domainSlice.actions;
export default domainSlice.reducer;

// ── Selectors ─────────────────────────────────────────────────────────────────
export const selectDomains           = (state) => state.domain.domains;
export const selectDomainsHydrated   = (state) => state.domain.hydrated;
export const selectSelectedDomainId  = (state) => state.domain.selectedDomainId;
export const selectSelectedDomain    = (state) => {
    const id = state.domain.selectedDomainId;
    return state.domain.domains.find((d) => d.id === id) ?? null;
};

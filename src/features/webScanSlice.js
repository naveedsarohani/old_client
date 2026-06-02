import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiRequest from "../utils/axiosInstance";
import { readError } from "../utils/helpers";

const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

const webScanLoaded = (id, { getState }) => getState().webScan.loadedDomainId !== id;

// ── Thunks (8 APIs) ───────────────────────────────────────────────────────────

export const fetchSubdomainEnum = createAsyncThunk(
    'webScan/subdomainEnum',
    async (id, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/web-scans/subdomain-enumeration', { domain_id: id }, API_CONFIG)).data;
        } catch (err) { return rejectWithValue(readError(err.response?.data)); }
    },
    { condition: webScanLoaded }
);

export const fetchSubdomainLiveness = createAsyncThunk(
    'webScan/subdomainLiveness',
    async (id, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/web-scans/subdomain-liveness', { domain_id: id }, API_CONFIG)).data;
        } catch (err) { return rejectWithValue(readError(err.response?.data)); }
    },
    { condition: webScanLoaded }
);

export const fetchContentActive = createAsyncThunk(
    'webScan/contentActive',
    async (id, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/web-scans/content-discovery-active', { domain_id: id }, API_CONFIG)).data;
        } catch (err) { return rejectWithValue(readError(err.response?.data)); }
    },
    { condition: webScanLoaded }
);

export const fetchContentPassive = createAsyncThunk(
    'webScan/contentPassive',
    async (id, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/web-scans/content-discovery-passive', { domain_id: id }, API_CONFIG)).data;
        } catch (err) { return rejectWithValue(readError(err.response?.data)); }
    },
    { condition: webScanLoaded }
);

export const fetchSecurityHeaders = createAsyncThunk(
    'webScan/securityHeaders',
    async (id, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/web-scans/security-headers', { domain_id: id }, API_CONFIG)).data;
        } catch (err) { return rejectWithValue(readError(err.response?.data)); }
    },
    { condition: webScanLoaded }
);

export const fetchSriCheck = createAsyncThunk(
    'webScan/sriCheck',
    async (id, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/web-scans/sri-check', { domain_id: id }, API_CONFIG)).data;
        } catch (err) { return rejectWithValue(readError(err.response?.data)); }
    },
    { condition: webScanLoaded }
);

export const fetchTechDiscovery = createAsyncThunk(
    'webScan/techDiscovery',
    async (id, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/web-scans/tech-discovery', { domain_id: id }, API_CONFIG)).data;
        } catch (err) { return rejectWithValue(readError(err.response?.data)); }
    },
    { condition: webScanLoaded }
);

export const fetchCveDetection = createAsyncThunk(
    'webScan/cveDetection',
    async (id, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/web-scans/cve-detection', { domain_id: id }, API_CONFIG)).data;
        } catch (err) { return rejectWithValue(readError(err.response?.data)); }
    },
    { condition: webScanLoaded }
);

// ── State ─────────────────────────────────────────────────────────────────────

const initialState = {
    loadedDomainId: null,

    // Raw .data from each API response
    subdomainEnum: null,       // API 01 — subdomains[], subdomains_count, domain
    subdomainLiveness: null,   // API 02 — results[{url,status,ip,title}], live_count, total_count
    contentActive: null,       // API 03 — urls[], urls_count
    contentPassive: null,      // API 04 — urls[], urls_count
    securityHeaders: null,     // API 05 — headers{name:{status,advice}}, missing_count
    sriCheck: null,            // API 06 — items[], total_issues, status
    techDiscovery: null,       // API 07 — technologies[{name,version,website,cpe}], total
    cveDetection: null,        // API 08 — cve_results[{service,total_cves,summary,cves[]}], total_cves

    loading: {
        subdomainEnum: false,
        subdomainLiveness: false,
        contentActive: false,
        contentPassive: false,
        securityHeaders: false,
        sriCheck: false,
        techDiscovery: false,
        cveDetection: false,
    },

    errors: {
        subdomainEnum: null,
        subdomainLiveness: null,
        contentActive: null,
        contentPassive: null,
        securityHeaders: null,
        sriCheck: null,
        techDiscovery: null,
        cveDetection: null,
    },
};

// ── Slice ─────────────────────────────────────────────────────────────────────

const webScanSlice = createSlice({
    name: 'webScan',
    initialState,
    reducers: {
        clearWebScanState: () => initialState,
    },
    extraReducers: (builder) => {
        // DRY helpers identical to domainSlice pattern
        const hp = (key) => (state) => { state.loading[key] = true; state.errors[key] = null; };
        const hf = (key) => (state, action) => {
            state.loading[key] = false;
            state[key] = action.payload?.data || action.payload;
            state.errors[key] = null;
            state.loadedDomainId = action.meta.arg;
        };
        const hr = (key) => (state, action) => { state.loading[key] = false; state.errors[key] = action.payload; };

        builder
            .addCase(fetchSubdomainEnum.pending,    hp('subdomainEnum'))
            .addCase(fetchSubdomainEnum.fulfilled,  hf('subdomainEnum'))
            .addCase(fetchSubdomainEnum.rejected,   hr('subdomainEnum'))

            .addCase(fetchSubdomainLiveness.pending,    hp('subdomainLiveness'))
            .addCase(fetchSubdomainLiveness.fulfilled,  hf('subdomainLiveness'))
            .addCase(fetchSubdomainLiveness.rejected,   hr('subdomainLiveness'))

            .addCase(fetchContentActive.pending,    hp('contentActive'))
            .addCase(fetchContentActive.fulfilled,  hf('contentActive'))
            .addCase(fetchContentActive.rejected,   hr('contentActive'))

            .addCase(fetchContentPassive.pending,   hp('contentPassive'))
            .addCase(fetchContentPassive.fulfilled, hf('contentPassive'))
            .addCase(fetchContentPassive.rejected,  hr('contentPassive'))

            .addCase(fetchSecurityHeaders.pending,   hp('securityHeaders'))
            .addCase(fetchSecurityHeaders.fulfilled, hf('securityHeaders'))
            .addCase(fetchSecurityHeaders.rejected,  hr('securityHeaders'))

            .addCase(fetchSriCheck.pending,   hp('sriCheck'))
            .addCase(fetchSriCheck.fulfilled, hf('sriCheck'))
            .addCase(fetchSriCheck.rejected,  hr('sriCheck'))

            .addCase(fetchTechDiscovery.pending,   hp('techDiscovery'))
            .addCase(fetchTechDiscovery.fulfilled, hf('techDiscovery'))
            .addCase(fetchTechDiscovery.rejected,  hr('techDiscovery'))

            .addCase(fetchCveDetection.pending,   hp('cveDetection'))
            .addCase(fetchCveDetection.fulfilled, hf('cveDetection'))
            .addCase(fetchCveDetection.rejected,  hr('cveDetection'));
    },
});

export const { clearWebScanState } = webScanSlice.actions;
export default webScanSlice.reducer;

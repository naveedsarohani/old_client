import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiRequest from "../utils/axiosInstance";
import { formatDate } from "../utils/helpers";

// Disable both success and error toasts for all brand protection API calls.
// Errors are already surfaced inline in the UI (e.g. the red error text above the table).
const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

// ─── API Thunks ────────────────────────────────────────────────────────────────

const brandLoaded = (domainId, { getState }) => getState().brand.loadedDomainId !== domainId;

export const fetchDomainDetails = createAsyncThunk(
    'brand/fetchDetails',
    async (domainId, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/brand-protection/domain-details', { domain_id: domainId }, API_CONFIG)).data.data;
        } catch (error) { return rejectWithValue(error.message); }
    },
    { condition: brandLoaded }
);

export const fetchDomainTypo = createAsyncThunk(
    'brand/fetchTypo',
    async (domainId, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/brand-protection/domain-typo', { domain_id: domainId }, API_CONFIG)).data.data;
        } catch (error) { return rejectWithValue(error.message); }
    },
    { condition: brandLoaded }
);

export const fetchWhoisLookup = createAsyncThunk(
    'brand/fetchWhois',
    async (domainId, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/brand-protection/domain-whois-lookup', { domain_id: domainId }, API_CONFIG)).data.data;
        } catch (error) { return rejectWithValue(error.message); }
    },
    { condition: brandLoaded }
);

export const fetchDomainGeneration = createAsyncThunk(
    'brand/fetchGeneration',
    async (domainId, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/brand-protection/domain-generation', { domain_id: domainId }, API_CONFIG)).data.data;
        } catch (error) { return rejectWithValue(error.message); }
    },
    { condition: brandLoaded }
);

export const fetchDarkWeb = createAsyncThunk(
    'brand/fetchDarkWeb',
    async (domainId, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/brand-protection/domain-dark-web', { domain_id: domainId }, API_CONFIG)).data.data;
        } catch (error) { return rejectWithValue(error.message); }
    },
    { condition: brandLoaded }
);

export const fetchDomainAbuse = createAsyncThunk(
    'brand/fetchAbuse',
    async (domainId, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/brand-protection/domain-abuse', { domain_id: domainId }, API_CONFIG)).data.data;
        } catch (error) { return rejectWithValue(error.message); }
    },
    { condition: brandLoaded }
);

const normalizeRiskLabel = (value) => {
    if (!value) return 'Info';
    const normalized = String(value).toLowerCase();
    if (normalized === 'critical') return 'Critical';
    if (normalized === 'high') return 'High';
    if (normalized === 'medium' || normalized === 'moderate') return 'Medium';
    if (normalized === 'low') return 'Low';
    if (normalized === 'safe' || normalized === 'healthy') return 'Safe';
    return 'Info';
};

const getDomainStateFromApi = (item = {}) => {
    const status = item.status || 'unknown';
    const domainState = item.domain_state || (status === 'registered' ? 'Active' : status === 'parked' ? 'Parked' : status === 'available' || status === 'unregistered' ? 'Unregistered' : 'Unknown');
    const domainRisk = normalizeRiskLabel(item.risk || item.domain_risk || item.severity || item.risk_level);

    return {
        domainState,
        domainStateNote: item.domain_state_note || item.rationale || item.message || status,
        domainRisk,
        domainScore: item.score ?? item.risk_score ?? null,
    };
};

const computeDomainsTableSummary = (domains) => {
    const counts = { critical: 0, medium: 0, low: 0 };
    domains.forEach(d => {
        const r = (d.risk || '').toLowerCase();
        if (r === 'critical') counts.critical++;
        else if (r === 'medium') counts.medium++;
        else counts.low++;
    });
    return { ...counts, total: domains.length };
};

const getExpiryStatusFromApi = (data = {}) => normalizeRiskLabel(data.expiry_risk_level || data.risk_level || data.severity || data.status_label);

const brandSlice = createSlice({
    name: 'brand',
    initialState: {
        loadingDetails: false,
        loadingTypo: false,
        loadingWhois: false,
        loadingGeneration: false,
        loadingDarkWeb: false,
        loadingAbuse: false,

        loadedDomainId: null,

        summary: null,
        impersonations: [],
        fakeDomains: [],
        whoisData: null,
        expiryRiskLevel: null,
        darkWeb: [],
        ipList: [],
        error: null,

        impersonationsSummary: null,
        fakeDomainsSummary: null,
    },
    reducers: {
        clearBrandState: (state) => {
            state.loadedDomainId = null;
            state.summary = null;
            state.impersonations = [];
            state.fakeDomains = [];
            state.whoisData = null;
            state.expiryRiskLevel = null;
            state.darkWeb = [];
            state.ipList = [];
            state.error = null;
            state.loadingAbuse = false;
            state.impersonationsSummary = null;
            state.fakeDomainsSummary = null;
        }
    },
    extraReducers: (builder) => {
        builder
            // ── domain-details ──────────────────────────────────────────────────
            .addCase(fetchDomainDetails.pending, (state) => { state.loadingDetails = true; })
            .addCase(fetchDomainDetails.fulfilled, (state, action) => {
                state.loadingDetails = false;
                state.loadedDomainId = action.meta.arg;
                const data = action.payload;
                const details = data?.details || {};
                const daysLeft = data?.days_left ?? null;
                state.summary = {
                    domain: data?.domain || '—',
                    expiryDate: data?.expiry_date || details?.registry_expiry_date || null,
                    daysLeft,
                    registrar: details?.registrar || '—',
                    registrationDate: details?.creation_date || '—',
                };
                state.expiryRiskLevel = getExpiryStatusFromApi(data);
            })
            .addCase(fetchDomainDetails.rejected, (state) => { state.loadingDetails = false; })

            // ── domain-typo (impersonations / typosquatting) ────────────────────
            .addCase(fetchDomainTypo.pending, (state) => { state.loadingTypo = true; })
            .addCase(fetchDomainTypo.fulfilled, (state, action) => {
                state.loadingTypo = false;
                state.error = null;
                // API may return typos under different keys depending on version
                const typosData = action.payload?.typos || action.payload?.typo_details || action.payload?.data?.typo_details || [];

                state.impersonations = typosData.map(item => {
                    const whois = item.whois || {};
                    const createdRaw = whois.important_dates?.created || null;
                    const expiryRaw  = whois.important_dates?.expiry  || null;

                    const { domainState, domainStateNote, domainRisk, domainScore } = getDomainStateFromApi(item);

                    return {
                        domain: item.domain,
                        score: item.score ?? '—',
                        registrar: typeof whois.registrar === 'object' ? (whois.registrar?.name || '—') : (whois.registrar || '—'),
                        firstSeen: formatDate(createdRaw),
                        firstSeenRaw: createdRaw, // raw ISO date used for age calculations in side panel

                        risk: domainRisk,
                        domainState,
                        domainStateNote,
                        domainRisk,
                        domainScore,

                        type: 'impersonation',
                        status: item.status,
                        registrationDate: formatDate(createdRaw),
                        registrationDateRaw: createdRaw, // raw ISO used for domain age math in side panel
                        expiryDate: formatDate(expiryRaw),
                        registrants: whois.registrant?.name || whois.registrant?.organization || '—',
                        country: whois.registrant?.country || '—',

                        // Deduplicate nameservers — API sometimes returns duplicates
                        nameservers: Array.isArray(whois.name_servers) ? [...new Set(whois.name_servers)].join(', ') : '—',
                        aRecord: item.a_record || '—',
                        hostingProvider: whois.registrar?.name || '—',
                        hostingLocation: whois.registrant?.state
                            ? `${whois.registrant.state}, ${whois.registrant.country}`
                            : whois.registrant?.country || '—',

                        sslIssuer: '—',
                        sslValidity: '—',
                    };
                });

                state.impersonationsSummary = computeDomainsTableSummary(state.impersonations);
            })
            .addCase(fetchDomainTypo.rejected, (state, action) => {
                state.loadingTypo = false;
                state.error = action.payload || 'Failed to load domain impersonations';
            })

            // ── domain-whois-lookup ─────────────────────────────────────────────
            .addCase(fetchWhoisLookup.pending, (state) => { state.loadingWhois = true; })
            .addCase(fetchWhoisLookup.fulfilled, (state, action) => {
                state.loadingWhois = false;

                const w = action.payload?.whois;
                const domain = action.payload?.domain;

                if (w && typeof w === 'object') {
                    state.whoisData = {
                        domain: domain || w.domain_name || '—',
                        registrar: w.registrar?.name || '—',
                        registrarUrl: w.registrar?.url || '—',
                        ianaId: w.registrar?.iana_id || '—',
                        abuseEmail: w.registrar?.abuse_email || '—',
                        abusePhone: w.registrar?.abuse_phone || '—',

                        registrationDate: w.important_dates?.created || '—',
                        expiryDate: w.important_dates?.expiry || '—',
                        updatedDate: w.important_dates?.updated || '—',

                        registrants: w.registrant?.name || '—',
                        organization: w.registrant?.organization || '—',
                        country: w.registrant?.country || '—',
                        city: w.registrant?.city || '—',
                        state: w.registrant?.state || '—',

                        nameservers: Array.isArray(w.name_servers) ? [...new Set(w.name_servers)].join(', ') : '—',
                        dnssec: w.dnssec || '—',
                        domainStatus: Array.isArray(w.domain_status) ? [...new Set(w.domain_status)].join(', ') : '—',
                        aRecord: '—',
                        hostingProvider: w.registrar?.name || '—',
                        hostingLocation: w.registrant?.country ? `${w.registrant.city ? w.registrant.city + ', ' : ''}${w.registrant.country}` : '—',
                    };
                }
            })
            .addCase(fetchWhoisLookup.rejected, (state) => { state.loadingWhois = false; })

            // ── domain-generation (fake/TLD domains) ───────────────────────────
            .addCase(fetchDomainGeneration.pending, (state) => { state.loadingGeneration = true; })
            .addCase(fetchDomainGeneration.fulfilled, (state, action) => {
                state.loadingGeneration = false;

                const tldData = action.payload?.tld_domains || [];
                state.fakeDomains = tldData.map(item => {
                    const isObject = typeof item === 'object' && item !== null;
                    const domainName = isObject ? item.domain : item;
                    const whois = isObject ? (item.whois || {}) : {};
                    const status = isObject ? item.status : 'unknown';
                    const createdRaw = whois.important_dates?.created || null;

                    const { domainState, domainStateNote, domainRisk, domainScore } = getDomainStateFromApi(item);

                    return {
                        domain: domainName,
                        country: whois.registrant?.country || '—',
                        ssl: item.ssl_status || '—',
                        // indicators: human-readable variation type for the table column
                        indicators: status === 'registered' ? 'Active Variation' : status === 'parked' ? 'Parked Domain' : 'TLD Variation',

                        risk: domainRisk,
                        domainState,
                        domainStateNote,
                        domainRisk,
                        domainScore,

                        type: 'fake',
                        status: status,
                        registrar: typeof whois.registrar === 'object' ? (whois.registrar?.name || '—') : (whois.registrar || '—'),
                        registrationDate: formatDate(createdRaw),
                        expiryDate: whois.important_dates?.expiry || '—',
                        registrants: whois.registrant?.name || whois.registrant?.organization || '—',

                        nameservers: Array.isArray(whois.name_servers) ? whois.name_servers.join(', ') : '—',
                        aRecord: '—',
                        hostingProvider: whois.registrar?.name || '—',
                        hostingLocation: whois.registrant?.state ? `${whois.registrant.state}, ${whois.registrant.country || ''}` : whois.registrant?.country || '—',

                        sslIssuer: '—',
                        sslValidity: '—',
                        score: '—',
                    };
                });

                state.fakeDomainsSummary = computeDomainsTableSummary(state.fakeDomains);
            })
            .addCase(fetchDomainGeneration.rejected, (state) => { state.loadingGeneration = false; })

            // ── domain-dark-web ─────────────────────────────────────────────────
            .addCase(fetchDarkWeb.pending, (state) => { state.loadingDarkWeb = true; })
            .addCase(fetchDarkWeb.fulfilled, (state, action) => {
                state.loadingDarkWeb = false;
                const findings = action.payload?.findings;
                let rawFindings = [];
                
                if (Array.isArray(findings)) {
                    // Check if it's the new tuple format where array is at index 1
                    rawFindings = Array.isArray(findings[1]) ? findings[1] : findings;
                } else if (findings?.findings && Array.isArray(findings.findings)) {
                    rawFindings = findings.findings;
                } else if (findings && typeof findings === 'object') {
                    rawFindings = Array.isArray(findings.data) ? findings.data
                        : Array.isArray(findings.findings) ? findings.findings
                        : Array.isArray(findings.results) ? findings.results
                        : [];
                }

                state.darkWeb = rawFindings.map(item => {
                    // email may be a string or an array depending on API version
                    const emailVal = item.email;
                    const emailStr = typeof emailVal === 'string' ? emailVal : (Array.isArray(emailVal) ? emailVal[0] : null);
                    const emailArr = typeof emailVal === 'string' ? [emailVal] : (Array.isArray(emailVal) ? emailVal : []);

                    const usernameVal = item.username;
                    const usernameArr = typeof usernameVal === 'string' ? [usernameVal] : (Array.isArray(usernameVal) ? usernameVal : []);

                    return {
                        id: item.reference_id || item.id || Math.random().toString(36),
                        email: emailStr || usernameArr[0] || '—',
                        source: item.source || item.database_name || '—',
                        date: item.date || '—',
                        risk: item.severity || 'High',

                        allEmails: emailArr,
                        usernames: usernameArr,
                        names: item.name ? (Array.isArray(item.name) ? item.name : [item.name]) : [],
                        passwords: item.password ? (Array.isArray(item.password) ? item.password : [item.password]) : [],
                        hashedPasswords: item.hashed_password ? (Array.isArray(item.hashed_password) ? item.hashed_password : [item.hashed_password]) : [],
                        ips: item.ip_address ? (Array.isArray(item.ip_address) ? item.ip_address : [item.ip_address]) : [],
                        phones: item.phone ? (Array.isArray(item.phone) ? item.phone : [item.phone]) : [],
                        addresses: item.address ? (Array.isArray(item.address) ? item.address : [item.address]) : [],
                        socials: item.social || [],
                        database: item.source || item.database_name || '—',
                        service: item.service || '—',
                        riskScore: item.risk_score ?? null,
                        passwordExposed: item.password_exposed ?? false,
                    };
                });
            })
            .addCase(fetchDarkWeb.rejected, (state) => { state.loadingDarkWeb = false; })

            // ── domain-abuse (IP reputation) ────────────────────────────────────
            .addCase(fetchDomainAbuse.pending, (state) => {
                state.loadingAbuse = true;
            })
            .addCase(fetchDomainAbuse.fulfilled, (state, action) => {
                state.loadingAbuse = false;
                // Path: action.payload -> findings object -> findings array
                const abuseData = action.payload?.findings || {};
                const nestedFindings = Array.isArray(abuseData.findings) ? abuseData.findings : [];
                const domainName = action.payload?.domain || '—';

                state.ipList = nestedFindings.map(item => ({
                    id: Math.random().toString(36).substring(2, 11),
                    ip: item.ipAddress || item.ip || '—',
                    abuseScore: item.abuseConfidenceScore ?? 0,
                    // REASON is uppercase in the API response
                    reasons: Array.isArray(item.REASON) ? item.REASON : [],
                    lastReported: item.lastReportedAt || '—',
                    domain: domainName,
                }));
            })
            .addCase(fetchDomainAbuse.rejected, (state) => {
                state.loadingAbuse = false;
            })
    },
});

export const { clearBrandState } = brandSlice.actions;
export default brandSlice.reducer;

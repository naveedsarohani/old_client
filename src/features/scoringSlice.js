import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';

const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

export const SCORING_MODULES = {
    brand: 'brand_protection',
    domain: 'domain_security',
    app: 'application_security',
    network: 'network_security',
    compliance: 'compliance',
    cloud: 'cloud_security',
};

const getError = (error) => error.response?.data?.message || error.message || 'Scoring API request failed';
const getDomainEntry = (state, domainId) => state.scoring.byDomain[domainId];
const getModuleEntry = (state, domainId, moduleName) => state.scoring.byModule[domainId]?.[moduleName];

export const generateScoring = createAsyncThunk(
    'scoring/generate',
    async ({ domainId, companyId }, { rejectWithValue }) => {
        try {
            const res = await apiRequest.post('/scoring/generate', {
                domain_id: domainId,
                company_id: companyId,
            }, API_CONFIG);
            return res.data?.data ?? res.data;
        } catch (error) {
            return rejectWithValue(getError(error));
        }
    },
    {
        condition: ({ domainId, force = false }, { getState }) => {
            if (!domainId) return false;
            if (force) return true;
            const entry = getDomainEntry(getState(), domainId);
            return !entry?.data && !entry?.loading;
        },
    }
);

/* ── Company-wide risk score (GET /scoring/{companyId}/risk) ─────────────── */
export const fetchCompanyRisk = createAsyncThunk(
    'scoring/fetchCompanyRisk',
    async ({ companyId }, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get(`/scoring/${companyId}/risk`, API_CONFIG);
            return { companyId, data: res.data?.data ?? res.data };
        } catch (error) {
            return rejectWithValue({ companyId, error: getError(error) });
        }
    },
    {
        condition: ({ companyId, force = false }, { getState }) => {
            if (!companyId) return false;
            if (force) return true;
            const entry = getState().scoring.byCompany[companyId];
            return !entry?.data && !entry?.loading;
        },
    }
);

/* ── Latest company risk score (GET /scoring/{companyId}/risk/latest) ────── */
export const fetchCompanyRiskLatest = createAsyncThunk(
    'scoring/fetchCompanyRiskLatest',
    async ({ companyId }, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get(`/scoring/${companyId}/risk/latest`, API_CONFIG);
            return { companyId, data: res.data?.data ?? res.data };
        } catch (error) {
            return rejectWithValue({ companyId, error: getError(error) });
        }
    },
    {
        condition: ({ companyId }, { getState }) => {
            if (!companyId) return false;
            // /latest always fetches fresh data; only skip if already in-flight
            return !getState().scoring.byCompany[companyId]?.loading;
        },
    }
);

export const fetchModuleScoring = createAsyncThunk(
    'scoring/fetchModule',
    async ({ domainId, moduleName }, { rejectWithValue }) => {
        try {
            const res = await apiRequest.get(`/scoring/${domainId}/module/${moduleName}`, API_CONFIG);
            return {
                domainId,
                moduleName,
                records: res.data?.data ?? [],
                count: res.data?.count ?? 0,
            };
        } catch (error) {
            return rejectWithValue(getError(error));
        }
    },
    {
        condition: ({ domainId, moduleName, force = false }, { getState }) => {
            if (!domainId || !moduleName) return false;
            if (force) return true;
            const entry = getModuleEntry(getState(), domainId, moduleName);
            return !entry?.latest && !entry?.loading;
        },
    }
);

/* ── Shared helper to write company risk payload into byCompany ─────────── */
function applyCompanyRiskData(state, companyId, data) {
    state.byCompany[companyId] = {
        data,
        loading: false,
        error: null,
        loadedAt: new Date().toISOString(),
    };
}

const scoringSlice = createSlice({
    name: 'scoring',
    initialState: {
        result: null,
        byDomain: {},
        byModule: {},
        byCompany: {},
        loading: false,
        error: null,
    },
    reducers: {
        setScoringData: (state, action) => {
            state.result = action.payload;
            const domainId = action.payload?.domain_id;
            if (domainId) {
                state.byDomain[domainId] = {
                    data: action.payload,
                    loading: false,
                    error: null,
                    loadedAt: new Date().toISOString(),
                };
            }
            state.loading = false;
            state.error = null;
        },
        setScoringLoading: (state, action) => {
            state.loading = action.payload;
        },
        setScoringError: (state, action) => {
            state.error = action.payload;
            state.loading = false;
        },
        clearScoring: (state) => {
            state.result = null;
            state.byDomain = {};
            state.byModule = {};
            state.loading = false;
            state.error = null;
        },
        clearDomainScoring: (state, action) => {
            const domainId = action.payload;
            if (!domainId) return;
            delete state.byDomain[domainId];
            delete state.byModule[domainId];
            if (state.result?.domain_id === domainId) state.result = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(generateScoring.pending, (state, action) => {
                const domainId = action.meta.arg.domainId;
                state.loading = true;
                state.error = null;
                state.byDomain[domainId] = {
                    ...(state.byDomain[domainId] || {}),
                    loading: true,
                    error: null,
                };
            })
            .addCase(generateScoring.fulfilled, (state, action) => {
                const domainId = action.meta.arg.domainId;
                state.result = action.payload;
                state.loading = false;
                state.byDomain[domainId] = {
                    data: action.payload,
                    loading: false,
                    error: null,
                    loadedAt: new Date().toISOString(),
                };
            })
            .addCase(generateScoring.rejected, (state, action) => {
                const domainId = action.meta.arg.domainId;
                state.loading = false;
                state.error = action.payload;
                state.byDomain[domainId] = {
                    ...(state.byDomain[domainId] || {}),
                    loading: false,
                    error: action.payload,
                };
            })
            // ── fetchCompanyRisk ───────────────────────────────────────────────
            .addCase(fetchCompanyRisk.pending, (state, action) => {
                const { companyId } = action.meta.arg;
                state.byCompany[companyId] = { ...(state.byCompany[companyId] || {}), loading: true, error: null };
            })
            .addCase(fetchCompanyRisk.fulfilled, (state, action) => {
                const { companyId, data } = action.payload;
                applyCompanyRiskData(state, companyId, data);
            })
            .addCase(fetchCompanyRisk.rejected, (state, action) => {
                const { companyId } = action.meta.arg;
                state.byCompany[companyId] = { ...(state.byCompany[companyId] || {}), loading: false, error: action.payload?.error || 'Failed' };
            })
            // ── fetchCompanyRiskLatest ────────────────────────────────────────
            .addCase(fetchCompanyRiskLatest.pending, (state, action) => {
                const { companyId } = action.meta.arg;
                state.byCompany[companyId] = { ...(state.byCompany[companyId] || {}), loading: true, error: null };
            })
            .addCase(fetchCompanyRiskLatest.fulfilled, (state, action) => {
                const { companyId, data } = action.payload;
                applyCompanyRiskData(state, companyId, data);
            })
            .addCase(fetchCompanyRiskLatest.rejected, (state, action) => {
                const { companyId } = action.meta.arg;
                state.byCompany[companyId] = { ...(state.byCompany[companyId] || {}), loading: false, error: action.payload?.error || 'Failed' };
            })
            .addCase(fetchModuleScoring.pending, (state, action) => {
                const { domainId, moduleName } = action.meta.arg;
                if (!state.byModule[domainId]) state.byModule[domainId] = {};
                state.byModule[domainId][moduleName] = {
                    ...(state.byModule[domainId][moduleName] || {}),
                    loading: true,
                    error: null,
                };
            })
            .addCase(fetchModuleScoring.fulfilled, (state, action) => {
                const { domainId, moduleName, records, count } = action.payload;
                if (!state.byModule[domainId]) state.byModule[domainId] = {};
                state.byModule[domainId][moduleName] = {
                    records,
                    latest: Array.isArray(records) ? records[0] : records,
                    count,
                    loading: false,
                    error: null,
                    loadedAt: new Date().toISOString(),
                };
            })
            .addCase(fetchModuleScoring.rejected, (state, action) => {
                const { domainId, moduleName } = action.meta.arg;
                if (!state.byModule[domainId]) state.byModule[domainId] = {};
                state.byModule[domainId][moduleName] = {
                    ...(state.byModule[domainId][moduleName] || {}),
                    loading: false,
                    error: action.payload,
                };
            });
    },
});

export const { setScoringData, setScoringLoading, setScoringError, clearScoring, clearDomainScoring } = scoringSlice.actions;

export const selectScoringByDomain = (state, domainId) => state.scoring.byDomain[domainId]?.data || null;
export const selectScoringDomainLoading = (state, domainId) => !!state.scoring.byDomain[domainId]?.loading;
export const selectScoringDomainError = (state, domainId) => state.scoring.byDomain[domainId]?.error || null;

/* ── Module-level selectors (from fetchModuleScoring) ─────────────────────── */
export const selectModuleEntry = (state, domainId, moduleName) => state.scoring.byModule[domainId]?.[moduleName] || null;
export const selectModuleScoring = (state, domainId, moduleName) => state.scoring.byModule[domainId]?.[moduleName]?.latest || null;
export const selectModuleScoringLoading = (state, domainId, moduleName) => !!state.scoring.byModule[domainId]?.[moduleName]?.loading;
export const selectModuleRecords = (state, domainId, moduleName) => state.scoring.byModule[domainId]?.[moduleName]?.records || [];

/* ── Unified module score: tries domain-level first, then module-level ────── */
export const selectBackendModuleScore = (state, domainId, moduleName) => {
    // 1. Domain-level module_scores (from /scoring/{domainId}/module)
    const domainScore = selectScoringByDomain(state, domainId);
    const ms = domainScore?.module_scores?.[moduleName];
    if (ms) {
        // If module status indicates it was never scanned / not provided, return null
        // so the UI can show "Not Provided" instead of a fake 0 score.
        if (ms.status === 'not_provided') {
            return null;
        }
        return ms;
    }
    // 2. Module-level latest record (from /scoring/{domainId}/module/{moduleName})
    const moduleLatest = selectModuleScoring(state, domainId, moduleName);
    if (moduleLatest?.module_score) {
        return moduleLatest.module_score;
    }
    return null;
};

/* ── Unified module records for trend calculation ──────────────────────────── */
export const selectModuleHistory = (state, domainId, moduleName) => {
    // Prefer module-level records from fetchModuleScoring (has proper history array)
    const moduleEntry = selectModuleEntry(state, domainId, moduleName);
    if (moduleEntry?.records && Array.isArray(moduleEntry.records) && moduleEntry.records.length > 0) {
        return [...moduleEntry.records].sort(
            (a, b) => new Date(b.created_at || b.scored_at || 0) - new Date(a.created_at || a.scored_at || 0)
        );
    }
    // Fall back to domain-level records
    const domainData = selectScoringByDomain(state, domainId);
    const allRecords = domainData?.records || domainData?.history || [];
    if (!Array.isArray(allRecords)) return [];
    return allRecords
        .filter((r) => r.module === moduleName || r.source_module === moduleName)
        .sort((a, b) => new Date(b.created_at || b.scored_at || 0) - new Date(a.created_at || a.scored_at || 0));
};

/* ── Module findings from whichever source is available ─────────────────────── */
export const selectModuleFindings = (state, domainId, moduleName) => {
    const moduleLatest = selectModuleScoring(state, domainId, moduleName);
    if (moduleLatest?.scored_findings) return moduleLatest.scored_findings;
    const domainData = selectScoringByDomain(state, domainId);
    if (!domainData?.scored_findings) return [];
    return domainData.scored_findings.filter(
        (f) => f.module === moduleName || f.source_module === moduleName
    );
};

/* ── BACKEND-DRIVEN SELECTORS (100% pure backend data, NO calculations) ────── */

/**
 * Get full module_score object from backend (risk, tier, findings_count, etc.)
 * Returns null if unavailable.
 */
export const selectModuleScoreData = (state, domainId, moduleName) => {
    return selectBackendModuleScore(state, domainId, moduleName);
};

/**
 * Get module risk score as a rounded integer (e.g., 37.23 → 37).
 * Returns 0 if unavailable.
 */
export const selectModuleRiskScore = (state, domainId, moduleName) => {
    const moduleScore = selectModuleScoreData(state, domainId, moduleName);
    const riskVal = moduleScore?.risk ?? moduleScore?.risk_score ?? 0;
    const num = Number(riskVal);
    return Number.isFinite(num) ? Math.round(num) : 0;
};

/**
 * Get module tier string (e.g., "MODERATE", "HEALTHY")
 * Returns null if unavailable (caller should show "Unavailable").
 */
export const selectModuleTier = (state, domainId, moduleName) => {
    const moduleScore = selectModuleScoreData(state, domainId, moduleName);
    const tier = moduleScore?.tier ?? moduleScore?.risk_level ?? moduleScore?.status_label;
    return tier || null;
};

/**
 * Get module trend object if backend provided one
 * Returns null if no trend data (empty state for UI).
 */
export const selectModuleTrend = (state, domainId, moduleName) => {
    const moduleScore = selectModuleScoreData(state, domainId, moduleName);
    const trend = moduleScore?.trend;
    if (trend && (trend.direction || trend.delta != null)) {
        return trend;
    }
    return null;
};

/**
 * Get company-wide overall risk score
 * Returns 0 if unavailable.
 */
export const selectCompanyOverallScore = (state, domainId) => {
    const domainData = selectScoringByDomain(state, domainId);
    const riskVal = domainData?.overall?.risk_score ?? 0;
    const num = Number(riskVal);
    return Number.isFinite(num) ? Math.round(num) : 0;
};

/**
 * Get company-wide overall tier
 * Returns null if unavailable.
 */
export const selectCompanyOverallTier = (state, domainId) => {
    const domainData = selectScoringByDomain(state, domainId);
    return domainData?.overall?.tier || null;
};

/**
 * Get company-wide overall trend if backend provided one
 * Returns null for empty state.
 */
export const selectCompanyOverallTrend = (state, domainId) => {
    const domainData = selectScoringByDomain(state, domainId);
    const trend = domainData?.overall?.trend;
    if (trend && (trend.direction || trend.delta != null)) {
        return trend;
    }
    return null;
};

/**
 * Get all module_scores keyed by moduleName (domain-level)
 * Returns empty object if unavailable.
 */
export const selectAllModuleScores = (state, domainId) => {
    const domainData = selectScoringByDomain(state, domainId);
    return domainData?.module_scores || {};
};

/* ── Company risk selectors (keyed by real companyId) ───────────────────── */

/** Full company risk payload: { company, score, contributions, history_90d } */
export const selectCompanyRisk        = (state, companyId) => state.scoring.byCompany[companyId]?.data || null;
export const selectCompanyRiskLoading = (state, companyId) => !!state.scoring.byCompany[companyId]?.loading;
export const selectCompanyRiskError   = (state, companyId) => state.scoring.byCompany[companyId]?.error || null;

/** Org-level risk score number (data.score.org_risk_score) — rounded integer */
export const selectCompanyRiskScore = (state, companyId) => {
    const val = selectCompanyRisk(state, companyId)?.score?.org_risk_score ?? 0;
    const n = Number(val);
    return Number.isFinite(n) ? Math.round(n) : 0;
};

/** Org-level tier string (data.score.tier) */
export const selectCompanyRiskTier = (state, companyId) => {
    return selectCompanyRisk(state, companyId)?.score?.tier || null;
};

/** 90-day history array (data.history_90d) */
export const selectCompanyRiskHistory = (state, companyId) => {
    return selectCompanyRisk(state, companyId)?.history_90d || [];
};

/** Per-domain contributions array (data.contributions) */
export const selectCompanyRiskContributions = (state, companyId) => {
    return selectCompanyRisk(state, companyId)?.contributions || [];
};

/**
 * Aggregates severity_breakdown across all modules for a domain.
 * Useful when byDomain is not populated (fetchModuleScoring path).
 * Returns { critical, high, medium, low }.
 */
export const selectAggregatedSeverityCounts = (state, domainId) => {
    const modules = state.scoring.byModule[domainId];
    if (!modules) return { critical: 0, high: 0, medium: 0, low: 0 };
    return Object.values(modules).reduce((acc, entry) => {
        const sb = entry?.latest?.module_score?.severity_breakdown;
        if (!sb) return acc;
        acc.critical += sb.critical ?? 0;
        acc.high     += sb.high     ?? 0;
        acc.medium   += sb.medium   ?? 0;
        acc.low      += sb.low      ?? 0;
        return acc;
    }, { critical: 0, high: 0, medium: 0, low: 0 });
};

/**
 * Aggregates all scored_findings from every cached module record for a domain.
 * Sorted descending by final_score. Useful for TopIssuesCard when byDomain is empty.
 */
export const selectAggregatedScoredFindings = (state, domainId) => {
    const modules = state.scoring.byModule[domainId];
    if (!modules) return [];
    const findings = Object.values(modules).flatMap(entry => entry?.latest?.scored_findings ?? []);
    return findings.sort((a, b) => (b.final_score ?? 0) - (a.final_score ?? 0));
};

export default scoringSlice.reducer;

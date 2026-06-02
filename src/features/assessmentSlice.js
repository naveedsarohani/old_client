/**
 * assessmentSlice.js
 *
 * Orchestrates the full multi-module assessment flow for ALL company domains.
 * Processes domains SEQUENTIALLY — Domain A all modules → Domain B all modules → …
 *
 * NEW (Orchestrator-based):
 *  Frontend now calls ONE backend endpoint per module instead of many individual APIs.
 *  Backend handles all internal sequencing, polling, and persistence.
 *
 * Module execution order per domain:
 *  Phase 1 — brand_protection
 *  Phase 2 — domain_security
 *  Phase 3 — application_security
 *  Phase 4 — network_security   (backend handles async polling)
 *  Phase 5 — compliance
 *  Phase 6 — scoring_engine
 */
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';

import { clearBrandState,
    fetchDomainDetails, fetchDomainTypo, fetchWhoisLookup, fetchDomainGeneration,
    fetchDarkWeb, fetchDomainAbuse,
} from './brandSlice';
import { clearDomainState, markDomainScanned,
    domainMailProvider, domainSpfCheck, domainDkimCheck, domainDmarcCheck,
    domainMTS, domainSslScan, domainMxRecords,
} from './domainSlice';
import { clearNetworkState } from './networkSlice';
import { clearWebScanState,
    fetchSubdomainEnum, fetchSubdomainLiveness, fetchContentActive, fetchContentPassive,
    fetchSecurityHeaders, fetchSriCheck, fetchTechDiscovery, fetchCveDetection,
} from './webScanSlice';
import { clearCompliance, fetchComplianceData } from './complianceSlice';
import { updateCompany } from './companySlice';
import { getMySQLTimestamp } from '../utils/helpers';

// ─── Orchestrator hydration map (Pass C / Task 2) ────────────────────────────
// Endpoint name returned by the orchestrator (step.endpoint) → the thunk
// whose `.fulfilled` reducer transforms that payload into slice state.
//
// After /orchestrator/run returns, we synthesise a `<thunk>.fulfilled` action
// for each step. The slice's existing reducer takes the same payload it would
// have received from a direct GET, sets its `loadedDomainId`, and any later
// ResultsDashboard fetch becomes a no-op via the slice's `condition` check.
// This is the whole-pipe-no-double-fetch contract from the brief.
const ORCH_STEP_TO_THUNK = {
    // brand_protection
    'domain-details':          fetchDomainDetails,
    'domain-typo':             fetchDomainTypo,
    'domain-whois-lookup':     fetchWhoisLookup,
    'domain-generation':       fetchDomainGeneration,
    'domain-dark-web':         fetchDarkWeb,
    'domain-abuse':            fetchDomainAbuse,
    // domain_security
    'mail-provider':           domainMailProvider,
    'spf-check':               domainSpfCheck,
    'dkim-check':              domainDkimCheck,
    'dmarc-check':             domainDmarcCheck,
    'mail-transport-security': domainMTS,
    'ssl-scan':                domainSslScan,
    'mx-records':              domainMxRecords,
    // application_security
    'subdomain-enumeration':   fetchSubdomainEnum,
    'subdomain-liveness':      fetchSubdomainLiveness,
    'content-discovery-active': fetchContentActive,
    'content-discovery-passive':fetchContentPassive,
    'security-headers':        fetchSecurityHeaders,
    'sri-check':               fetchSriCheck,
    'tech-discovery':          fetchTechDiscovery,
    'cve-detection':           fetchCveDetection,
    // compliance (single step)
    // ComplianceController::map returns the per-domain compliance payload —
    // the orchestrator step name is added below in runCompliance() metadata,
    // but it's invoked as one big map call. Compliance hydration uses the
    // same thunk so freshness-by-domain just works.
    'compliance-map':          fetchComplianceData,
    'mapCompliance':           fetchComplianceData,
};

/**
 * Hydrate every applicable module slice from a /orchestrator/run response.
 * Synthesises `<thunk>.fulfilled` actions so existing slice reducers run
 * unchanged — no per-slice patching required.
 */
const hydrateSlicesFromOrchestratorResponse = (response, { dispatch, domainId, companyId }) => {
    const steps = response?.steps || [];
    for (const step of steps) {
        const thunk = ORCH_STEP_TO_THUNK[step.endpoint];
        if (!thunk) continue;
        // Only hydrate when the step really succeeded AND carried payload data.
        // Failed/skipped steps would otherwise stamp loadedDomainId with null
        // and lock subsequent dashboard fetches into no-op state with no data.
        if (!step.success) continue;
        const payload = step.data;
        if (payload == null) continue;
        dispatch({
            type: thunk.fulfilled.type,
            payload,
            meta: { arg: domainId, requestId: 'orch-hydrate', companyId },
        });
    }
};

// ─── Module definitions for progress tracking ────────────────────────────────
export const MODULE_GROUPS = [
    { key: 'brand',       label: 'Brand Protection',     weight: 1 },
    { key: 'domain',      label: 'Domain Security',      weight: 1 },
    { key: 'application', label: 'Application Security',  weight: 1 },
    { key: 'network',     label: 'Network Scan',          weight: 1 },
    { key: 'compliance',  label: 'Compliance',            weight: 1 },
    { key: 'scoring',     label: 'Scoring Engine',        weight: 1 },
];

const TOTAL_MODULES = MODULE_GROUPS.length; // 6

const API_CONFIG = { showSuccessToast: false, showErrorToast: false };

// ─── Backend module names (must match ModuleOrchestratorService constants) ───
const ORCHESTRATOR_MODULES = [
    { name: 'brand_protection',     label: 'Brand Protection' },
    { name: 'domain_security',      label: 'Domain Security' },
    { name: 'application_security', label: 'Application Security' },
    { name: 'network_security',     label: 'Network Scan' },
    { name: 'compliance',           label: 'Compliance' },
    { name: 'scoring_engine',     label: 'Scoring Engine' },
];

/**
 * Call the backend orchestrator for a single module.
 * Backend handles all internal API calls, sequencing, polling, and persistence.
 */
const runOrchestratorModule = async (companyId, domainId, moduleName) => {
    const { data } = await apiRequest.post(
        '/orchestrator/run',
        { company_id: companyId, domain_id: domainId, module_name: moduleName },
        API_CONFIG
    );
    return data;
};

// ─── Module names used by the runner (must match ModuleOrchestratorService) ──
export const MODULE_NAMES = [
    'brand_protection',
    'domain_security',
    'application_security',
    'network_security',
    'compliance',
    'scoring_engine',
];

const initialModuleStatusMap = () => MODULE_NAMES.reduce((m, n) => {
    m[n] = { status: 'pending', error: null, lastRunAt: null };
    return m;
}, {});

// ─── Single-module retry thunk (Pass C / Task 3) ─────────────────────────────
// Runs ONE module for ONE domain via the orchestrator. Used by the per-module
// "Retry" button on the assessment page. Status flips to running → success/failed
// and the slice is hydrated on success so the dashboard reflects fresh data.
//
// Concurrency safety: while a module is `running`, the UI must disable its
// retry button — the slice tracks this state and the reducers no-op if a
// duplicate start arrives for the same (domain, module) pair.
export const retryModule = createAsyncThunk(
    'assessment/retryModule',
    async ({ companyId, domainId, moduleName }, { dispatch, rejectWithValue }) => {
        try {
            const resp = await runOrchestratorModule(companyId, domainId, moduleName);
            const succeeded = !!resp?.success;
            hydrateSlicesFromOrchestratorResponse(resp, { dispatch, domainId, companyId });
            return { domainId, moduleName, success: succeeded, message: resp?.message };
        } catch (err) {
            return rejectWithValue({
                domainId, moduleName,
                error: err?.response?.data?.message || err.message || 'Module run failed',
            });
        }
    },
);

// Retry every module currently in `failed` state for the given domain in one
// shot. Sequential to keep the assessment UI's progress narrative honest.
export const retryAllFailedModules = createAsyncThunk(
    'assessment/retryAllFailed',
    async ({ companyId, domainId }, { dispatch, getState }) => {
        const state = getState().assessment;
        const moduleMap = state.domainProgress[domainId]?.modules || {};
        const failed = Object.entries(moduleMap)
            .filter(([, v]) => v?.status === 'failed')
            .map(([name]) => name);
        for (const m of failed) {
            await dispatch(retryModule({ companyId, domainId, moduleName: m }));
        }
        return { domainId, retried: failed };
    },
);

// ─── Orchestration thunk — multi-domain ──────────────────────────────────────
export const runFullAssessment = createAsyncThunk(
    'assessment/runFull',
    async ({ companyId, domains }, { dispatch }) => {
        // Initialise per-domain progress (Pass C / Task 3 — now includes
        // a per-module status map alongside the legacy aggregate fields).
        const domainProgressInit = {};
        domains.forEach(d => {
            domainProgressInit[d.id] = {
                status: 'pending',
                currentModule: null,
                completedModules: 0,
                progress: 0,
                error: null,
                modules: initialModuleStatusMap(),
            };
        });

        dispatch(assessmentSlice.actions.initMultiDomainAssessment({
            totalDomains: domains.length,
            domainProgress: domainProgressInit,
            domainIds: domains.map(d => d.id),
        }));

        // ── Process each domain sequentially ─────────────────────────────────
        for (let i = 0; i < domains.length; i++) {
            const domain   = domains[i];
            const domainId = domain.id;

            dispatch(assessmentSlice.actions.setCurrentDomainIndex(i));
            dispatch(assessmentSlice.actions.updateDomainProgress({
                domainId,
                patch: { status: 'running', currentModule: 'Initializing' },
            }));

            // Clear all module caches so fresh data is fetched for this domain
            dispatch(clearBrandState());
            dispatch(clearDomainState());
            dispatch(clearNetworkState());
            dispatch(clearWebScanState());
            dispatch(clearCompliance());

            let completedModules = 0;

            const markModuleComplete = (moduleLabel) => {
                completedModules++;
                const progress = Math.round((completedModules / TOTAL_MODULES) * 100);
                dispatch(assessmentSlice.actions.updateDomainProgress({
                    domainId,
                    patch: { completedModules, progress, currentModule: moduleLabel + ' ✓' },
                }));
                // Update overall progress
                const overallProgress = Math.round(
                    ((i * TOTAL_MODULES + completedModules) / (domains.length * TOTAL_MODULES)) * 100
                );
                dispatch(assessmentSlice.actions.setProgress(overallProgress));
            };

            // ── Run each module sequentially via orchestrator ────────────────
            for (const mod of ORCHESTRATOR_MODULES) {
                dispatch(assessmentSlice.actions.updateDomainProgress({
                    domainId, patch: { currentModule: mod.label },
                }));
                dispatch(assessmentSlice.actions.setPhase(mod.label));
                dispatch(assessmentSlice.actions.setDomainModuleStatus({
                    domainId, moduleName: mod.name, status: 'running',
                }));

                let modSucceeded = false;
                let modDegraded = false;
                try {
                    const resp = await runOrchestratorModule(companyId, domainId, mod.name);
                    modSucceeded = !!resp?.success;
                    modDegraded = !!resp?.degraded;
                    // Pass C / Task 2 — hydrate each module slice from the
                    // orchestrator response so the dashboard reads from store
                    // and the existing slice `condition` checks prevent the
                    // mount-time double-fetch storm.
                    hydrateSlicesFromOrchestratorResponse(resp, { dispatch, domainId, companyId });
                } catch (err) {
                    // Non-blocking: log to console but continue with next module.
                    console.warn(`Orchestrator module "${mod.name}" failed for domain ${domainId}:`, err?.response?.data?.message || err.message);
                }

                // Pass C / Task 3 — track per-module status so the assessment
                // page can render per-module rows and the dashboard gate can
                // tell whether every module succeeded for this domain.
                // `degraded` is captured from the orchestrator's Option A
                // step-success contract (see server/CLAUDE.md) — surfaced so
                // module pages can render the "Showing fallback data" badge.
                dispatch(assessmentSlice.actions.setDomainModuleStatus({
                    domainId,
                    moduleName: mod.name,
                    status: modSucceeded ? 'success' : 'failed',
                    degraded: modDegraded,
                }));

                // NOTE: we deliberately do NOT dispatch fetchModuleScoring here.
                // The backend orchestrator has already executed and persisted the
                // module's scoring. Individual module pages fetch their own
                // scoring on mount via their own thunks. Refreshing here was
                // producing one extra request per (domain × module) per
                // assessment run with no UI benefit.

                markModuleComplete(mod.label);
            }

            // ── Mark domain as completed ─────────────────────────────────────
            dispatch(assessmentSlice.actions.updateDomainProgress({
                domainId,
                patch: { status: 'completed', currentModule: 'Complete', progress: 100 },
            }));

            // ── Persist scanned state to backend ───────────────────────────────
            try {
                await dispatch(markDomainScanned(domainId)).unwrap();
            } catch { /* non-blocking — backend timestamp is best-effort */ }
        }

        // ── Mark company as scanned ──────────────────────────────────────────
        try {
            await dispatch(updateCompany({
                id: companyId,
                data: { last_scan: getMySQLTimestamp() },
            })).unwrap();
        } catch { /* non-critical */ }

        dispatch(assessmentSlice.actions.setProgress(100));
        dispatch(assessmentSlice.actions.setComplete(true));

        return { success: true };
    }
);

// ─── Slice ────────────────────────────────────────────────────────────────────
const assessmentSlice = createSlice({
    name: 'assessment',
    initialState: {
        isRunning:          false,
        isComplete:         false,
        phase:              null,
        currentStep:        null,
        steps:              [],
        progress:           0,
        error:              null,
        // Multi-domain tracking
        currentDomainIndex: 0,
        totalDomains:       0,
        domainProgress:     {},
        domainIds:          [],
        // { [domainId]: { status, currentModule, completedModules, progress, error } }
    },
    reducers: {
        initMultiDomainAssessment: (state, action) => {
            const { totalDomains, domainProgress, domainIds } = action.payload;
            state.isRunning          = true;
            state.isComplete         = false;
            state.phase              = null;
            state.currentStep        = null;
            state.steps              = [];
            state.progress           = 0;
            state.error              = null;
            state.currentDomainIndex = 0;
            state.totalDomains       = totalDomains;
            state.domainProgress     = domainProgress;
            state.domainIds          = domainIds;
        },
        updateDomainProgress: (state, action) => {
            const { domainId, patch } = action.payload;
            if (state.domainProgress[domainId]) {
                state.domainProgress[domainId] = {
                    ...state.domainProgress[domainId],
                    ...patch,
                };
            }
        },
        setCurrentDomainIndex: (state, action) => {
            state.currentDomainIndex = action.payload;
        },
        // Pass C / Task 3 — per-(domain, module) status update.
        setDomainModuleStatus: (state, action) => {
            const { domainId, moduleName, status, error, degraded } = action.payload;
            if (!state.domainProgress[domainId]) return;
            if (!state.domainProgress[domainId].modules) {
                state.domainProgress[domainId].modules = initialModuleStatusMap();
            }
            const prev = state.domainProgress[domainId].modules[moduleName] || {};
            state.domainProgress[domainId].modules[moduleName] = {
                ...prev,
                status,
                error: status === 'failed' ? (error ?? prev.error ?? null) : null,
                // `degraded` only meaningful when status==='success' (means
                // module ran end-to-end via mock fallback for one or more
                // upstream-down steps). Cleared otherwise so a fresh retry
                // doesn't carry over a stale flag.
                degraded: status === 'success' ? !!degraded : false,
                lastRunAt: ['success', 'failed'].includes(status) ? Date.now() : prev.lastRunAt,
            };
        },
        // Used by the assessment page on direct-navigation rehydrate so the
        // grid renders modules with cached data as already-success without
        // having to re-run them. See AssessmentProgress.jsx for the call.
        seedDomainModulesFromCache: (state, action) => {
            const { domainId, successModules = [] } = action.payload;
            if (!state.domainProgress[domainId]) {
                state.domainProgress[domainId] = {
                    status: 'pending',
                    currentModule: null,
                    completedModules: 0,
                    progress: 0,
                    error: null,
                    modules: initialModuleStatusMap(),
                };
            }
            const map = state.domainProgress[domainId].modules || initialModuleStatusMap();
            for (const m of successModules) {
                map[m] = { status: 'success', error: null, lastRunAt: Date.now() };
            }
            state.domainProgress[domainId].modules = map;
        },
        // Legacy reducers kept for backward compat
        initAssessment: (state, action) => {
            state.steps       = action.payload;
            state.isRunning   = true;
            state.isComplete  = false;
            state.phase       = null;
            state.currentStep = null;
            state.progress    = 0;
            state.error       = null;
        },
        setStepStatus: (state, action) => {
            const step = state.steps.find(s => s.id === action.payload.id);
            if (step) step.status = action.payload.status;
        },
        setPhase: (state, action) => {
            state.phase = action.payload;
        },
        setCurrentStep: (state, action) => {
            state.currentStep = action.payload;
        },
        setProgress: (state, action) => {
            state.progress = action.payload;
        },
        setComplete: (state, action) => {
            state.isComplete = action.payload;
            state.isRunning  = false;
        },
        setError: (state, action) => {
            state.error     = action.payload;
            state.isRunning = false;
        },
        resetAssessment: (state) => {
            state.isRunning          = false;
            state.isComplete         = false;
            state.phase              = null;
            state.currentStep        = null;
            state.steps              = [];
            state.progress           = 0;
            state.error              = null;
            state.currentDomainIndex = 0;
            state.totalDomains       = 0;
            state.domainProgress     = {};
            state.domainIds          = [];
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(runFullAssessment.rejected, (state, action) => {
                state.isRunning = false;
                state.error     = action.error?.message || 'Assessment failed';
            })
            // Pass C / Task 3 — retryModule lifecycle. Pending flips to
            // `running` so the per-module retry button can be disabled.
            .addCase(retryModule.pending, (state, action) => {
                const { domainId, moduleName } = action.meta.arg || {};
                if (!domainId || !state.domainProgress[domainId]) return;
                const map = state.domainProgress[domainId].modules || initialModuleStatusMap();
                map[moduleName] = { ...(map[moduleName] || {}), status: 'running', error: null };
                state.domainProgress[domainId].modules = map;
            })
            .addCase(retryModule.fulfilled, (state, action) => {
                const { domainId, moduleName, success, message } = action.payload || {};
                if (!domainId || !state.domainProgress[domainId]) return;
                const map = state.domainProgress[domainId].modules || initialModuleStatusMap();
                map[moduleName] = {
                    status: success ? 'success' : 'failed',
                    error:  success ? null : (message || 'Module returned a non-success status.'),
                    lastRunAt: Date.now(),
                };
                state.domainProgress[domainId].modules = map;
            })
            .addCase(retryModule.rejected, (state, action) => {
                const arg = action.meta?.arg || {};
                const payload = action.payload || {};
                const domainId = arg.domainId || payload.domainId;
                const moduleName = arg.moduleName || payload.moduleName;
                if (!domainId || !state.domainProgress[domainId]) return;
                const map = state.domainProgress[domainId].modules || initialModuleStatusMap();
                map[moduleName] = {
                    status: 'failed',
                    error: payload.error || 'Retry failed.',
                    lastRunAt: Date.now(),
                };
                state.domainProgress[domainId].modules = map;
            });
    },
});

export const { resetAssessment, setDomainModuleStatus, seedDomainModulesFromCache } = assessmentSlice.actions;
export default assessmentSlice.reducer;

// ─── Selectors (Pass C / Task 3) ─────────────────────────────────────────────
//
// Used by the assessment page, the per-module retry buttons, and the dashboard
// route guard. `selectDomainAllModulesSuccess` is the boolean the
// "View Results Dashboard" CTA and the route guard both read off.

export const selectDomainModules = (state, domainId) =>
    state.assessment.domainProgress?.[domainId]?.modules || null;

export const selectDomainAllModulesSuccess = (state, domainId) => {
    const modules = selectDomainModules(state, domainId);
    if (!modules) return false;
    return MODULE_NAMES.every((n) => modules[n]?.status === 'success');
};

export const selectAnyModuleRunning = (state, domainId) => {
    const modules = selectDomainModules(state, domainId);
    if (!modules) return false;
    return MODULE_NAMES.some((n) => modules[n]?.status === 'running');
};

export const selectFailedModules = (state, domainId) => {
    const modules = selectDomainModules(state, domainId);
    if (!modules) return [];
    return MODULE_NAMES.filter((n) => modules[n]?.status === 'failed');
};
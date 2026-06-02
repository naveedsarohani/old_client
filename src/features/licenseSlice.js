import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';
import { ExtractAndFormatErrors } from '../utils/helpers';
import toast from 'react-hot-toast';

/**
 * licenseSlice — customer-side license state + application workflow.
 *
 * Mirrors the three backend endpoints from Pass A (Task 1 backend):
 *   GET  /api/license-types
 *   GET  /api/licenses/company/{companyId}
 *   POST /api/licenses/apply
 *
 * State machine (driven by the company-status response):
 *   has_license:true  → license:{...}                → render "active" card
 *   pending app       → application:{status:pending} → render "under review"
 *   rejected app      → application:{status:rejected}→ render "rejected + re-apply"
 *   neither           → application:null             → render "no license yet — apply"
 */

export const fetchLicenseTypes = createAsyncThunk(
    'license/fetchTypes',
    async (_, { rejectWithValue }) => {
        try {
            return (await apiRequest.get('/license-types')).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const fetchCompanyLicense = createAsyncThunk(
    'license/fetchCompanyLicense',
    async (companyId, { rejectWithValue }) => {
        try {
            return (await apiRequest.get(`/licenses/company/${companyId}`)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const applyForLicense = createAsyncThunk(
    'license/apply',
    async ({ company_id, license_type_slug, message, kind }, { rejectWithValue }) => {
        try {
            const res = await apiRequest.post(
                '/licenses/apply',
                { company_id, license_type_slug, message, kind },
                { showSuccessToast: false }
            );
            return res.data;
        } catch (error) {
            // 409 (already pending / already licensed) is a legitimate user-facing
            // outcome, not a crash. Surface the existing application/license so the
            // UI can reconcile without an extra fetch.
            return rejectWithValue(error.response?.data);
        }
    }
);

// Pass I / Workstream A — license-context single-source-of-truth.
// Returns { license, modules: { included, enabled } }. Used by sidebar,
// dashboard, assessment, and per-module route guards.
export const fetchLicenseContext = createAsyncThunk(
    'license/fetchContext',
    async (_, { rejectWithValue }) => {
        try {
            return (await apiRequest.get('/me/license-context')).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

// Pass I / Workstream B — customer cancels their own pending application.
export const cancelLicenseApplication = createAsyncThunk(
    'license/cancelApplication',
    async (applicationId, { rejectWithValue, dispatch }) => {
        try {
            const res = await apiRequest.delete(
                `/licenses/applications/${applicationId}`,
                { showSuccessToast: false }
            );
            return res.data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

const initialState = {
    types:           [],          // catalog from /license-types
    typesLoading:    false,
    typesLoaded:     false,
    typesError:      null,

    hasLicense:      null,        // tri-state until hydrated: null = unknown, true/false after fetch
    license:         null,        // active or thin-expired license object
    application:     null,        // latest application (any status) or null
    statusLoading:   false,
    statusLoaded:    false,
    statusError:     null,
    statusCompanyId: null,        // which company the current state belongs to

    applying:        false,
    applyError:      null,
    applyErrors:     {},          // field-level validation errors

    // Pass I / Workstream A — license-context (the central selector source).
    context: {
        license:        null,                    // { status, plan_id, plan_name, ... }
        included:       [],                      // modules in the plan
        enabled:        [],                      // modules currently enabled
        loaded:         false,
        loading:        false,
        error:          null,
    },
};

const licenseSlice = createSlice({
    name: 'license',
    initialState,
    reducers: {
        resetLicenseStatus(state) {
            state.hasLicense    = null;
            state.license       = null;
            state.application   = null;
            state.statusLoaded  = false;
            state.statusError   = null;
            state.statusCompanyId = null;
        },
        clearApplyError(state) {
            state.applyError  = null;
            state.applyErrors = {};
        },
    },
    extraReducers: (builder) => {
        builder
            // ── license-types catalog ──────────────────────────────────
            .addCase(fetchLicenseTypes.pending, (state) => {
                state.typesLoading = true;
                state.typesError   = null;
            })
            .addCase(fetchLicenseTypes.fulfilled, (state, action) => {
                state.typesLoading = false;
                state.typesLoaded  = true;
                state.types        = action.payload?.data || [];
            })
            .addCase(fetchLicenseTypes.rejected, (state, action) => {
                state.typesLoading = false;
                state.typesError   = action.payload?.message || 'Failed to load license plans.';
            })

            // ── company license-state ──────────────────────────────────
            .addCase(fetchCompanyLicense.pending, (state, action) => {
                state.statusLoading   = true;
                state.statusError     = null;
                state.statusCompanyId = action.meta.arg;
            })
            .addCase(fetchCompanyLicense.fulfilled, (state, action) => {
                state.statusLoading = false;
                state.statusLoaded  = true;
                state.hasLicense    = !!action.payload?.has_license;
                state.license       = action.payload?.license || null;
                state.application   = action.payload?.application || null;
            })
            .addCase(fetchCompanyLicense.rejected, (state, action) => {
                state.statusLoading = false;
                state.statusError   = action.payload?.message || 'Failed to load license status.';
            })

            // ── apply ──────────────────────────────────────────────────
            .addCase(applyForLicense.pending, (state) => {
                state.applying    = true;
                state.applyError  = null;
                state.applyErrors = {};
            })
            .addCase(applyForLicense.fulfilled, (state, action) => {
                state.applying    = false;
                state.application = action.payload?.application || state.application;
                toast.success(action.payload?.message || 'License application submitted.');
            })
            // ── license-context (Workstream A) ─────────────────────────
            .addCase(fetchLicenseContext.pending, (state) => {
                state.context.loading = true;
                state.context.error   = null;
            })
            .addCase(fetchLicenseContext.fulfilled, (state, action) => {
                state.context.loading  = false;
                state.context.loaded   = true;
                state.context.license  = action.payload?.license  || null;
                state.context.included = action.payload?.modules?.included || [];
                state.context.enabled  = action.payload?.modules?.enabled  || [];
            })
            .addCase(fetchLicenseContext.rejected, (state, action) => {
                state.context.loading = false;
                state.context.error   = action.payload?.message || 'Could not load license context.';
            })

            // ── cancel application (Workstream B) ──────────────────────
            .addCase(cancelLicenseApplication.fulfilled, (state, action) => {
                // Reflect the new status on the cached `application`
                // so the License page re-renders without a re-fetch.
                const updated = action.payload?.application;
                if (updated && state.application?.id === updated.id) {
                    state.application = {
                        ...state.application,
                        status: updated.status,
                    };
                }
                toast.success(action.payload?.message || 'Application cancelled.');
            })

            .addCase(applyForLicense.rejected, (state, action) => {
                state.applying = false;
                const payload  = action.payload || {};
                // 409 → server returns either {application:{...}} or {license_status,plan}.
                // Reconcile UI so the user sees the actual state instead of a generic error.
                if (payload.application) {
                    state.application = payload.application;
                }
                state.applyError  = payload.message || 'Could not submit the license application.';
                state.applyErrors = ExtractAndFormatErrors(payload.errors || {});
                // Don't toast the 409 — the page will render the resulting state.
                if (!payload.application && !payload.license_status) {
                    toast.error(state.applyError);
                }
            });
    },
});

export const { resetLicenseStatus, clearApplyError } = licenseSlice.actions;
export default licenseSlice.reducer;

// ── selectors ─────────────────────────────────────────────────────────

export const selectLicenseTypes        = (s) => s.license.types;
export const selectLicenseTypesLoading = (s) => s.license.typesLoading;

export const selectLicenseStatusLoading = (s) => s.license.statusLoading;
export const selectLicenseStatusLoaded  = (s) => s.license.statusLoaded;
export const selectHasActiveLicense     = (s) => s.license.hasLicense === true;
export const selectLicense              = (s) => s.license.license;
export const selectLicenseApplication   = (s) => s.license.application;
export const selectApplicationStatus    = (s) => s.license.application?.status || null;

export const selectApplying     = (s) => s.license.applying;
export const selectApplyError   = (s) => s.license.applyError;
export const selectApplyErrors  = (s) => s.license.applyErrors;

// ── License context selectors (Pass I / Workstream A) ────────────────
// THE central source of truth for "which modules can this customer see".
// Every nav / dashboard / module-page gating decision reads through these.
export const selectLicenseContext       = (s) => s.license.context;
export const selectLicenseContextLoaded = (s) => s.license.context.loaded;
export const selectIncludedModules      = (s) => s.license.context.included;
export const selectEnabledModules       = (s) => s.license.context.enabled;
export const selectIsModuleEnabled      = (moduleName) => (s) =>
    Array.isArray(s.license.context.enabled) && s.license.context.enabled.includes(moduleName);

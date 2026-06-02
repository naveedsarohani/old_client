import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const fetchAllCompanies = createAsyncThunk('admin/fetchAllCompanies',
    async (_, { rejectWithValue }) => {
        try {
            return (await apiRequest.get('/admin/companies')).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const adminCreateCompany = createAsyncThunk('admin/createCompany',
    async (data, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/admin/companies', data)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const adminUpdateCompany = createAsyncThunk('admin/updateCompany',
    async ({ id, data }, { rejectWithValue }) => {
        try {
            return (await apiRequest.put(`/admin/companies/${id}`, data)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const adminDeleteCompany = createAsyncThunk('admin/deleteCompany',
    async (id, { rejectWithValue }) => {
        try {
            await apiRequest.delete(`/admin/companies/${id}`);
            return { id };
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const fetchAllUsers = createAsyncThunk('admin/fetchAllUsers',
    async (_, { rejectWithValue }) => {
        try {
            return (await apiRequest.get('/admin/users')).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const adminCreateUser = createAsyncThunk('admin/createUser',
    async (data, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/admin/users', data)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const adminUpdateUser = createAsyncThunk('admin/updateUser',
    async ({ id, data }, { rejectWithValue }) => {
        try {
            return (await apiRequest.put(`/admin/users/${id}`, data)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const adminDeleteUser = createAsyncThunk('admin/deleteUser',
    async (id, { rejectWithValue }) => {
        try {
            await apiRequest.delete(`/admin/users/${id}`);
            return { id };
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const adminResetUserPassword = createAsyncThunk('admin/resetUserPassword',
    async ({ id, data }, { rejectWithValue }) => {
        try {
            return (await apiRequest.post(`/admin/users/${id}/reset-password`, data)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const fetchGlobalIssues = createAsyncThunk('admin/fetchGlobalIssues',
    async (params, { rejectWithValue }) => {
        try {
            return (await apiRequest.get('/issues', { params })).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const fetchIssueStatistics = createAsyncThunk('admin/fetchIssueStatistics',
    async (_, { rejectWithValue }) => {
        try {
            return (await apiRequest.get('/issues/statistics')).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const fetchScanTrends = createAsyncThunk('admin/fetchScanTrends',
    async (_, { rejectWithValue }) => {
        try {
            return (await apiRequest.get('/scans/trends')).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const updateIssueStatus = createAsyncThunk('admin/updateIssueStatus',
    async ({ id, status }, { rejectWithValue }) => {
        try {
            return (await apiRequest.patch(`/issue/${id}/status`, { status })).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

// ── Admin escalation views (cross-tenant alerts + tickets) ────────────────
//
// These thunks hit the AdminEscalationController endpoints registered in
// routes/api.php under /account-admin/* (customer org-scoped). They are
// the canonical source of truth for the AdminOverview / AdminAlerts /
// AdminTickets pages — frontends should NEVER aggregate per-company
// /companies/{id}/alerts calls to fake a cross-tenant view.
//
// Note: /api/admin/* is now reserved for the separate platform admin
// portal (the /admin React app) — the customer client does NOT call
// /api/admin/*; this slice uses /account-admin/* instead.

export const fetchAdminEscalationOverview = createAsyncThunk(
    'admin/fetchEscalationOverview',
    async (_, { rejectWithValue }) => {
        try {
            return (await apiRequest.get('/account-admin/escalations', { showSuccessToast: false, showErrorToast: false })).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    },
);

export const fetchAdminAlerts = createAsyncThunk(
    'admin/fetchAdminAlerts',
    async (params = {}, { rejectWithValue }) => {
        try {
            return (await apiRequest.get('/account-admin/alerts', {
                params,
                showSuccessToast: false,
                showErrorToast: false,
            })).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    },
);

export const fetchAdminAlertStats = createAsyncThunk(
    'admin/fetchAdminAlertStats',
    async (_, { rejectWithValue }) => {
        try {
            return (await apiRequest.get('/account-admin/alerts/stats', { showSuccessToast: false, showErrorToast: false })).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    },
);

export const fetchAdminTickets = createAsyncThunk(
    'admin/fetchAdminTickets',
    async (params = {}, { rejectWithValue }) => {
        try {
            return (await apiRequest.get('/account-admin/tickets', {
                params,
                showSuccessToast: false,
                showErrorToast: false,
            })).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    },
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const adminSlice = createSlice({
    name: 'admin',
    initialState: {
        companies:  [],
        users:      [],
        issues:     [],
        issueStats: null,
        scanTrends: [],
        // Cross-tenant escalation views — separate from per-company alerts
        // so the AdminOverview can render without colliding with the
        // company-scoped alerts slice.
        adminAlerts:      [],
        adminAlertsMeta:  null,
        adminAlertStats:  null,
        adminTickets:     [],
        adminTicketsMeta: null,
        escalationOverview: null,
        loading: {
            companies:  false,
            users:      false,
            issues:     false,
            issueStats: false,
            scanTrends: false,
            adminAlerts:        false,
            adminAlertStats:    false,
            adminTickets:       false,
            escalationOverview: false,
        },
        errors: {
            companies: null,
            users:     null,
            issues:    null,
            adminAlerts:        null,
            adminTickets:       null,
            escalationOverview: null,
        },
    },
    reducers: {
        clearAdminErrors: (state) => {
            state.errors = {
                companies: null, users: null, issues: null,
                adminAlerts: null, adminTickets: null, escalationOverview: null,
            };
        },
    },
    extraReducers: (builder) => {
        builder
            // ── Companies ──────────────────────────────────────────────────
            .addCase(fetchAllCompanies.pending,  (state) => { state.loading.companies = true;  state.errors.companies = null; })
            .addCase(fetchAllCompanies.fulfilled,(state, action) => {
                state.loading.companies = false;
                state.companies = action.payload?.data ?? action.payload ?? [];
            })
            .addCase(fetchAllCompanies.rejected, (state, action) => { state.loading.companies = false; state.errors.companies = action.payload?.message ?? 'Failed to load companies'; })

            .addCase(adminCreateCompany.pending,  (state) => { state.loading.companies = true; })
            .addCase(adminCreateCompany.fulfilled,(state, action) => {
                state.loading.companies = false;
                const created = action.payload?.data ?? action.payload;
                if (created) state.companies.push(created);
            })
            .addCase(adminCreateCompany.rejected, (state) => { state.loading.companies = false; })

            .addCase(adminUpdateCompany.pending,  (state) => { state.loading.companies = true; })
            .addCase(adminUpdateCompany.fulfilled,(state, action) => {
                state.loading.companies = false;
                const updated = action.payload?.data ?? action.payload;
                if (updated?.id) {
                    const idx = state.companies.findIndex((c) => c.id === updated.id);
                    if (idx !== -1) state.companies[idx] = { ...state.companies[idx], ...updated };
                }
            })
            .addCase(adminUpdateCompany.rejected, (state) => { state.loading.companies = false; })

            .addCase(adminDeleteCompany.pending,  (state) => { state.loading.companies = true; })
            .addCase(adminDeleteCompany.fulfilled,(state, action) => {
                state.loading.companies = false;
                state.companies = state.companies.filter((c) => c.id !== action.payload.id);
            })
            .addCase(adminDeleteCompany.rejected, (state) => { state.loading.companies = false; })

            // ── Users ──────────────────────────────────────────────────────
            .addCase(fetchAllUsers.pending,  (state) => { state.loading.users = true; state.errors.users = null; })
            .addCase(fetchAllUsers.fulfilled,(state, action) => {
                state.loading.users = false;
                state.users = action.payload?.data ?? action.payload ?? [];
            })
            .addCase(fetchAllUsers.rejected, (state, action) => { state.loading.users = false; state.errors.users = action.payload?.message ?? 'Failed to load users'; })

            .addCase(adminCreateUser.pending,  (state) => { state.loading.users = true; })
            .addCase(adminCreateUser.fulfilled,(state, action) => {
                state.loading.users = false;
                const created = action.payload?.data ?? action.payload;
                if (created) state.users.push(created);
            })
            .addCase(adminCreateUser.rejected, (state) => { state.loading.users = false; })

            .addCase(adminUpdateUser.pending,  (state) => { state.loading.users = true; })
            .addCase(adminUpdateUser.fulfilled,(state, action) => {
                state.loading.users = false;
                const updated = action.payload?.data ?? action.payload;
                if (updated?.id) {
                    const idx = state.users.findIndex((u) => u.id === updated.id);
                    if (idx !== -1) state.users[idx] = { ...state.users[idx], ...updated };
                }
            })
            .addCase(adminUpdateUser.rejected, (state) => { state.loading.users = false; })

            .addCase(adminDeleteUser.pending,  (state) => { state.loading.users = true; })
            .addCase(adminDeleteUser.fulfilled,(state, action) => {
                state.loading.users = false;
                state.users = state.users.filter((u) => u.id !== action.payload.id);
            })
            .addCase(adminDeleteUser.rejected, (state) => { state.loading.users = false; })

            .addCase(adminResetUserPassword.pending,  (state) => { state.loading.users = true; })
            .addCase(adminResetUserPassword.fulfilled,(state) => { state.loading.users = false; })
            .addCase(adminResetUserPassword.rejected, (state) => { state.loading.users = false; })

            // ── Issues ─────────────────────────────────────────────────────
            .addCase(fetchGlobalIssues.pending,  (state) => { state.loading.issues = true; state.errors.issues = null; })
            .addCase(fetchGlobalIssues.fulfilled,(state, action) => {
                state.loading.issues = false;
                state.issues = action.payload?.data ?? action.payload ?? [];
            })
            .addCase(fetchGlobalIssues.rejected, (state, action) => { state.loading.issues = false; state.errors.issues = action.payload?.message ?? 'Failed to load issues'; })

            .addCase(fetchIssueStatistics.pending,  (state) => { state.loading.issueStats = true; })
            .addCase(fetchIssueStatistics.fulfilled,(state, action) => {
                state.loading.issueStats = false;
                state.issueStats = action.payload?.data ?? action.payload;
            })
            .addCase(fetchIssueStatistics.rejected, (state) => { state.loading.issueStats = false; })

            // ── Scan Trends ────────────────────────────────────────────────
            .addCase(fetchScanTrends.pending,  (state) => { state.loading.scanTrends = true; })
            .addCase(fetchScanTrends.fulfilled,(state, action) => {
                state.loading.scanTrends = false;
                state.scanTrends = action.payload?.data ?? action.payload ?? [];
            })
            .addCase(fetchScanTrends.rejected, (state) => { state.loading.scanTrends = false; })

            // ── Issue Status Override ──────────────────────────────────────
            .addCase(updateIssueStatus.fulfilled,(state, action) => {
                const updated = action.payload?.data ?? action.payload;
                if (updated?.id) {
                    const idx = state.issues.findIndex((i) => i.id === updated.id);
                    if (idx !== -1) state.issues[idx] = { ...state.issues[idx], ...updated };
                }
            })

            // ── Admin Escalation Views (cross-tenant alerts + tickets) ──────
            .addCase(fetchAdminEscalationOverview.pending,  (state) => {
                state.loading.escalationOverview = true;
                state.errors.escalationOverview = null;
            })
            .addCase(fetchAdminEscalationOverview.fulfilled,(state, action) => {
                state.loading.escalationOverview = false;
                state.escalationOverview = action.payload?.data ?? action.payload ?? null;
            })
            .addCase(fetchAdminEscalationOverview.rejected, (state, action) => {
                state.loading.escalationOverview = false;
                state.errors.escalationOverview = action.payload?.message ?? 'Failed to load escalation overview';
            })

            .addCase(fetchAdminAlerts.pending,  (state) => {
                state.loading.adminAlerts = true;
                state.errors.adminAlerts = null;
            })
            .addCase(fetchAdminAlerts.fulfilled,(state, action) => {
                state.loading.adminAlerts = false;
                state.adminAlerts = action.payload?.data ?? [];
                state.adminAlertsMeta = action.payload?.meta ?? null;
            })
            .addCase(fetchAdminAlerts.rejected, (state, action) => {
                state.loading.adminAlerts = false;
                state.errors.adminAlerts = action.payload?.message ?? 'Failed to load alerts';
            })

            .addCase(fetchAdminAlertStats.pending,  (state) => { state.loading.adminAlertStats = true; })
            .addCase(fetchAdminAlertStats.fulfilled,(state, action) => {
                state.loading.adminAlertStats = false;
                state.adminAlertStats = action.payload?.data ?? action.payload ?? null;
            })
            .addCase(fetchAdminAlertStats.rejected, (state) => { state.loading.adminAlertStats = false; })

            .addCase(fetchAdminTickets.pending,  (state) => {
                state.loading.adminTickets = true;
                state.errors.adminTickets = null;
            })
            .addCase(fetchAdminTickets.fulfilled,(state, action) => {
                state.loading.adminTickets = false;
                state.adminTickets = action.payload?.data ?? [];
                state.adminTicketsMeta = action.payload?.meta ?? null;
            })
            .addCase(fetchAdminTickets.rejected, (state, action) => {
                state.loading.adminTickets = false;
                state.errors.adminTickets = action.payload?.message ?? 'Failed to load tickets';
            });
    },
});

export const { clearAdminErrors } = adminSlice.actions;
export default adminSlice.reducer;

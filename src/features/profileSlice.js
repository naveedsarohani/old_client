import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiRequest from '../utils/axiosInstance';
import { ExtractAndFormatErrors } from '../utils/helpers';
import toast from 'react-hot-toast';
import { setStorageItem } from '../utils/storage';

/**
 * profileSlice — Pass C / Task 7.
 *
 * Drives the customer /profile page. Two thunks:
 *   updateMyProfile   → PATCH /api/me
 *   changeMyPassword  → POST  /api/me/change-password
 *
 * Both surface field-level errors (`profileErrors` / `passwordErrors`) so
 * the page can render inline messages without a global toast for validation
 * failures. Success toasts ARE shown for both, since the dashboards already
 * follow that pattern.
 */

export const updateMyProfile = createAsyncThunk(
    'profile/update',
    async ({ name }, { rejectWithValue }) => {
        try {
            const res = await apiRequest.patch('/me', { name }, { showSuccessToast: false });
            return res.data;
        } catch (e) {
            return rejectWithValue(e.response?.data);
        }
    }
);

export const changeMyPassword = createAsyncThunk(
    'profile/changePassword',
    async ({ current_password, new_password, new_password_confirmation }, { rejectWithValue }) => {
        try {
            const res = await apiRequest.post('/me/change-password', {
                current_password,
                new_password,
                new_password_confirmation,
            }, { showSuccessToast: false });
            return res.data;
        } catch (e) {
            return rejectWithValue(e.response?.data);
        }
    }
);

const initialState = {
    saving:           false,
    savingPassword:   false,
    profileError:     null,
    passwordError:    null,
    profileErrors:    {},
    passwordErrors:   {},
};

const slice = createSlice({
    name: 'profile',
    initialState,
    reducers: {
        clearProfileErrors(state)  { state.profileError = null;  state.profileErrors = {}; },
        clearPasswordErrors(state) { state.passwordError = null; state.passwordErrors = {}; },
    },
    extraReducers: (builder) => {
        builder
            .addCase(updateMyProfile.pending, (s) => {
                s.saving = true; s.profileError = null; s.profileErrors = {};
            })
            .addCase(updateMyProfile.fulfilled, (s, a) => {
                s.saving = false;
                toast.success(a.payload?.message || 'Profile updated.');
                // Persist the fresh user object so the rest of the app
                // (header, account dropdown, etc.) sees the new name on the
                // next render without a refetch.
                const u = a.payload?.user;
                if (u) {
                    try { setStorageItem('user', u); } catch { /* localStorage may be full or disabled */ }
                }
            })
            .addCase(updateMyProfile.rejected, (s, a) => {
                s.saving = false;
                const p = a.payload || {};
                s.profileError  = p.message || 'Could not update profile.';
                s.profileErrors = ExtractAndFormatErrors(p.errors || {});
                if (!Object.keys(s.profileErrors).length) toast.error(s.profileError);
            })

            .addCase(changeMyPassword.pending, (s) => {
                s.savingPassword = true; s.passwordError = null; s.passwordErrors = {};
            })
            .addCase(changeMyPassword.fulfilled, (s, a) => {
                s.savingPassword = false;
                toast.success(a.payload?.message || 'Password updated.');
                // If the server returned a fresh token, save it so the next
                // axios call uses the new identity. Other devices keep their
                // old token until it expires — documented in the controller.
                const t = a.payload?.token;
                if (t) {
                    try { setStorageItem('access_token', t); } catch { /* ignore */ }
                }
            })
            .addCase(changeMyPassword.rejected, (s, a) => {
                s.savingPassword = false;
                const p = a.payload || {};
                s.passwordError  = p.message || 'Could not change password.';
                s.passwordErrors = ExtractAndFormatErrors(p.errors || {});
                if (!Object.keys(s.passwordErrors).length) toast.error(s.passwordError);
            });
    },
});

export const { clearProfileErrors, clearPasswordErrors } = slice.actions;
export default slice.reducer;

import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import apiRequest from "../utils/axiosInstance";
import { getStorageItem, removeStorageItem, setStorageItem } from "../utils/storage";
import { readError } from "../utils/helpers";
import { getCompany } from "./companySlice";

export const register = createAsyncThunk('register',
    async (credentials, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/register', credentials)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const login = createAsyncThunk('login',
    async (credentials, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('/login', credentials)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const verifyOTP = createAsyncThunk('verifyOTP',
    async (credentials, { rejectWithValue, dispatch }) => {
        try {
            const data = (await apiRequest.post('/verify-otp', credentials)).data;
            const { user, token } = data;

            // Persist credentials before dispatching any subsequent thunk
            setStorageItem('user', user);
            setStorageItem('access_token', token);
            removeStorageItem('tempEmail');

            if (user?.company_id) {
                dispatch(getCompany(user.company_id));
            }

            return data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const resendOTP = createAsyncThunk('resendOTP',
    async (credentials, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('resend-otp', credentials)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const forgotPassword = createAsyncThunk('forgotPasword',
    async (credentials, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('forgot-password', credentials)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const resetPassword = createAsyncThunk('resetPassword',
    async (credentials, { rejectWithValue }) => {
        try {
            return (await apiRequest.post('reset-password', credentials)).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

export const updateUser = createAsyncThunk('auth/updateUser',
    async (data, { rejectWithValue }) => {
        try {
            return (await apiRequest.put('/user', data, { showSuccessToast: false })).data;
        } catch (error) {
            return rejectWithValue(error.response?.data);
        }
    }
);

const authSlice = createSlice({
    name: 'authSlice',
    initialState: {
        user: getStorageItem('user'),
        token: getStorageItem('access_token'),
        loading: false,
        error: null
    },

    reducers: {
        setAuthError: (state, action) => {
            state.error = action.payload;
        },
        logout: (state) => {
            state.user = null;
            state.token = null;
            removeStorageItem('user', 'access_token', 'company');
        }
    },

    extraReducers: (builder) => {
        builder
            // register
            .addCase(register.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(register.fulfilled, (state) => {
                state.loading = false;
                state.error = null;
            })
            .addCase(register.rejected, (state, action) => {
                state.loading = false;
                state.error = readError(action.payload);
            })

            // login
            .addCase(login.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(login.fulfilled, (state, action) => {
                state.loading = false;
                setStorageItem('tempEmail', action.meta.arg.get('email'));
            })
            .addCase(login.rejected, (state, action) => {
                state.loading = false;
                state.error = readError(action.payload);
            })

            // verifyOTP
            .addCase(verifyOTP.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(verifyOTP.fulfilled, (state, action) => {
                state.loading = false;
                const { user, token } = action.payload;
                state.user = user;
                state.token = token;
                // Storage already persisted inside the thunk before getCompany dispatch
            })
            .addCase(verifyOTP.rejected, (state, action) => {
                state.loading = false;
                state.error = readError(action.payload);
            })

            // resendOTP
            .addCase(resendOTP.pending, (state) => {
                state.error = null;
            })
            .addCase(resendOTP.rejected, (state, action) => {
                state.error = readError(action.payload);
            })

            // forgotPassword
            .addCase(forgotPassword.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(forgotPassword.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(forgotPassword.rejected, (state, action) => {
                state.loading = false;
                state.error = readError(action.payload);
            })

            // resetPassword
            .addCase(resetPassword.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(resetPassword.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(resetPassword.rejected, (state, action) => {
                state.loading = false;
                state.error = readError(action.payload);
            })

            // updateUser — silent background sync; no loading/error state needed
            .addCase(updateUser.fulfilled, (state, action) => {
                const returned = action.payload?.data || action.payload;
                // Prefer API response; fall back to what we sent if response has no user fields
                const patch = (returned?.name || returned?.email || returned?.company_id !== undefined)
                    ? returned
                    : action.meta.arg;
                const merged = { ...state.user, ...patch };
                state.user = merged;
                setStorageItem('user', merged);
            })
    },
});

export const { setAuthError, logout } = authSlice.actions;
export default authSlice.reducer;

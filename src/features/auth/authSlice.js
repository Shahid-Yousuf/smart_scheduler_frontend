import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import authApi from '../../api/authApi';
import { setLocalAccessToken } from '../../api/axiosInstance';

// Initial state definition
const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isRefreshing: true, // Used to block rendering on app load while checking for active session
  error: null,
};

// Async Thunks
export const registerUser = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const data = await authApi.register(userData);
      localStorage.setItem('refreshToken', data.refreshToken);
      setLocalAccessToken(data.accessToken);
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Registration failed');
    }
  }
);

export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const data = await authApi.login(credentials);
      localStorage.setItem('refreshToken', data.refreshToken);
      setLocalAccessToken(data.accessToken);
      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Login failed');
    }
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logout',
  async (_, { getState, rejectWithValue }) => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch (error) {
      // Allow logout to proceed on client even if server call fails
      console.warn('Server logout failed:', error);
    } finally {
      localStorage.removeItem('refreshToken');
      setLocalAccessToken(null);
    }
  }
);

export const checkAuthSession = createAsyncThunk(
  'auth/checkSession',
  async (_, { rejectWithValue }) => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        throw new Error('No refresh token found');
      }
      const data = await authApi.refresh(refreshToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      setLocalAccessToken(data.accessToken);
      return data;
    } catch (error) {
      localStorage.removeItem('refreshToken');
      setLocalAccessToken(null);
      return rejectWithValue(error.message || 'Session expired');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    },
    forceClientLogout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.isRefreshing = false;
      state.isLoading = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // Register cases
      .addCase(registerUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Login cases
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Logout cases
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.isLoading = false;
      })

      // Check Session cases
      .addCase(checkAuthSession.pending, (state) => {
        state.isRefreshing = true;
        state.error = null;
      })
      .addCase(checkAuthSession.fulfilled, (state, action) => {
        state.isRefreshing = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
      })
      .addCase(checkAuthSession.rejected, (state) => {
        state.isRefreshing = false;
        state.isAuthenticated = false;
        state.user = null;
      });
  },
});

export const { clearAuthError, forceClientLogout } = authSlice.actions;
export default authSlice.reducer;

import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface User { _id: string; name: string; email: string; role: string; }
interface AuthState { user: User | null; token: string | null; isAuthenticated: boolean; }

const getSaved = (): AuthState => {
  try { const s = localStorage.getItem('ems_auth'); return s ? JSON.parse(s) : { user: null, token: null, isAuthenticated: false }; }
  catch { return { user: null, token: null, isAuthenticated: false }; }
};

const authSlice = createSlice({
  name: 'auth',
  initialState: getSaved(),
  reducers: {
    setAuth(state, action: PayloadAction<{ user: User; accessToken: string }>) {
      state.user = action.payload.user;
      state.token = action.payload.accessToken;
      state.isAuthenticated = true;
      localStorage.setItem('ems_auth', JSON.stringify(state));
    },
    logout(state) {
      state.user = null; state.token = null; state.isAuthenticated = false;
      localStorage.removeItem('ems_auth');
    },
  },
});

export const { setAuth, logout } = authSlice.actions;
export default authSlice.reducer;

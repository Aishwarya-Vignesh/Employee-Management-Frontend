import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../store';
import { setAuth, logout } from '../store/slices/authSlice';

export const useAuth = () => {
  const { user, token, isAuthenticated } = useSelector((s: RootState) => s.auth);
  const dispatch = useDispatch();
  return {
    user, token, isAuthenticated,
    isAdmin: user?.role === 'admin',
    isHR: user?.role === 'hr',
    isAdminOrHR: user?.role === 'admin' || user?.role === 'hr',
    setAuth: (d: any) => dispatch(setAuth(d)),
    logout: () => dispatch(logout()),
  };
};

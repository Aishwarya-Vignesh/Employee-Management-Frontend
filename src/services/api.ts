import axios from 'axios';
import toast from 'react-hot-toast';
import { store } from '../store';
import { logout } from '../store/slices/authSlice';

const api = axios.create({ 
  baseURL: 'http://localhost:3001/api', 
  timeout: 15000 
});

api.interceptors.request.use((config) => {
  const token = store.getState().auth.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = err.response?.data?.message || 'Something went wrong';
    if (err.response?.status === 401) { store.dispatch(logout()); window.location.href = '/login'; }
    else toast.error(Array.isArray(msg) ? msg[0] : msg);
    return Promise.reject(err);
  }
);

export default api;

export const authAPI = {
  login: (d: any) => api.post('/auth/login', d),
  getProfile: () => api.get('/auth/profile'),
  changePassword: (d: any) => api.patch('/auth/change-password', d),
};
export const employeesAPI = {
  getAll: (p?: any) => api.get('/employees', { params: p }),
  getOne: (id: string) => api.get(`/employees/${id}`),
  getMyProfile: () => api.get('/employees/my-profile'),
  getStats: () => api.get('/employees/stats'),
  create: (d: any) => api.post('/employees', d),
  update: (id: string, d: any) => api.put(`/employees/${id}`, d),
  delete: (id: string) => api.delete(`/employees/${id}`),
};
export const departmentsAPI = {
  getAll: () => api.get('/departments'),
  getStats: () => api.get('/departments/stats'),
  create: (d: any) => api.post('/departments', d),
  update: (id: string, d: any) => api.put(`/departments/${id}`, d),
  delete: (id: string) => api.delete(`/departments/${id}`),
};
export const attendanceAPI = {
  checkIn: () => api.post('/attendance/check-in'),
  checkOut: () => api.post('/attendance/check-out'),
  getToday: () => api.get('/attendance/today'),
  getMy: (p?: any) => api.get('/attendance/my', { params: p }),
  getAll: (p?: any) => api.get('/attendance', { params: p }),
  getReport: (p?: any) => api.get('/attendance/report', { params: p }),
};
export const leavesAPI = {
  apply: (d: any) => api.post('/leaves/apply', d),
  getMy: () => api.get('/leaves/my'),
  getSummary: () => api.get('/leaves/summary'),
  getAll: (p?: any) => api.get('/leaves', { params: p }),
  approve: (id: string, remarks?: string) => api.patch(`/leaves/${id}/approve`, { remarks }),
  reject: (id: string, remarks?: string) => api.patch(`/leaves/${id}/reject`, { remarks }),
};
export const payrollAPI = {
  generate: (d: any) => api.post('/payroll/generate', d),
  getAll: (p?: any) => api.get('/payroll', { params: p }),
  getMy: () => api.get('/payroll/my'),
  getSummary: (year?: number) => api.get('/payroll/summary', { params: { year } }),
  markPaid: (id: string) => api.patch(`/payroll/${id}/pay`),
};

// ─── ATS — Python FastAPI backend (docTR OCR + SMTP email) ───────────────────
// Separate axios instance pointing to Python backend on port 8000.
// JWT token is forwarded so Python can optionally verify HR role.
import { store as _store } from '../store';

const atsAxios = axios.create({
  baseURL: 'http://localhost:8000',
  timeout: 60000,
});

atsAxios.interceptors.request.use((config) => {
  const token = _store.getState().auth.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

atsAxios.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = err.response?.data?.detail || err.response?.data?.message || 'ATS service error';
    toast.error(Array.isArray(msg) ? msg[0] : msg);
    return Promise.reject(err);
  }
);

export const atsAPI = {
  // POST /extract — multipart PDF → { text, pages, method }
  extractPDF: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return atsAxios.post<{ text: string; pages: number; method: string }>(
      '/extract', form, { headers: { 'Content-Type': 'multipart/form-data' } }
    );
  },
  // POST /send-email — sends shortlist email via SMTP
  sendEmail: (payload: {
    to: string; subject: string; body: string;
    hr_name: string; hr_email: string;
  }) => atsAxios.post<{ message: string }>('/send-email', payload),
};

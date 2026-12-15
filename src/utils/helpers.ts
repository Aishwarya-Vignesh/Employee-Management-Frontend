import { format, parseISO } from 'date-fns';

export const formatDate = (d: string | Date, fmt = 'dd MMM yyyy') => {
  try { return format(typeof d === 'string' ? parseISO(d) : d, fmt); } catch { return '-'; }
};
export const formatTime = (d: string | Date) => formatDate(d, 'hh:mm a');
export const formatDateTime = (d: string | Date) => formatDate(d, 'dd MMM yyyy, hh:mm a');
export const formatCurrency = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0);
export const getInitials = (name: string) =>
  (name || '').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??';
export const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const LEAVE_TYPES = ['casual','sick','earned','unpaid','maternity','paternity'];

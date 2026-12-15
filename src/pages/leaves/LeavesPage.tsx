import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { leavesAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, LEAVE_TYPES } from '../../utils/helpers';

export default function LeavesPage() {
  const { isAdminOrHR } = useAuth();
  const qc = useQueryClient();
  const [showApply, setShowApply] = useState(false);
  const [tab, setTab] = useState<'my' | 'all'>('my');
  const [statusFilter, setStatusFilter] = useState('');
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [remarks, setRemarks] = useState('');

  const { data: myLeaves, isLoading: myLoad } = useQuery({ queryKey: ['leaves-my'], queryFn: () => leavesAPI.getMy().then(r => r.data) });
  const { data: allLeaves, isLoading: allLoad } = useQuery({ queryKey: ['leaves-all', statusFilter], queryFn: () => leavesAPI.getAll({ status: statusFilter || undefined }).then(r => r.data), enabled: isAdminOrHR });
  const { data: summary } = useQuery({ queryKey: ['leaves-summary'], queryFn: () => leavesAPI.getSummary().then(r => r.data) });

  const applyMut = useMutation({ mutationFn: (d: any) => leavesAPI.apply(d), onSuccess: () => { toast.success('Leave applied!'); qc.invalidateQueries({ queryKey: ['leaves-my'] }); setShowApply(false); } });
  const approveMut = useMutation({ mutationFn: ({ id, r }: any) => leavesAPI.approve(id, r), onSuccess: () => { toast.success('Leave approved!'); qc.invalidateQueries({ queryKey: ['leaves-all'] }); } });
  const rejectMut = useMutation({ mutationFn: ({ id, r }: any) => leavesAPI.reject(id, r), onSuccess: () => { toast.success('Leave rejected!'); qc.invalidateQueries({ queryKey: ['leaves-all'] }); setRejectId(null); setRemarks(''); } });

  const leaves = tab === 'my' ? (myLeaves || []) : (allLeaves || []);
  const isLoading = tab === 'my' ? myLoad : allLoad;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Leaves</h1>
          <p className="text-sm text-gray-400 mt-1">Manage leave requests</p>
        </div>
        <button onClick={() => setShowApply(true)} className="btn-primary"><Plus size={17} />Apply Leave</button>
      </div>

      {/* Summary Cards */}
      {(summary || []).length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {(summary || []).map((s: any) => (
            <div key={s._id} className="card py-3 px-4">
              <p className="text-xs text-gray-400 capitalize font-medium">{s._id}</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{s.totalDays}</p>
              <p className="text-xs text-gray-400">days · {s.count} req</p>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      {isAdminOrHR && (
        <div className="flex items-center justify-between">
          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
            {(['my', 'all'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                {t === 'my' ? 'My Leaves' : 'All Leaves'}
              </button>
            ))}
          </div>
          {tab === 'all' && (
            <select className="input-field w-36" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          )}
        </div>
      )}

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? <Loader /> : leaves.length === 0 ? <EmptyState title="No leave requests" message="No leave records found." /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {tab === 'all' && <th className="table-th">Employee</th>}
                  <th className="table-th">Type</th>
                  <th className="table-th">From</th>
                  <th className="table-th">To</th>
                  <th className="table-th">Days</th>
                  <th className="table-th hidden md:table-cell">Reason</th>
                  <th className="table-th">Status</th>
                  {tab === 'all' && isAdminOrHR && <th className="table-th">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {leaves.map((l: any) => (
                  <tr key={l._id} className="hover:bg-gray-50">
                    {tab === 'all' && (
                      <td className="table-td">
                        <p className="font-semibold">{l.employeeId?.firstName} {l.employeeId?.lastName}</p>
                        <p className="text-xs text-gray-400">{l.employeeId?.employeeCode}</p>
                      </td>
                    )}
                    <td className="table-td capitalize font-medium">{l.leaveType}</td>
                    <td className="table-td">{formatDate(l.fromDate)}</td>
                    <td className="table-td">{formatDate(l.toDate)}</td>
                    <td className="table-td font-bold">{l.totalDays}</td>
                    <td className="table-td hidden md:table-cell max-w-xs truncate text-gray-500">{l.reason}</td>
                    <td className="table-td"><span className={`badge-${l.status}`}>{l.status}</span></td>
                    {tab === 'all' && isAdminOrHR && (
                      <td className="table-td">
                        {l.status === 'pending' ? (
                          <div className="flex gap-1">
                            <button onClick={() => approveMut.mutate({ id: l._id, r: '' })} className="p-1.5 hover:bg-green-50 rounded-lg text-green-500 transition-colors" title="Approve"><CheckCircle size={16} /></button>
                            <button onClick={() => setRejectId(l._id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition-colors" title="Reject"><XCircle size={16} /></button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">{l.approverRemarks || '—'}</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Apply Modal */}
      <Modal isOpen={showApply} onClose={() => setShowApply(false)} title="Apply for Leave" size="md">
        <LeaveForm onSubmit={(d: any) => applyMut.mutate(d)} loading={applyMut.isLoading} onClose={() => setShowApply(false)} />
      </Modal>

      {/* Reject Modal */}
      <Modal isOpen={!!rejectId} onClose={() => { setRejectId(null); setRemarks(''); }} title="Reject Leave" size="sm">
        <p className="text-sm text-gray-600 mb-3">Optional rejection remarks:</p>
        <textarea className="input-field mb-4" rows={3} value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Enter reason..." />
        <div className="flex gap-3 justify-end">
          <button onClick={() => { setRejectId(null); setRemarks(''); }} className="btn-secondary">Cancel</button>
          <button onClick={() => rejectMut.mutate({ id: rejectId!, r: remarks })} disabled={rejectMut.isLoading} className="btn-danger">
            {rejectMut.isLoading ? 'Rejecting...' : 'Reject'}
          </button>
        </div>
      </Modal>
    </div>
  );
}

function LeaveForm({ onSubmit, loading, onClose }: any) {
  const { register, handleSubmit, formState: { errors } } = useForm();
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Leave Type *</label>
        <select className="input-field" {...register('leaveType', { required: true })}>
          <option value="">Select type</option>
          {LEAVE_TYPES.map(t => <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
        </select>
        {errors.leaveType && <p className="text-red-500 text-xs mt-1">Required</p>}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">From Date *</label>
          <input type="date" className="input-field" {...register('fromDate', { required: true })} />
          {errors.fromDate && <p className="text-red-500 text-xs mt-1">Required</p>}
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">To Date *</label>
          <input type="date" className="input-field" {...register('toDate', { required: true })} />
          {errors.toDate && <p className="text-red-500 text-xs mt-1">Required</p>}
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Reason *</label>
        <textarea className="input-field" rows={3} placeholder="Reason for leave..." {...register('reason', { required: true })} />
        {errors.reason && <p className="text-red-500 text-xs mt-1">Required</p>}
      </div>
      <div className="flex gap-3 justify-end">
        <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Submitting...' : 'Apply Leave'}</button>
      </div>
    </form>
  );
}

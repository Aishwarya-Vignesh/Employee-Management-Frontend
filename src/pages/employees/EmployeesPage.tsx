import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Pencil, Trash2, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { employeesAPI, departmentsAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import { formatDate, formatCurrency, getInitials } from '../../utils/helpers';

export default function EmployeesPage() {
  const { isAdminOrHR } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [showForm, setShowForm] = useState(false);
  const [editEmp, setEditEmp] = useState<any>(null);
  const [viewEmp, setViewEmp] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['employees', search, page, deptFilter, statusFilter],
    queryFn: () => employeesAPI.getAll({ search, page, limit: 10, departmentId: deptFilter || undefined, status: statusFilter || undefined }).then(r => r.data),
  });
  const { data: departments } = useQuery({ queryKey: ['departments'], queryFn: () => departmentsAPI.getAll().then(r => r.data) });

  const createMutation = useMutation({ mutationFn: (d: any) => employeesAPI.create(d), onSuccess: () => { toast.success('Employee created!'); qc.invalidateQueries({ queryKey: ['employees'] }); setShowForm(false); } });
  const updateMutation = useMutation({ mutationFn: ({ id, data }: any) => employeesAPI.update(id, data), onSuccess: () => { toast.success('Updated!'); qc.invalidateQueries({ queryKey: ['employees'] }); setEditEmp(null); } });
  const deleteMutation = useMutation({ mutationFn: (id: string) => employeesAPI.delete(id), onSuccess: () => { toast.success('Removed!'); qc.invalidateQueries({ queryKey: ['employees'] }); setDeleteId(null); } });

  const employees = data?.data || [];
  const totalPages = data?.totalPages || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Employees</h1>
          <p className="text-sm text-gray-400 mt-1">Total: {data?.total || 0} records</p>
        </div>
        {isAdminOrHR && <button onClick={() => setShowForm(true)} className="btn-primary"><Plus size={17} />Add Employee</button>}
      </div>

      <div className="card py-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input-field pl-9" placeholder="Search name, code, email..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="input-field sm:w-44" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
            <option value="">All Departments</option>
            {(departments || []).map((d: any) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
          <select className="input-field sm:w-36" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="terminated">Terminated</option>
          </select>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        {isLoading ? <Loader /> : employees.length === 0 ? <EmptyState title="No employees found" /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="table-th">Employee</th>
                    <th className="table-th hidden md:table-cell">Department</th>
                    <th className="table-th hidden lg:table-cell">Designation</th>
                    <th className="table-th hidden lg:table-cell">Salary</th>
                    <th className="table-th">Status</th>
                    <th className="table-th hidden md:table-cell">Joined</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {employees.map((emp: any) => (
                    <tr key={emp._id} className="hover:bg-gray-50 transition-colors">
                      <td className="table-td">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                            {getInitials(`${emp.firstName} ${emp.lastName}`)}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800">{emp.firstName} {emp.lastName}</p>
                            <p className="text-xs text-gray-400">{emp.employeeCode} · {emp.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td hidden md:table-cell text-gray-500">{emp.departmentId?.name || '-'}</td>
                      <td className="table-td hidden lg:table-cell text-gray-500">{emp.designation || '-'}</td>
                      <td className="table-td hidden lg:table-cell">{formatCurrency(emp.salary)}</td>
                      <td className="table-td"><span className={`badge-${emp.status}`}>{emp.status}</span></td>
                      <td className="table-td hidden md:table-cell text-gray-500">{formatDate(emp.joinDate)}</td>
                      <td className="table-td text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => setViewEmp(emp)} className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-500 transition-colors" title="View"><Eye size={15} /></button>
                          {isAdminOrHR && <>
                            <button onClick={() => setEditEmp(emp)} className="p-1.5 hover:bg-yellow-50 rounded-lg text-yellow-500 transition-colors" title="Edit"><Pencil size={15} /></button>
                            <button onClick={() => setDeleteId(emp._id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition-colors" title="Remove"><Trash2 size={15} /></button>
                          </>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
              <p className="text-sm text-gray-400">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-40"><ChevronLeft size={15} /></button>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-40"><ChevronRight size={15} /></button>
              </div>
            </div>
          </>
        )}
      </div>

      <EmployeeForm isOpen={showForm || !!editEmp} onClose={() => { setShowForm(false); setEditEmp(null); }} employee={editEmp} departments={departments || []}
        onSubmit={(d: any) => editEmp ? updateMutation.mutate({ id: editEmp._id, data: d }) : createMutation.mutate(d)}
        loading={createMutation.isLoading || updateMutation.isLoading} />

      {viewEmp && (
        <Modal isOpen={!!viewEmp} onClose={() => setViewEmp(null)} title="Employee Details" size="lg">
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[['Code', viewEmp.employeeCode], ['Name', `${viewEmp.firstName} ${viewEmp.lastName}`], ['Email', viewEmp.email], ['Phone', viewEmp.phone || '-'], ['Department', viewEmp.departmentId?.name || '-'], ['Designation', viewEmp.designation || '-'], ['Salary', formatCurrency(viewEmp.salary)], ['Status', viewEmp.status], ['Join Date', formatDate(viewEmp.joinDate)], ['Gender', viewEmp.gender || '-'], ['City', viewEmp.city || '-'], ['Address', viewEmp.address || '-']].map(([l, v]) => (
              <div key={l}><p className="text-xs text-gray-400 font-medium">{l}</p><p className="text-gray-800 font-semibold mt-0.5 capitalize">{v}</p></div>
            ))}
          </div>
        </Modal>
      )}

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        title="Remove Employee" message="This will mark the employee as terminated. Continue?" confirmLabel="Remove" loading={deleteMutation.isLoading} />
    </div>
  );
}

function EmployeeForm({ isOpen, onClose, employee, departments, onSubmit, loading }: any) {
  const { register, handleSubmit, reset } = useForm({ defaultValues: employee || {} });
  const handle = (data: any) => { onSubmit(data); if (!employee) reset(); };
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={employee ? 'Edit Employee' : 'Add Employee'} size="lg">
      <form onSubmit={handleSubmit(handle)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div><label className="block text-xs font-medium text-gray-600 mb-1">First Name *</label><input className="input-field" {...register('firstName', { required: true })} /></div>
          <div><label className="block text-xs font-medium text-gray-600 mb-1">Last Name *</label><input className="input-field" {...register('lastName', { required: true })} /></div>
          <div><label className="block text-xs font-medium text-gray-600 mb-1">Email *</label><input type="email" className="input-field" {...register('email', { required: true })} /></div>
          {!employee && <div><label className="block text-xs font-medium text-gray-600 mb-1">Password *</label><input type="password" className="input-field" {...register('password', { required: !employee })} /></div>}
          <div><label className="block text-xs font-medium text-gray-600 mb-1">Phone</label><input className="input-field" {...register('phone')} /></div>
          <div><label className="block text-xs font-medium text-gray-600 mb-1">Designation</label><input className="input-field" {...register('designation')} /></div>
          <div><label className="block text-xs font-medium text-gray-600 mb-1">Salary (₹)</label><input type="number" className="input-field" {...register('salary', { valueAsNumber: true })} /></div>
          <div><label className="block text-xs font-medium text-gray-600 mb-1">Department</label>
            <select className="input-field" {...register('departmentId')}><option value="">Select</option>{departments.map((d: any) => <option key={d._id} value={d._id}>{d.name}</option>)}</select></div>
          <div><label className="block text-xs font-medium text-gray-600 mb-1">Gender</label>
            <select className="input-field" {...register('gender')}><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></div>
          {!employee && <div><label className="block text-xs font-medium text-gray-600 mb-1">Role</label>
            <select className="input-field" {...register('role')}><option value="employee">Employee</option><option value="hr">HR</option><option value="admin">Admin</option></select></div>}
          {employee && <div><label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
            <select className="input-field" {...register('status')}><option value="active">Active</option><option value="inactive">Inactive</option><option value="terminated">Terminated</option></select></div>}
          <div className="col-span-2"><label className="block text-xs font-medium text-gray-600 mb-1">Address</label><input className="input-field" {...register('address')} /></div>
          <div><label className="block text-xs font-medium text-gray-600 mb-1">City</label><input className="input-field" {...register('city')} /></div>
          <div><label className="block text-xs font-medium text-gray-600 mb-1">Join Date</label><input type="date" className="input-field" {...register('joinDate')} /></div>
        </div>
        <div className="flex gap-3 justify-end pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Saving...' : employee ? 'Update' : 'Create'}</button>
        </div>
      </form>
    </Modal>
  );
}

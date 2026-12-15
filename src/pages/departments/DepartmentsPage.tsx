import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, Building2, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { departmentsAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';

export default function DepartmentsPage() {
  const { isAdminOrHR, isAdmin } = useAuth();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editDept, setEditDept] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: departments, isLoading } = useQuery({ queryKey: ['departments'], queryFn: () => departmentsAPI.getAll().then(r => r.data) });
  const { data: stats } = useQuery({ queryKey: ['dept-stats'], queryFn: () => departmentsAPI.getStats().then(r => r.data) });

  const createMutation = useMutation({ mutationFn: (d: any) => departmentsAPI.create(d), onSuccess: () => { toast.success('Department created!'); qc.invalidateQueries({ queryKey: ['departments'] }); setShowForm(false); } });
  const updateMutation = useMutation({ mutationFn: ({ id, data }: any) => departmentsAPI.update(id, data), onSuccess: () => { toast.success('Updated!'); qc.invalidateQueries({ queryKey: ['departments'] }); setEditDept(null); } });
  const deleteMutation = useMutation({ mutationFn: (id: string) => departmentsAPI.delete(id), onSuccess: () => { toast.success('Deleted!'); qc.invalidateQueries({ queryKey: ['departments'] }); setDeleteId(null); } });

  const enriched = (departments || []).map((d: any) => ({
    ...d,
    employeeCount: (stats || []).find((s: any) => String(s._id) === String(d._id))?.employeeCount || 0,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Departments</h1>
          <p className="text-sm text-gray-400 mt-1">{(departments || []).length} departments total</p>
        </div>
        {isAdminOrHR && <button onClick={() => setShowForm(true)} className="btn-primary"><Plus size={17} />Add Department</button>}
      </div>

      {isLoading ? <Loader /> : enriched.length === 0 ? <EmptyState title="No departments yet" message="Create your first department to get started." /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {enriched.map((dept: any) => (
            <div key={dept._id} className="card hover:shadow-md transition-shadow group relative">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-blue-200 rounded-xl flex items-center justify-center">
                  <Building2 size={22} className="text-blue-600" />
                </div>
                {isAdminOrHR && (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setEditDept(dept)} className="p-1.5 hover:bg-yellow-50 rounded-lg text-yellow-500 transition-colors"><Pencil size={14} /></button>
                    {isAdmin && <button onClick={() => setDeleteId(dept._id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition-colors"><Trash2 size={14} /></button>}
                  </div>
                )}
              </div>
              <h3 className="text-lg font-semibold text-gray-800">{dept.name}</h3>
              <p className="text-sm text-gray-400 mt-1 line-clamp-2 min-h-[40px]">{dept.description || 'No description provided.'}</p>
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                <Users size={14} className="text-gray-400" />
                <span className="text-sm text-gray-600 font-medium">{dept.employeeCount} employee{dept.employeeCount !== 1 ? 's' : ''}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <DeptForm
        isOpen={showForm || !!editDept}
        onClose={() => { setShowForm(false); setEditDept(null); }}
        dept={editDept}
        onSubmit={(d: any) => editDept ? updateMutation.mutate({ id: editDept._id, data: d }) : createMutation.mutate(d)}
        loading={createMutation.isLoading || updateMutation.isLoading}
      />

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
        title="Delete Department" message="Are you sure you want to delete this department?" confirmLabel="Delete" loading={deleteMutation.isLoading} />
    </div>
  );
}

function DeptForm({ isOpen, onClose, dept, onSubmit, loading }: any) {
  const { register, handleSubmit, reset } = useForm({ defaultValues: dept || {} });
  const handle = (data: any) => { onSubmit(data); if (!dept) reset(); };
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={dept ? 'Edit Department' : 'Add Department'} size="sm">
      <form onSubmit={handleSubmit(handle)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Name *</label>
          <input className="input-field" placeholder="e.g. Engineering" {...register('name', { required: true })} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
          <textarea className="input-field" rows={3} placeholder="Brief description..." {...register('description')} />
        </div>
        <div className="flex gap-3 justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Saving...' : dept ? 'Update' : 'Create'}</button>
        </div>
      </form>
    </Modal>
  );
}

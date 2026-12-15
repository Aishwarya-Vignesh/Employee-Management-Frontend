import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { User, Mail, Phone, Building2, Calendar, Lock, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { employeesAPI, authAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import Loader from '../../components/common/Loader';
import { formatDate, formatCurrency, getInitials } from '../../utils/helpers';

export default function ProfilePage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'profile' | 'password'>('profile');

  const { data: emp, isLoading } = useQuery({ queryKey: ['my-profile'], queryFn: () => employeesAPI.getMyProfile().then(r => r.data).catch(() => null) });

  const pwdMut = useMutation({
    mutationFn: (d: any) => authAPI.changePassword(d),
    onSuccess: () => { toast.success('Password changed!'); pwdReset(); },
  });

  const { register: pwdReg, handleSubmit: pwdSubmit, reset: pwdReset, formState: { errors: pwdErr } } = useForm();

  if (isLoading) return <Loader />;

  const fields = emp ? [
    { icon: User, label: 'Full Name', value: `${emp.firstName} ${emp.lastName}` },
    { icon: Mail, label: 'Email', value: emp.email },
    { icon: Phone, label: 'Phone', value: emp.phone || '—' },
    { icon: Building2, label: 'Department', value: emp.departmentId?.name || '—' },
    { icon: User, label: 'Designation', value: emp.designation || '—' },
    { icon: User, label: 'Employee Code', value: emp.employeeCode },
    { icon: Calendar, label: 'Join Date', value: formatDate(emp.joinDate) },
    { icon: User, label: 'Status', value: emp.status },
  ] : [];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>
        <p className="text-sm text-gray-400 mt-1">View and manage your account</p>
      </div>

      {/* Profile Card */}
      <div className="card">
        <div className="flex items-center gap-5 mb-6">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shadow-lg">
            {getInitials(user?.name || '')}
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">{user?.name}</h2>
            <p className="text-gray-500 text-sm">{user?.email}</p>
            <span className={`badge mt-2 ${user?.role === 'admin' ? 'bg-red-100 text-red-700' : user?.role === 'hr' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
              {user?.role?.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit mb-6">
          {(['profile', 'password'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${tab === t ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              {t === 'profile' ? 'Profile Info' : 'Change Password'}
            </button>
          ))}
        </div>

        {tab === 'profile' && (
          <>
            {emp ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {fields.map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-start gap-3">
                      <div className="w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                        <Icon size={16} className="text-gray-500" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-medium">{label}</p>
                        <p className="text-gray-800 font-semibold mt-0.5 capitalize">{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 pt-6 border-t border-gray-100">
                  <div className="flex items-center gap-3 bg-green-50 border border-green-100 rounded-xl p-4">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <User size={18} className="text-green-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Current Salary</p>
                      <p className="text-xl font-bold text-green-700">{formatCurrency(emp.salary)}<span className="text-sm font-normal text-gray-400"> /month</span></p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-400 text-sm">No employee profile linked to your account.</p>
                <p className="text-gray-300 text-xs mt-1">Contact HR to set up your profile.</p>
              </div>
            )}
          </>
        )}

        {tab === 'password' && (
          <form onSubmit={pwdSubmit((d) => pwdMut.mutate(d))} className="space-y-4 max-w-sm">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Current Password *</label>
              <input type="password" className="input-field" placeholder="••••••••" {...pwdReg('currentPassword', { required: 'Required' })} />
              {pwdErr.currentPassword && <p className="text-red-500 text-xs mt-1">{String(pwdErr.currentPassword.message)}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">New Password *</label>
              <input type="password" className="input-field" placeholder="Min 6 characters" {...pwdReg('newPassword', { required: 'Required', minLength: { value: 6, message: 'Min 6 chars' } })} />
              {pwdErr.newPassword && <p className="text-red-500 text-xs mt-1">{String(pwdErr.newPassword.message)}</p>}
            </div>
            <button type="submit" disabled={pwdMut.isLoading} className="btn-primary">
              <Lock size={16} />{pwdMut.isLoading ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

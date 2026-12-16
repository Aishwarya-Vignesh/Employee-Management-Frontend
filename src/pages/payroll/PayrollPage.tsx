import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, CheckCircle, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { payrollAPI, employeesAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import Modal from '../../components/common/Modal';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import StatCard from '../../components/common/StatCard';
import { formatDate, formatCurrency, monthNames } from '../../utils/helpers';

export default function PayrollPage() {
  const { isAdmin, isAdminOrHR } = useAuth();
  const qc = useQueryClient();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [tab, setTab] = useState<'my' | 'all'>('my');
  const [showGenerate, setShowGenerate] = useState(false);

  const { data: myPayrolls, isLoading: myLoad } = useQuery({ queryKey: ['payroll-my'], queryFn: () => payrollAPI.getMy().then(r => r.data) });
  const { data: allPayrolls, isLoading: allLoad } = useQuery({ queryKey: ['payroll-all', month, year], queryFn: () => payrollAPI.getAll({ month, year }).then(r => r.data), enabled: isAdminOrHR });
  const { data: summary } = useQuery({ queryKey: ['payroll-summary', year], queryFn: () => payrollAPI.getSummary(year).then(r => r.data), enabled: isAdminOrHR });
  const { data: employees } = useQuery({ queryKey: ['employees-all'], queryFn: () => employeesAPI.getAll({ limit: 200, status: 'active' }).then(r => r.data.data), enabled: isAdmin });

  const generateMut = useMutation({ mutationFn: (d: any) => payrollAPI.generate(d), onSuccess: () => { toast.success('Payroll generated!'); qc.invalidateQueries({ queryKey: ['payroll-all'] }); setShowGenerate(false); } });
  const markPaidMut = useMutation({ mutationFn: (id: string) => payrollAPI.markPaid(id), onSuccess: () => { toast.success('Marked as paid!'); qc.invalidateQueries({ queryKey: ['payroll-all'] }); } });

  const payrolls = tab === 'my' ? (myPayrolls || []) : (allPayrolls || []);
  const isLoading = tab === 'my' ? myLoad : allLoad;

  const totalNet = (allPayrolls || []).reduce((s: number, p: any) => s + (p.netSalary || 0), 0);
  const totalPaid = (allPayrolls || []).filter((p: any) => p.status === 'paid').reduce((s: number, p: any) => s + (p.netSalary || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Payroll</h1>
          <p className="text-sm text-gray-400 mt-1">Salary management</p>
        </div>
        {isAdmin && <button onClick={() => setShowGenerate(true)} className="btn-primary"><Plus size={17} />Generate Payroll</button>}
      </div>

      {/* Summary */}
      {isAdminOrHR && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard title="Total Payroll" value={formatCurrency(totalNet)} icon={<DollarSign size={22} className="text-blue-600" />} color="bg-blue-50" subtitle={`${monthNames[month - 1]} ${year}`} />
          <StatCard title="Paid" value={formatCurrency(totalPaid)} icon={<CheckCircle size={22} className="text-green-600" />} color="bg-green-50" subtitle="Disbursed" />
          <StatCard title="Pending" value={formatCurrency(totalNet - totalPaid)} icon={<DollarSign size={22} className="text-orange-600" />} color="bg-orange-50" subtitle="To be paid" />
        </div>
      )}

      {/* Tabs */}
      {isAdminOrHR && (
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
            {(['my', 'all'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                {t === 'my' ? 'My Slips' : 'All Payroll'}
              </button>
            ))}
          </div>
          {tab === 'all' && (
            <div className="flex gap-2">
              <select className="input-field w-28 text-xs py-1.5" value={month} onChange={e => setMonth(Number(e.target.value))}>
                {monthNames.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
              <select className="input-field w-24 text-xs py-1.5" value={year} onChange={e => setYear(Number(e.target.value))}>
                {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? <Loader /> : payrolls.length === 0 ? <EmptyState title="No payroll records" message="No payroll generated for this period." /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {tab === 'all' && <th className="table-th">Employee</th>}
                  <th className="table-th">Period</th>
                  <th className="table-th hidden md:table-cell">Basic</th>
                  <th className="table-th hidden md:table-cell">HRA</th>
                  <th className="table-th hidden lg:table-cell">Deductions</th>
                  <th className="table-th font-bold">Net Salary</th>
                  <th className="table-th">Status</th>
                  {tab === 'all' && isAdmin && <th className="table-th">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {payrolls.map((p: any) => (
                  <tr key={p._id} className="hover:bg-gray-50">
                    {tab === 'all' && (
                      <td className="table-td">
                        <p className="font-semibold">{p.employeeId?.firstName} {p.employeeId?.lastName}</p>
                        <p className="text-xs text-gray-400">{p.employeeId?.employeeCode} · {p.employeeId?.departmentId?.name}</p>
                      </td>
                    )}
                    <td className="table-td font-medium">{monthNames[(p.month || 1) - 1]} {p.year}</td>
                    <td className="table-td hidden md:table-cell">{formatCurrency(p.basicSalary)}</td>
                    <td className="table-td hidden md:table-cell">{formatCurrency(p.hra)}</td>
                    <td className="table-td hidden lg:table-cell text-red-600">-{formatCurrency((p.providentFund || 0) + (p.tax || 0) + (p.otherDeductions || 0))}</td>
                    <td className="table-td font-bold text-green-700">{formatCurrency(p.netSalary)}</td>
                    <td className="table-td"><span className={`badge-${p.status}`}>{p.status}</span></td>
                    {tab === 'all' && isAdmin && (
                      <td className="table-td">
                        {p.status === 'draft' && (
                          <button onClick={() => markPaidMut.mutate(p._id)} disabled={markPaidMut.isLoading} className="text-xs btn-success py-1 px-2">
                            <CheckCircle size={13} />Mark Paid
                          </button>
                        )}
                        {p.status === 'paid' && <span className="text-xs text-gray-400">{p.paidDate ? formatDate(p.paidDate) : '—'}</span>}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Generate Modal */}
      <Modal isOpen={showGenerate} onClose={() => setShowGenerate(false)} title="Generate Payroll" size="md">
        <GenerateForm employees={employees || []} onSubmit={(d: any) => generateMut.mutate(d)} loading={generateMut.isLoading} onClose={() => setShowGenerate(false)} />
      </Modal>
    </div>
  );
}

interface PayrollGenerateFormValues {
  employeeId: string;
  month: number;
  year: number;
}
function GenerateForm({ employees, onSubmit, loading, onClose }: any) {
  const { register, handleSubmit, formState: { errors } } =
  useForm<PayrollGenerateFormValues>({
    defaultValues: {
      employeeId: '',
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear()
    }
  });
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Employee *</label>
        <select className="input-field" {...register('employeeId', { required: true })}>
          <option value="">Select Employee</option>
          {employees.map((e: any) => <option key={e._id} value={e._id}>{e.firstName} {e.lastName} ({e.employeeCode})</option>)}
        </select>
        {errors.employeeId && <p className="text-red-500 text-xs mt-1">Required</p>}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Month *</label>
          <select className="input-field" {...register('month', { required: true, valueAsNumber: true })}>
            {monthNames.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Year *</label>
          <select className="input-field" {...register('year', { required: true, valueAsNumber: true })}>
            {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>
      <p className="text-xs text-gray-400 bg-blue-50 border border-blue-100 rounded-lg p-3">
        Salary components will be auto-calculated based on the employee's base salary:<br />
        HRA = 40% · Allowances = 20% · PF = 12% · Tax = 10%
      </p>
      <div className="flex gap-3 justify-end">
        <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Generating...' : 'Generate'}</button>
      </div>
    </form>
  );
}

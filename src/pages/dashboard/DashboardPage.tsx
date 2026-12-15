import { useQuery } from '@tanstack/react-query';
import { Users, UserCheck, Building2, CalendarDays } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { employeesAPI, departmentsAPI, leavesAPI, attendanceAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import StatCard from '../../components/common/StatCard';
import Loader from '../../components/common/Loader';
import { formatDate, monthNames } from '../../utils/helpers';

const COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6'];

export default function DashboardPage() {
  const { isAdminOrHR } = useAuth();
  const now = new Date();

  const { data: stats, isLoading } = useQuery({ queryKey: ['emp-stats'], queryFn: () => employeesAPI.getStats().then(r => r.data) });
  const { data: deptStats } = useQuery({ queryKey: ['dept-stats'], queryFn: () => departmentsAPI.getStats().then(r => r.data), enabled: isAdminOrHR });
  const { data: pendingLeaves } = useQuery({ queryKey: ['leaves-pending'], queryFn: () => leavesAPI.getAll({ status: 'pending' }).then(r => r.data), enabled: isAdminOrHR });
  const { data: attReport } = useQuery({ queryKey: ['att-report'], queryFn: () => attendanceAPI.getReport({ month: now.getMonth() + 1, year: now.getFullYear() }).then(r => r.data), enabled: isAdminOrHR });

  if (isLoading) return <Loader />;

  const deptChart = (deptStats || []).map((d: any) => ({ name: d.name || '?', employees: d.employeeCount || 0 }));
  const pieData = [{ name: 'Active', value: stats?.active || 0 }, { name: 'Inactive', value: stats?.inactive || 0 }];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-sm text-gray-400 mt-1">Overview of your organization</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Employees" value={stats?.total || 0} icon={<Users size={22} className="text-blue-600" />} color="bg-blue-50" />
        <StatCard title="Active" value={stats?.active || 0} icon={<UserCheck size={22} className="text-green-600" />} color="bg-green-50" />
        <StatCard title="Departments" value={(deptStats || []).length} icon={<Building2 size={22} className="text-purple-600" />} color="bg-purple-50" />
        <StatCard title="Pending Leaves" value={(pendingLeaves || []).length} icon={<CalendarDays size={22} className="text-orange-600" />} color="bg-orange-50" />
      </div>

      {isAdminOrHR && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h2 className="font-semibold text-gray-700 mb-4">Employees by Department</h2>
            {deptChart.length > 0 ? (
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={deptChart} margin={{ left: -15 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="employees" fill="#3b82f6" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-gray-400 text-sm text-center py-10">No data</p>}
          </div>

          <div className="card">
            <h2 className="font-semibold text-gray-700 mb-4">Employee Status</h2>
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={95} paddingAngle={4} dataKey="value">
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Legend /><Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {isAdminOrHR && (attReport || []).length > 0 && (
        <div className="card p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-700">Attendance — {monthNames[now.getMonth()]} {now.getFullYear()}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr><th className="table-th">Employee</th><th className="table-th">Present</th><th className="table-th">Absent</th><th className="table-th">Half Day</th><th className="table-th">Hours</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(attReport || []).slice(0, 8).map((r: any) => (
                  <tr key={r._id} className="hover:bg-gray-50">
                    <td className="table-td font-medium">{r.employee?.firstName} {r.employee?.lastName}</td>
                    <td className="table-td"><span className="badge-approved">{r.present}</span></td>
                    <td className="table-td"><span className="badge-rejected">{r.absent}</span></td>
                    <td className="table-td"><span className="badge-pending">{r.halfDay}</span></td>
                    <td className="table-td">{(r.totalHours || 0).toFixed(1)}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

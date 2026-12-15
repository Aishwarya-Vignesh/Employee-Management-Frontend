import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { LogIn, LogOut, CheckCircle, Clock, Calendar, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { attendanceAPI } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import StatCard from '../../components/common/StatCard';
import { formatDate, formatTime, monthNames } from '../../utils/helpers';

export default function AttendancePage() {
  const { isAdminOrHR } = useAuth();
  const qc = useQueryClient();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [tab, setTab] = useState<'my' | 'all'>('my');

  const { data: todayStatus, isLoading: todayLoad } = useQuery({ queryKey: ['att-today'], queryFn: () => attendanceAPI.getToday().then(r => r.data).catch(() => null), refetchInterval: 60000 });
  const { data: myAtt, isLoading: myLoad } = useQuery({ queryKey: ['att-my', month, year], queryFn: () => attendanceAPI.getMy({ month, year }).then(r => r.data) });
  const { data: allAtt, isLoading: allLoad } = useQuery({ queryKey: ['att-all'], queryFn: () => attendanceAPI.getAll().then(r => r.data), enabled: isAdminOrHR });

  const checkInMut = useMutation({ mutationFn: () => attendanceAPI.checkIn(), onSuccess: () => { toast.success('Checked in!'); qc.invalidateQueries({ queryKey: ['att-today'] }); qc.invalidateQueries({ queryKey: ['att-my'] }); } });
  const checkOutMut = useMutation({ mutationFn: () => attendanceAPI.checkOut(), onSuccess: () => { toast.success('Checked out!'); qc.invalidateQueries({ queryKey: ['att-today'] }); qc.invalidateQueries({ queryKey: ['att-my'] }); } });

  const records = myAtt || [];
  const present = records.filter((r: any) => ['present', 'late'].includes(r.status)).length;
  const absent = records.filter((r: any) => r.status === 'absent').length;
  const totalHours = records.reduce((s: number, r: any) => s + (r.workingHours || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Attendance</h1>
        <p className="text-sm text-gray-400 mt-1">{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </div>

      {/* Check In/Out Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-blue-100 text-sm font-medium mb-1">Today's Attendance</p>
            {todayLoad ? <p className="text-lg font-bold">Loading...</p> : todayStatus?.checkIn ? (
              <div>
                <p className="text-xl font-bold flex items-center gap-2"><CheckCircle size={20} className="text-green-300" />{todayStatus.status?.toUpperCase()}</p>
                <p className="text-blue-100 text-sm mt-1">Check-in: <strong>{formatTime(todayStatus.checkIn)}</strong></p>
                {todayStatus.checkOut && <p className="text-blue-100 text-sm">Check-out: <strong>{formatTime(todayStatus.checkOut)}</strong> · {todayStatus.workingHours?.toFixed(1)}h worked</p>}
              </div>
            ) : <p className="text-xl font-bold">Not checked in yet</p>}
          </div>
          <div className="flex gap-3 shrink-0">
            {!todayStatus?.checkIn && (
              <button onClick={() => checkInMut.mutate()} disabled={checkInMut.isLoading}
                className="flex items-center gap-2 bg-white text-blue-700 font-semibold px-5 py-2.5 rounded-xl hover:bg-blue-50 transition-colors disabled:opacity-60">
                <LogIn size={17} />{checkInMut.isLoading ? 'Checking in...' : 'Check In'}
              </button>
            )}
            {todayStatus?.checkIn && !todayStatus?.checkOut && (
              <button onClick={() => checkOutMut.mutate()} disabled={checkOutMut.isLoading}
                className="flex items-center gap-2 bg-red-500 hover:bg-red-400 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60">
                <LogOut size={17} />{checkOutMut.isLoading ? 'Checking out...' : 'Check Out'}
              </button>
            )}
            {todayStatus?.checkOut && <p className="text-blue-100 text-sm self-center">✓ Shift complete</p>}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Present Days" value={present} icon={<CheckCircle size={22} className="text-green-600" />} color="bg-green-50" subtitle={`${monthNames[month - 1]} ${year}`} />
        <StatCard title="Absent Days" value={absent} icon={<Calendar size={22} className="text-red-600" />} color="bg-red-50" subtitle={`${monthNames[month - 1]} ${year}`} />
        <StatCard title="Total Hours" value={`${totalHours.toFixed(1)}h`} icon={<Clock size={22} className="text-blue-600" />} color="bg-blue-50" subtitle={`${monthNames[month - 1]} ${year}`} />
      </div>

      {/* Tabs (Admin/HR) */}
      {isAdminOrHR && (
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
          {(['my', 'all'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
              {t === 'my' ? 'My Attendance' : 'All Employees'}
            </button>
          ))}
        </div>
      )}

      {/* My Attendance Table */}
      {tab === 'my' && (
        <div className="card p-0 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">My Attendance Record</h2>
            <div className="flex gap-2">
              <select className="input-field w-28 text-xs py-1.5" value={month} onChange={e => setMonth(Number(e.target.value))}>
                {monthNames.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
              <select className="input-field w-24 text-xs py-1.5" value={year} onChange={e => setYear(Number(e.target.value))}>
                {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          {myLoad ? <Loader /> : records.length === 0 ? <EmptyState title="No records" message="No attendance records for this month." /> : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50"><tr>
                  <th className="table-th">Date</th><th className="table-th">Check In</th>
                  <th className="table-th">Check Out</th><th className="table-th">Hours</th><th className="table-th">Status</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-50">
                  {records.map((r: any) => (
                    <tr key={r._id} className="hover:bg-gray-50">
                      <td className="table-td font-medium">{formatDate(r.date)}</td>
                      <td className="table-td">{r.checkIn ? formatTime(r.checkIn) : <span className="text-gray-300">—</span>}</td>
                      <td className="table-td">{r.checkOut ? formatTime(r.checkOut) : <span className="text-gray-300">—</span>}</td>
                      <td className="table-td">{r.workingHours ? `${r.workingHours.toFixed(1)}h` : <span className="text-gray-300">—</span>}</td>
                      <td className="table-td"><span className={`badge-${r.status}`}>{r.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* All Attendance (Admin/HR) */}
      {tab === 'all' && isAdminOrHR && (
        <div className="card p-0 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <Users size={16} className="text-gray-400" />
            <h2 className="font-semibold text-gray-800">All Employee Attendance (Recent 200)</h2>
          </div>
          {allLoad ? <Loader /> : (allAtt || []).length === 0 ? <EmptyState title="No records found" /> : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50"><tr>
                  <th className="table-th">Employee</th><th className="table-th hidden md:table-cell">Department</th>
                  <th className="table-th">Date</th><th className="table-th">Check In</th>
                  <th className="table-th">Check Out</th><th className="table-th">Hours</th><th className="table-th">Status</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-50">
                  {(allAtt || []).map((r: any) => (
                    <tr key={r._id} className="hover:bg-gray-50">
                      <td className="table-td"><p className="font-medium">{r.employeeId?.firstName} {r.employeeId?.lastName}</p><p className="text-xs text-gray-400">{r.employeeId?.employeeCode}</p></td>
                      <td className="table-td hidden md:table-cell text-gray-500">{r.employeeId?.departmentId?.name || '-'}</td>
                      <td className="table-td">{formatDate(r.date)}</td>
                      <td className="table-td">{r.checkIn ? formatTime(r.checkIn) : '—'}</td>
                      <td className="table-td">{r.checkOut ? formatTime(r.checkOut) : '—'}</td>
                      <td className="table-td">{r.workingHours ? `${r.workingHours.toFixed(1)}h` : '—'}</td>
                      <td className="table-td"><span className={`badge-${r.status}`}>{r.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

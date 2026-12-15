import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Building2, Clock, CalendarDays, DollarSign, UserCircle, LogOut, X, FileSearch } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const nav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', all: true },
  { to: '/employees', icon: Users, label: 'Employees', adminHR: true },
  { to: '/departments', icon: Building2, label: 'Departments', adminHR: true },
  { to: '/attendance', icon: Clock, label: 'Attendance', all: true },
  { to: '/leaves', icon: CalendarDays, label: 'Leaves', all: true },
  { to: '/payroll', icon: DollarSign, label: 'Payroll', all: true },
  { to: '/profile', icon: UserCircle, label: 'Profile', all: true },
  { to: '/resume-analyzer', icon: FileSearch, label: 'Resume Analyser', adminHR: true },
];

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout, isAdminOrHR } = useAuth();
  const items = nav.filter(n => n.all || (n.adminHR && isAdminOrHR));

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/50 z-20 lg:hidden" onClick={onClose} />}
      <aside className={`fixed lg:static top-0 left-0 h-full w-64 bg-slate-900 text-white z-30 flex flex-col transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-700">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-xs font-black">EMS</div>
              <h1 className="font-bold text-white">EMS Portal</h1>
            </div>
            <p className="text-xs text-slate-400 mt-1 ml-10 capitalize">{user?.role} Panel</p>
          </div>
          <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-white"><X size={18} /></button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {items.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`
              }>
              <Icon size={17} />{label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-700">
          <div className="flex items-center gap-3 mb-3 px-1">
            <div className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center text-sm font-bold shrink-0">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
            </div>
          </div>
          <button onClick={logout} className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors">
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}

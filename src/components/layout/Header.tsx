import { Menu, Bell } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getInitials } from '../../utils/helpers';

export default function Header({ onMenu }: { onMenu: () => void }) {
  const { user } = useAuth();
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6 shrink-0">
      <div className="flex items-center gap-3">
        <button onClick={onMenu} className="lg:hidden p-2 rounded-lg hover:bg-gray-100"><Menu size={20} /></button>
        <div className="hidden sm:block">
          <p className="text-sm font-semibold text-gray-800">Welcome, {user?.name}!</p>
          <p className="text-xs text-gray-400">{today}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"><Bell size={19} /></button>
        <div className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
          {getInitials(user?.name || '')}
        </div>
      </div>
    </header>
  );
}

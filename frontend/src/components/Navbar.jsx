import { LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="h-16 border-b border-base-700 bg-base-900 flex items-center justify-between px-6">
      <div className="flex items-center gap-2 text-signal font-mono text-sm tracking-widest uppercase">
        <ShieldCheck size={18} />
        Military Asset Management
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right leading-tight">
          <div className="text-sm font-medium text-stone-100">{user?.username}</div>
          <div className="text-xs text-olive-400 font-mono uppercase">
            {user?.role?.replace('_', ' ')}
            {user?.baseId ? ` · Base #${user.baseId}` : ''}
          </div>
        </div>
        <button
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="flex items-center gap-1.5 text-sm text-stone-400 hover:text-signal transition-colors border border-base-700 rounded px-3 py-1.5"
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </header>
  );
}

import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, ArrowLeftRight, ClipboardList, FileClock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'BASE_COMMANDER', 'LOGISTICS_OFFICER'] },
  { to: '/purchases', label: 'Purchases', icon: ShoppingCart, roles: ['ADMIN', 'LOGISTICS_OFFICER'] },
  { to: '/transfers', label: 'Transfers', icon: ArrowLeftRight, roles: ['ADMIN', 'LOGISTICS_OFFICER', 'BASE_COMMANDER'] },
  { to: '/assignments', label: 'Assignments & Expenditures', icon: ClipboardList, roles: ['ADMIN', 'BASE_COMMANDER'] },
  { to: '/audit-logs', label: 'Audit Logs', icon: FileClock, roles: ['ADMIN'] },
];

export default function Sidebar() {
  const { user } = useAuth();
  const visible = ITEMS.filter((i) => i.roles.includes(user?.role));

  return (
    <aside className="w-64 shrink-0 bg-base-900 border-r border-base-700 hidden md:flex md:flex-col">
      <div className="h-16 flex items-center px-6 border-b border-base-700">
        <span className="text-base font-bold tracking-tight text-stone-100">MILITARY ASSET MANAGEMENT</span>
      </div>
      <nav className="flex-1 py-4 px-3 space-y-1">
        {visible.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                isActive ? 'bg-olive-600/20 text-signal border border-olive-600/40' : 'text-stone-400 hover:bg-base-800 hover:text-stone-100'
              }`
            }
          >
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="p-4 text-[11px] text-stone-600 font-mono border-t border-base-700">
        v1.0 · Base-scoped RBAC active
      </div>
    </aside>
  );
}

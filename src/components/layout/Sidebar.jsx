import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  History,
  LayoutDashboard,
  LogOut,
  Mic,
  PlusCircle,
  Settings,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import Logo from '../common/Logo';
import Avatar from '../common/Avatar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils/cn';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/interview/setup', label: 'New Interview', Icon: PlusCircle },
  { to: '/interview/voice', label: 'Voice Interview', Icon: Mic },
  { to: '/interviews', label: 'Interview History', Icon: History },
  { to: '/analytics', label: 'Performance Analytics', Icon: BarChart3 },
  { to: '/profile', label: 'Profile', Icon: User },
  { to: '/settings', label: 'Settings', Icon: Settings },
];

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast('You have been signed out.', 'info');
    onNavigate?.();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-full w-64 flex-col border-r border-line bg-card">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo />
        <button
          type="button"
          onClick={onNavigate}
          className="rounded-lg p-1.5 text-muted transition hover:bg-line/60 hover:text-ink lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-3 pb-2">
        <div className="flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/5 px-3 py-2 text-xs font-medium text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          AI Workspace
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Dashboard navigation">
        {NAV_ITEMS.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) => cn('sidebar-link', isActive && 'sidebar-link-active')}
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar name={user?.name || 'Guest'} src={user?.avatar} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{user?.name || 'Guest'}</p>
            <p className="truncate text-xs text-muted">{user?.email || 'Not signed in'}</p>
          </div>
        </div>
        <button type="button" onClick={handleLogout} className="sidebar-link mt-1 w-full">
          <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}

export default function Sidebar({ open, onClose }) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden lg:block">
        <SidebarContent />
      </aside>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-stone-950/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.div
              className="absolute inset-y-0 left-0"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.24, ease: 'easeOut' }}
            >
              <SidebarContent onNavigate={onClose} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

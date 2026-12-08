import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Bell, Menu, Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import Sidebar from './Sidebar';
import Avatar from '../common/Avatar';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

const TITLES = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Your interview practice at a glance' },
  '/interview/setup': { title: 'New Interview', subtitle: 'Configure your next mock interview' },
  '/interviews': { title: 'Interview History', subtitle: 'Every session you have completed' },
  '/analytics': { title: 'Performance Analytics', subtitle: 'Track scores and skill progress' },
  '/profile': { title: 'Profile', subtitle: 'Your personal and professional details' },
  '/settings': { title: 'Settings', subtitle: 'Preferences, appearance and account management' },
};

const INITIAL_NOTIFICATIONS = [
  { id: 'n1', title: 'Practice streak', body: 'You completed 3 interviews in the last 7 days.', read: false },
  { id: 'n2', title: 'New feedback available', body: 'Your latest report highlights communication as a strength.', read: false },
  { id: 'n3', title: 'Suggested focus', body: 'Try a system design session to lift your technical score.', read: true },
];

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const panelRef = useRef(null);
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const meta = TITLES[location.pathname] || { title: 'InterviewAI', subtitle: 'AI interview practice' };
  const unread = notifications.filter((item) => !item.read).length;

  useEffect(() => {
    setSidebarOpen(false);
    setPanelOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!panelOpen) return undefined;
    const handleClick = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) setPanelOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [panelOpen]);

  const markAllRead = () => setNotifications((current) => current.map((item) => ({ ...item, read: true })));

  return (
    <div className="min-h-screen bg-surface">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur-md">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-line bg-card p-2 text-ink shadow-sm transition hover:bg-line/50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-semibold text-ink sm:text-lg">{meta.title}</h1>
              <p className="hidden truncate text-xs text-muted sm:block">{meta.subtitle}</p>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-line bg-card p-2 text-muted shadow-sm transition hover:text-ink"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative" ref={panelRef}>
              <button
                type="button"
                onClick={() => setPanelOpen((current) => !current)}
                className="relative rounded-xl border border-line bg-card p-2 text-muted shadow-sm transition hover:text-ink"
                aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
                aria-expanded={panelOpen}
              >
                <Bell className="h-4 w-4" />
                {unread > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger ring-2 ring-card" />
                )}
              </button>

              <AnimatePresence>
                {panelOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-12 w-80 overflow-hidden rounded-2xl border border-line bg-card shadow-lift"
                  >
                    <div className="flex items-center justify-between border-b border-line px-4 py-3">
                      <p className="text-sm font-semibold text-ink">Notifications</p>
                      <button type="button" onClick={markAllRead} className="text-xs font-medium text-primary hover:underline">
                        Mark all read
                      </button>
                    </div>
                    <ul className="max-h-72 overflow-y-auto">
                      {notifications.map((item) => (
                        <li key={item.id} className={cn('border-b border-line/70 last:border-0', !item.read && 'bg-primary/[0.04]')}>
                          <button
                            type="button"
                            onClick={() =>
                              setNotifications((current) =>
                                current.map((entry) => (entry.id === item.id ? { ...entry, read: true } : entry)),
                              )
                            }
                            className="block w-full px-4 py-3 text-left transition hover:bg-line/30"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-medium text-ink">{item.title}</p>
                              {!item.read && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.body}</p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link to="/profile" className="rounded-full" aria-label="Open profile">
              <Avatar name={user?.name || 'Guest'} src={user?.avatar} size="md" />
            </Link>
          </div>
        </header>

        <main className="px-4 pb-14 pt-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

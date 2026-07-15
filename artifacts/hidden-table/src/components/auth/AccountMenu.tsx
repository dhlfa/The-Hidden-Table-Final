import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn, User, Heart, FolderOpen, CalendarDays, BarChart3, Settings as SettingsIcon, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useOutsideClick } from '../../hooks/useOutsideClick';
import { useToast } from '../ui/Toast';

const menuItems = [
  { label: 'Profile Chamber', to: '/profile', icon: User },
  { label: 'Kartu Favorit', to: '/favorites', icon: Heart },
  { label: 'Koleksi', to: '/collections', icon: FolderOpen },
  { label: 'Kalender Pembacaan', to: '/calendar', icon: CalendarDays },
  { label: 'Wawasan Bulanan', to: '/insight', icon: BarChart3 },
  { label: 'Pengaturan Akun', to: '/account-settings', icon: SettingsIcon },
];

/**
 * Guest sign-in pill or logged-in avatar+dropdown, placed alongside the sound
 * toggle so it's reachable from every page without competing with the main nav.
 */
export function AccountMenu() {
  const navigate = useNavigate();
  const { currentUser, isGuest, logout } = useAuth();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEscapeKey(() => setOpen(false), open);
  useOutsideClick(ref, () => setOpen(false), open);

  if (isGuest) {
    return (
      <button
        onClick={() => navigate('/login')}
        className="glass-panel rounded-full px-3 py-2 flex items-center gap-1.5 text-xs font-inter text-muted hover:text-gold transition-colors touch-target"
      >
        <LogIn className="w-3.5 h-3.5" strokeWidth={1.5} /> <span className="hidden sm:inline">Masuk</span>
      </button>
    );
  }

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    showToast('Berhasil keluar.');
    navigate('/chamber', { replace: true });
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Menu akun"
        className="w-9 h-9 rounded-full overflow-hidden touch-target"
        style={{ border: '1.5px solid rgba(200,167,91,0.5)' }}
      >
        {currentUser?.photoUrl ? (
          <img src={currentUser.photoUrl} alt={currentUser.displayName} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-midnight-light font-cinzel text-sm text-gold">
            {currentUser?.displayName?.[0]?.toUpperCase() ?? '✦'}
          </div>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 top-11 glass-panel rounded-xl p-1.5 w-52 z-50"
          >
            <div className="px-3 py-2 border-b border-cream/10 mb-1">
              <p className="font-inter text-xs text-cream truncate">{currentUser?.displayName}</p>
              <p className="font-inter text-[10px] text-muted truncate">{currentUser?.email}</p>
            </div>
            {menuItems.map((item) => (
              <button
                key={item.to}
                onClick={() => { setOpen(false); navigate(item.to); }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-inter text-cream/80 hover:bg-gold/10 hover:text-cream transition-colors touch-target text-left"
              >
                <item.icon className="w-3.5 h-3.5 text-gold/60" strokeWidth={1.5} /> {item.label}
              </button>
            ))}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-inter text-red-400/80 hover:bg-red-900/10 hover:text-red-400 transition-colors touch-target text-left mt-1"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} /> Keluar
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MysticButton } from '../ui/MysticButton';
import { useJournal, clearServerJournalCache } from '../../hooks/useJournal';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../ui/Toast';
import { syncGuestData } from '../../services/authApi';

/**
 * Offered once, right after a guest with existing local readings logs in. Never
 * deletes local data before the server confirms success (`syncGuestData` succeeded),
 * so a failed sync always leaves the guest journal intact and retryable.
 */
export function GuestMigrationModal() {
  const { pendingMigration, setPendingMigration } = useAuth();
  const { entries } = useJournal();
  const { showToast } = useToast();
  const [status, setStatus] = useState<'idle' | 'syncing' | 'failed'>('idle');

  if (!pendingMigration) return null;

  const dismiss = (permanently: boolean) => {
    setPendingMigration(false);
    if (permanently) {
      try { localStorage.setItem('the-hidden-table:migration-declined', 'true'); } catch { /* ignore */ }
    }
  };

  const migrate = async () => {
    setStatus('syncing');
    try {
      await syncGuestData(entries);
      clearServerJournalCache(); // force a fresh pull so the merged/deduped server copy replaces the local cache
      showToast(`${entries.length} pembacaan berhasil dipindahkan ke akun Anda.`);
      setPendingMigration(false);
    } catch (error) {
      setStatus('failed');
      showToast(error instanceof Error ? error.message : 'Gagal memindahkan data.', 'error');
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-midnight/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 12 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.92, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="glass-panel rounded-2xl p-6 max-w-sm w-full text-center"
        >
          <div className="text-2xl mb-3" style={{ color: 'rgba(200,167,91,0.7)' }}>✦</div>
          <h3 className="font-cinzel text-lg text-cream mb-2">Pindahkan Data Lokal?</h3>
          <p className="font-cormorant text-sm text-cream/70 italic mb-6">
            Anda memiliki {entries.length} pembacaan tersimpan di perangkat ini. Pindahkan ke akun Anda agar tersinkron di semua perangkat?
          </p>
          {status === 'failed' && (
            <p className="font-inter text-xs text-red-400/90 mb-4">
              Sinkronisasi gagal. Data lokal Anda tetap aman — coba lagi kapan saja.
            </p>
          )}
          <div className="flex flex-col gap-2.5">
            <MysticButton onClick={migrate} disabled={status === 'syncing'} fullWidth>
              {status === 'syncing' ? 'Memindahkan…' : status === 'failed' ? 'Coba Lagi' : 'Pindahkan Sekarang'}
            </MysticButton>
            <div className="flex gap-2.5">
              <MysticButton variant="ghost" size="sm" fullWidth onClick={() => dismiss(false)} disabled={status === 'syncing'}>Nanti</MysticButton>
              <MysticButton variant="outline" size="sm" fullWidth onClick={() => dismiss(true)} disabled={status === 'syncing'}>Jangan Pindahkan</MysticButton>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

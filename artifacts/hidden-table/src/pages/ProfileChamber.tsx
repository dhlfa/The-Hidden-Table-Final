import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PageTransition } from '../components/ui/PageTransition';
import { BackButton } from '../components/ui/BackButton';
import { SectionTitle } from '../components/ui/SectionTitle';
import { MysticButton } from '../components/ui/MysticButton';
import { useAuth } from '../hooks/useAuth';
import { useJournal } from '../hooks/useJournal';
import { staggerContainer, staggerItem } from '../animations/presets';
import { formatDate } from '../utils/date';
import { getStreak, getTotalReadings, getMemberLevel } from '../services/streak';

export function ProfileChamber() {
  const navigate = useNavigate();
  const { currentUser, isGuest } = useAuth();
  const { entries } = useJournal();

  const streak = useMemo(() => getStreak(), [entries]);
  const totalReadings = useMemo(() => getTotalReadings(), [entries]);
  const memberInfo = useMemo(() => getMemberLevel(totalReadings), [totalReadings]);

  const stats = useMemo(() => {
    const spreadCounts = new Map<string, number>();
    const cardCounts = new Map<string, number>();
    const categoryCounts = new Map<string, number>();
    for (const entry of entries) {
      spreadCounts.set(entry.spreadName, (spreadCounts.get(entry.spreadName) ?? 0) + 1);
      categoryCounts.set(entry.category, (categoryCounts.get(entry.category) ?? 0) + 1);
      for (const c of entry.cards) cardCounts.set(c.card.name, (cardCounts.get(c.card.name) ?? 0) + 1);
    }
    const top = (map: Map<string, number>) => [...map.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return {
      favoriteSpread: top(spreadCounts),
      mostFrequentCard: top(cardCounts),
      mostCommonCategory: top(categoryCounts),
    };
  }, [entries]);

  if (isGuest) {
    return (
      <PageTransition>
        <div className="min-h-screen px-4 py-8 flex flex-col items-center justify-center text-center">
          <BackButton to="/chamber" label="Kembali" />
          <p className="font-cormorant text-lg text-muted italic mt-8 mb-6 max-w-sm">
            Masuk dengan Google untuk melihat Profile Chamber Anda dan menyinkronkan progres di semua perangkat.
          </p>
          <MysticButton onClick={() => navigate('/login')}>Masuk Sekarang</MysticButton>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="min-h-screen px-4 py-6 md:py-8">
        <div className="max-w-2xl mx-auto">
          <BackButton to="/chamber" label="Kembali" />
          <div className="flex flex-col items-center mt-6 mb-8">
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="w-20 h-20 rounded-full overflow-hidden mb-4"
              style={{ border: '2px solid rgba(200,167,91,0.5)', boxShadow: '0 0 20px rgba(200,167,91,0.25)' }}
            >
              {currentUser?.photoUrl ? (
                <img src={currentUser.photoUrl} alt={currentUser.displayName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-midnight-light font-cinzel text-2xl text-gold">
                  {currentUser?.displayName?.[0]?.toUpperCase() ?? '✦'}
                </div>
              )}
            </motion.div>
            <SectionTitle>{currentUser?.displayName || 'Penjaga Tanpa Nama'}</SectionTitle>
            <p className="font-inter text-xs text-muted mt-1">{currentUser?.email}</p>
            <span className="font-cinzel text-xs text-gold-light mt-2 px-3 py-1 rounded-full border border-gold/30 bg-gold/10">
              {memberInfo.level.name}
            </span>
          </div>

          {memberInfo.next && (
            <div className="glass-panel rounded-xl px-4 py-3 mb-6 max-w-sm mx-auto">
              <div className="h-1.5 rounded-full bg-midnight-light/60 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-gold/40 to-gold-light/60"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.round(memberInfo.progress * 100)}%` }}
                  transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
                />
              </div>
              <p className="font-inter text-[10px] text-muted mt-1.5 text-center">Menuju {memberInfo.next.name}</p>
            </div>
          )}

          <motion.div variants={staggerContainer} initial="initial" animate="animate" className="grid grid-cols-2 gap-3 mb-6">
            <motion.div variants={staggerItem} className="glass-panel rounded-xl p-4 text-center">
              <p className="font-cinzel text-2xl text-gold-light">{totalReadings}</p>
              <p className="font-inter text-[10px] text-muted mt-1 uppercase tracking-wide">Total Pembacaan</p>
            </motion.div>
            <motion.div variants={staggerItem} className="glass-panel rounded-xl p-4 text-center">
              <p className="font-cinzel text-2xl text-gold-light">{streak.current}</p>
              <p className="font-inter text-[10px] text-muted mt-1 uppercase tracking-wide">Streak Berjalan</p>
            </motion.div>
            <motion.div variants={staggerItem} className="glass-panel rounded-xl p-4 text-center">
              <p className="font-cinzel text-2xl text-gold-light">{streak.longest}</p>
              <p className="font-inter text-[10px] text-muted mt-1 uppercase tracking-wide">Rekor Streak</p>
            </motion.div>
            <motion.div variants={staggerItem} className="glass-panel rounded-xl p-4 text-center">
              <p className="font-cinzel text-2xl text-gold-light">{entries.filter((e) => e.favorite).length}</p>
              <p className="font-inter text-[10px] text-muted mt-1 uppercase tracking-wide">Favorit</p>
            </motion.div>
          </motion.div>

          <div className="glass-panel rounded-xl p-5 mb-6 space-y-3">
            <h3 className="font-cinzel text-sm text-gold-light mb-1">Pola Pembacaan</h3>
            <div className="flex justify-between font-inter text-xs"><span className="text-muted">Spread favorit</span><span className="text-cream">{stats.favoriteSpread ?? '—'}</span></div>
            <div className="flex justify-between font-inter text-xs"><span className="text-muted">Kartu paling sering</span><span className="text-cream">{stats.mostFrequentCard ?? '—'}</span></div>
            <div className="flex justify-between font-inter text-xs"><span className="text-muted">Kategori paling sering</span><span className="text-cream">{stats.mostCommonCategory ?? '—'}</span></div>
          </div>

          {entries[0] && (
            <div className="glass-panel rounded-xl p-5">
              <h3 className="font-cinzel text-sm text-gold-light mb-2">Pembacaan Terakhir</h3>
              <p className="font-cormorant text-sm text-cream/80 italic mb-1 truncate">{entries[0].question || 'Kartu Harian'}</p>
              <p className="font-inter text-[11px] text-muted">{entries[0].spreadName} · {formatDate(entries[0].date)}</p>
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}

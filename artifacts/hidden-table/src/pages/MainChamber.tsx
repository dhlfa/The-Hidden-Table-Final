import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { LayoutGrid, Sun, BookMarked, Settings as SettingsIcon, Sparkles } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
import { RoundTable } from '../components/chamber/RoundTable';
import { CandleGlow } from '../components/chamber/CandleGlow';
import { OldBook } from '../components/chamber/OldBook';
import { HourglassIcon } from '../components/chamber/Hourglass';
import { AntiqueCompass } from '../components/chamber/Compass';
import { CardBack } from '../components/cards/CardFaces';
import { useSettings } from '../hooks/useSettings';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useIsMobile } from '../hooks/useIsMobile';
import { useJournal } from '../hooks/useJournal';
import { staggerContainer, staggerItem } from '../animations/presets';
import { formatDate } from '../utils/date';
import { getStreak, getTotalReadings, getMemberLevel } from '../services/streak';

interface MenuItem { label: string; to: string; icon: typeof Sparkles; }

const menuItems: MenuItem[] = [
  { label: 'Mulai Pembacaan', to: '/reading', icon: Sparkles },
  { label: 'Arsip Kartu', to: '/archive', icon: LayoutGrid },
  { label: 'Kartu Harian', to: '/daily', icon: Sun },
  { label: 'Jurnal Pembacaan', to: '/journal', icon: BookMarked },
  { label: 'Pengaturan', to: '/settings', icon: SettingsIcon },
];

export function MainChamber() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const reducedMotion = useReducedMotion(settings.reduceMotion);
  const isMobile = useIsMobile();
  const { entries } = useJournal();

  const lastReading = entries[0];
  const favoriteCount = useMemo(() => entries.filter((e) => e.favorite).length, [entries]);
  const streak = useMemo(() => getStreak(), [entries]);
  const memberInfo = useMemo(() => getMemberLevel(getTotalReadings()), [entries]);

  return (
    <PageTransition>
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8">
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={reducedMotion
            ? { opacity: 1, y: 0 }
            : { opacity: 1, y: 0, backgroundPositionX: ['0%', '200%'] }}
          transition={{
            opacity: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
            y: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
            backgroundPositionX: { duration: 8, repeat: Infinity, ease: 'linear', delay: 0.8 },
          }}
          className="font-cinzel text-2xl md:text-3xl tracking-wide mb-2 bg-clip-text text-transparent"
          style={{
            backgroundImage: 'linear-gradient(90deg, #E8E4D8 0%, #C8A75B 25%, #E3C778 50%, #C8A75B 75%, #E8E4D8 100%)',
            backgroundSize: '200% auto',
            WebkitBackgroundClip: 'text',
          }}
        >
          The Hidden Table
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.3 }}
          className="font-cormorant text-base text-muted italic mb-8">Ruang ini menanti pertanyaan Anda.</motion.p>

        <div className="relative flex items-center justify-center mb-8 md:mb-12">
          <RoundTable>
            <div className="relative flex items-center justify-center" style={{ width: 200, height: 200 }}>
              <motion.div initial={{ opacity: 0, y: 10 }}
                animate={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, -3, 0] }}
                transition={reducedMotion ? { duration: 0.5 } : { duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute"><CardBack size="md" /></motion.div>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.2 }}
                className="absolute" style={{ top: -10, left: -50 }}><CandleGlow size={30} /></motion.div>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.3 }}
                className="absolute" style={{ top: -10, right: -50 }}><CandleGlow size={30} /></motion.div>
              <div className="absolute" style={{ bottom: -10, left: -40 }}><OldBook /></div>
              <div className="absolute" style={{ bottom: -10, right: -40 }}><HourglassIcon /></div>
              <div className="absolute" style={{ top: -30, left: '50%', transform: 'translateX(-50%)' }}><AntiqueCompass /></div>
            </div>
          </RoundTable>
        </div>

        {entries.length > 0 && (
          <motion.button
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.4 }}
            onClick={() => navigate('/journal')}
            className="glass-panel rounded-xl px-4 py-3 mb-3 max-w-sm w-full text-left hover:border-gold/30 transition-colors touch-target"
          >
            <p className="font-inter text-[10px] text-gold/60 uppercase tracking-wider mb-1">Lanjutkan Refleksi Terakhir</p>
            <p className="font-cinzel text-sm text-cream truncate">{lastReading?.question || 'Kartu Harian'}</p>
            <p className="font-inter text-[11px] text-muted mt-0.5">
              {lastReading?.spreadName} · {lastReading ? formatDate(lastReading.date) : ''}
              {entries.length > 1 && ` · ${entries.length} pembacaan tersimpan`}
              {favoriteCount > 0 && ` · ${favoriteCount} favorit`}
            </p>
          </motion.button>
        )}

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.5 }}
          className="glass-panel rounded-xl px-4 py-3 mb-6 max-w-sm w-full">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-cinzel text-xs text-gold-light">{memberInfo.level.name}</span>
            <span className="font-inter text-[11px] text-muted flex items-center gap-1">
              <motion.span
                animate={reducedMotion ? {} : { scale: [1, 1.25, 1], rotate: [0, -6, 6, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                style={{ display: 'inline-block' }}
              >
                🔥
              </motion.span>
              {streak.current} hari beruntun{streak.longest > streak.current ? ` · rekor ${streak.longest}` : ''}
            </span>
          </div>
          {memberInfo.next && (
            <>
              <div className="h-1.5 rounded-full bg-midnight-light/60 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-gold/40 to-gold-light/60"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.round(memberInfo.progress * 100)}%` }}
                  transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.6 }}
                />
              </div>
              <p className="font-inter text-[10px] text-muted mt-1">Menuju {memberInfo.next.name}</p>
            </>
          )}
        </motion.div>

        {isMobile ? (
          <motion.div variants={staggerContainer} initial="initial" animate="animate" className="w-full max-w-sm space-y-3">
            {menuItems.map((item) => (
              <motion.button key={item.to} variants={staggerItem} whileTap={{ scale: 0.95 }}
                whileHover={{ x: 4 }}
                onClick={() => navigate(item.to)}
                className="w-full glass-panel rounded-xl p-4 flex items-center gap-4 hover:border-gold/30 transition-colors touch-target text-left group">
                <motion.span whileHover={{ rotate: 12, scale: 1.15 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }}>
                  <item.icon className="w-5 h-5 text-gold/60 flex-shrink-0 group-hover:text-gold-light transition-colors" strokeWidth={1.5} />
                </motion.span>
                <span className="font-cinzel text-base text-cream">{item.label}</span>
              </motion.button>
            ))}
          </motion.div>
        ) : (
          <motion.div variants={staggerContainer} initial="initial" animate="animate"
            className="flex flex-wrap justify-center gap-3 max-w-3xl">
            {menuItems.map((item) => (
              <motion.button key={item.to} variants={staggerItem} whileHover={{ y: -6, scale: 1.06 }} whileTap={{ scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                onClick={() => navigate(item.to)}
                className="glass-panel rounded-xl px-5 py-3 flex items-center gap-2.5 hover:border-gold/40 hover:shadow-gold-sm transition-all touch-target whitespace-nowrap group">
                <motion.span whileHover={{ rotate: -10, scale: 1.2 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }}>
                  <item.icon className="w-4 h-4 text-gold/60 group-hover:text-gold-light transition-colors" strokeWidth={1.5} />
                </motion.span>
                <span className="font-cinzel text-sm text-cream">{item.label}</span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </div>
    </PageTransition>
  );
}

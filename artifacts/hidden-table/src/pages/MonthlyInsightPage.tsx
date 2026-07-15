import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { PageTransition } from '../components/ui/PageTransition';
import { BackButton } from '../components/ui/BackButton';
import { SectionTitle } from '../components/ui/SectionTitle';
import { useJournal } from '../hooks/useJournal';
import { staggerContainer, staggerItem } from '../animations/presets';

const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export function MonthlyInsightPage() {
  const { entries } = useJournal();

  const insight = useMemo(() => {
    const now = new Date();
    const monthEntries = entries.filter((e) => {
      const d = new Date(e.date);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    });

    const cardCounts = new Map<string, number>();
    const categoryCounts = new Map<string, number>();
    const moodDelta: number[] = [];
    for (const entry of monthEntries) {
      for (const c of entry.cards) cardCounts.set(c.card.name, (cardCounts.get(c.card.name) ?? 0) + 1);
      categoryCounts.set(entry.category, (categoryCounts.get(entry.category) ?? 0) + 1);
      if (typeof entry.moodBefore === 'number' && typeof entry.moodAfter === 'number') {
        moodDelta.push(entry.moodAfter - entry.moodBefore);
      }
    }

    const topCards = [...cardCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    const topCategory = [...categoryCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    const avgMoodDelta = moodDelta.length > 0 ? moodDelta.reduce((a, b) => a + b, 0) / moodDelta.length : null;

    return { count: monthEntries.length, topCards, topCategory, avgMoodDelta };
  }, [entries]);

  const now = new Date();

  return (
    <PageTransition>
      <div className="min-h-screen px-4 py-6 md:py-8">
        <div className="max-w-lg mx-auto">
          <BackButton to="/chamber" label="Kembali" />
          <SectionTitle className="mt-6 mb-1">Wawasan Bulanan</SectionTitle>
          <p className="text-center font-cormorant text-base text-muted italic mb-8">{MONTH_NAMES[now.getMonth()]} {now.getFullYear()}</p>

          {insight.count === 0 ? (
            <div className="glass-panel rounded-xl p-8 text-center">
              <p className="font-cormorant text-lg text-muted italic">Belum ada pembacaan bulan ini. Mulai satu untuk melihat wawasan Anda di sini.</p>
            </div>
          ) : (
            <motion.div variants={staggerContainer} initial="initial" animate="animate" className="space-y-4">
              <motion.div variants={staggerItem} className="glass-panel rounded-xl p-5 text-center">
                <p className="font-cinzel text-3xl text-gold-light">{insight.count}</p>
                <p className="font-inter text-xs text-muted mt-1 uppercase tracking-wide">Pembacaan Bulan Ini</p>
              </motion.div>

              {insight.topCards.length > 0 && (
                <motion.div variants={staggerItem} className="glass-panel rounded-xl p-5">
                  <h3 className="font-cinzel text-sm text-gold-light mb-3">Kartu yang Sering Muncul</h3>
                  <div className="space-y-2">
                    {insight.topCards.map(([name, count]) => (
                      <div key={name} className="flex items-center justify-between">
                        <span className="font-inter text-sm text-cream/80">{name}</span>
                        <span className="font-inter text-xs text-gold/70">{count}x</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {insight.topCategory && (
                <motion.div variants={staggerItem} className="glass-panel rounded-xl p-5">
                  <h3 className="font-cinzel text-sm text-gold-light mb-2">Tema Dominan</h3>
                  <p className="font-cormorant text-lg text-cream italic">{insight.topCategory[0]}</p>
                  <p className="font-inter text-[11px] text-muted mt-1">{insight.topCategory[1]} dari {insight.count} pembacaan</p>
                </motion.div>
              )}

              {insight.avgMoodDelta !== null && (
                <motion.div variants={staggerItem} className="glass-panel rounded-xl p-5">
                  <h3 className="font-cinzel text-sm text-gold-light mb-2">Perubahan Suasana Hati</h3>
                  <p className="font-cormorant text-lg italic" style={{ color: insight.avgMoodDelta >= 0 ? '#8FBF7A' : '#D47A6E' }}>
                    {insight.avgMoodDelta >= 0 ? '+' : ''}{insight.avgMoodDelta.toFixed(1)} rata-rata
                  </p>
                  <p className="font-inter text-[11px] text-muted mt-1">Dibandingkan sebelum dan sesudah pembacaan.</p>
                </motion.div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}

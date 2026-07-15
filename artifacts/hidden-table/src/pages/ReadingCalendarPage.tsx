import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
import { BackButton } from '../components/ui/BackButton';
import { SectionTitle } from '../components/ui/SectionTitle';
import { useJournal } from '../hooks/useJournal';
import { APP_TIME_ZONE } from '../utils/date';

function dateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export function ReadingCalendarPage() {
  const { entries } = useJournal();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const activityByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of entries) {
      const key = dateKey(new Date(entry.date));
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [entries]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = dateKey(new Date());

  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const monthTotal = useMemo(() => {
    let total = 0;
    for (const [key, count] of activityByDay) {
      const [y, m] = key.split('-').map(Number);
      if (y === year && m === month + 1) total += count;
    }
    return total;
  }, [activityByDay, year, month]);

  return (
    <PageTransition>
      <div className="min-h-screen px-4 py-6 md:py-8">
        <div className="max-w-lg mx-auto">
          <BackButton to="/chamber" label="Kembali" />
          <SectionTitle className="mt-6 mb-2">Kalender Pembacaan</SectionTitle>
          <p className="text-center font-cormorant text-base text-muted italic mb-6">{monthTotal} pembacaan bulan ini.</p>

          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between mb-5">
              <button onClick={() => setCursor(new Date(year, month - 1, 1))} className="touch-target text-muted hover:text-gold transition-colors">
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <span className="font-cinzel text-sm text-cream">{MONTH_NAMES[month]} {year}</span>
              <button onClick={() => setCursor(new Date(year, month + 1, 1))} className="touch-target text-muted hover:text-gold transition-colors">
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
              {WEEKDAYS.map((d) => (
                <span key={d} className="font-inter text-[10px] text-muted text-center uppercase">{d}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {cells.map((day, idx) => {
                if (day === null) return <div key={`empty-${idx}`} />;
                const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const count = activityByDay.get(key) ?? 0;
                const isToday = key === todayKey;
                return (
                  <motion.div
                    key={key}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25, delay: idx * 0.005 }}
                    className={`aspect-square rounded-lg flex flex-col items-center justify-center text-[11px] font-inter relative ${isToday ? 'ring-1 ring-gold/60' : ''}`}
                    style={{
                      background: count > 0 ? `rgba(200,167,91,${Math.min(0.12 + count * 0.15, 0.55)})` : 'rgba(255,255,255,0.02)',
                      color: count > 0 ? '#F5F0E6' : 'rgba(245,240,230,0.4)',
                    }}
                  >
                    {day}
                    {count > 0 && <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-gold" />}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, X } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
import { BackButton } from '../components/ui/BackButton';
import { SectionTitle } from '../components/ui/SectionTitle';
import { TarotCard } from '../components/cards/CardFaces';
import { tarotCards } from '../data/cards';
import { useFavoriteCards } from '../hooks/useFavoriteCards';
import { useEscapeKey } from '../hooks/useEscapeKey';
import type { TarotCardData } from '../types';

export function FavoriteCardsPage() {
  const { favorites, toggleFavorite } = useFavoriteCards();
  const [selected, setSelected] = useState<TarotCardData | null>(null);
  useEscapeKey(() => setSelected(null));

  const favoriteCards = useMemo(
    () => favorites
      .map((f) => tarotCards.find((c) => c.id === f.cardId))
      .filter((c): c is TarotCardData => c !== undefined),
    [favorites],
  );

  return (
    <PageTransition>
      <div className="min-h-screen px-4 py-6 md:py-8">
        <div className="max-w-5xl mx-auto">
          <BackButton to="/chamber" label="Kembali" />
          <SectionTitle className="mt-6 mb-2">Kartu Favorit</SectionTitle>
          <p className="text-center font-cormorant text-base text-muted italic mb-6">
            Kartu yang paling beresonansi dengan Anda, disimpan untuk direnungkan kembali.
          </p>

          {favoriteCards.length === 0 ? (
            <div className="glass-panel rounded-xl p-8 max-w-md mx-auto text-center">
              <Heart className="w-8 h-8 mx-auto mb-3 text-muted/50" strokeWidth={1.5} />
              <p className="font-cormorant text-lg text-muted italic">
                Belum ada kartu favorit. Buka Arsip Kartu dan tandai kartu yang berkesan bagi Anda.
              </p>
            </div>
          ) : (
            <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              <AnimatePresence>
                {favoriteCards.map((card) => (
                  <motion.button key={card.id} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.3 }} onClick={() => setSelected(card)}
                    className="relative glass-panel rounded-xl p-3 flex flex-col items-center gap-2 hover:border-gold/30 hover:shadow-gold-sm transition-all touch-target">
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(card.id); }}
                      className="absolute top-2 right-2 z-10 touch-target"
                      aria-label={`Hapus ${card.name} dari favorit`}
                    >
                      <Heart className="w-4 h-4 fill-gold/70 text-gold/70" strokeWidth={1.5} />
                    </button>
                    <div className="w-full aspect-[2/3] rounded-lg flex items-center justify-center"
                      style={{ background: 'linear-gradient(135deg, #151C2E 0%, #0E1426 100%)', border: `1px solid ${card.accentColor}30` }}>
                      <span className="font-cinzel text-2xl" style={{ color: `${card.accentColor}60` }}>✦</span>
                    </div>
                    <span className="font-cinzel text-xs text-cream text-center leading-tight">{card.name}</span>
                  </motion.button>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>

        <AnimatePresence>
          {selected && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)}
              className="fixed inset-0 bg-midnight/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()} className="glass-panel rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto relative">
                <button onClick={() => setSelected(null)} className="absolute top-4 right-4 text-muted hover:text-cream transition-colors touch-target">
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
                <div className="flex flex-col items-center mb-4"><TarotCard card={selected} orientation="upright" revealed size="lg" /></div>
                <h3 className="font-cinzel text-xl text-cream text-center mb-4">{selected.name}</h3>
                <div className="space-y-3">
                  <div><p className="font-cinzel text-xs text-gold-light mb-1">Posisi Tegak</p><p className="font-cormorant text-sm text-cream/70 leading-relaxed">{selected.upright}</p></div>
                  <div><p className="font-cinzel text-xs text-gold-light mb-1">Posisi Terbalik</p><p className="font-cormorant text-sm text-cream/70 leading-relaxed">{selected.reversed}</p></div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}

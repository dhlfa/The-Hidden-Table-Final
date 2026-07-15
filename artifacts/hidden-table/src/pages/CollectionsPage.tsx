import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderPlus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
import { BackButton } from '../components/ui/BackButton';
import { SectionTitle } from '../components/ui/SectionTitle';
import { MysticButton } from '../components/ui/MysticButton';
import { useCollections } from '../hooks/useCollections';
import { useJournal } from '../hooks/useJournal';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { formatDate } from '../utils/date';

export function CollectionsPage() {
  const { collections, create, remove, addReading, removeReading } = useCollections();
  const { entries } = useJournal();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  useEscapeKey(() => { setCreating(false); setConfirmDelete(null); });

  const handleCreate = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    create(trimmed);
    setName('');
    setCreating(false);
  };

  return (
    <PageTransition>
      <div className="min-h-screen px-4 py-6 md:py-8">
        <div className="max-w-2xl mx-auto">
          <BackButton to="/chamber" label="Kembali" />
          <div className="flex items-center justify-between mt-6 mb-6">
            <SectionTitle className="text-left">Koleksi</SectionTitle>
            <MysticButton size="sm" onClick={() => setCreating(true)}>
              <FolderPlus className="w-3.5 h-3.5" strokeWidth={1.5} /> Baru
            </MysticButton>
          </div>

          {collections.length === 0 && !creating && (
            <div className="glass-panel rounded-xl p-8 text-center">
              <p className="font-cormorant text-lg text-muted italic">
                Kelompokkan pembacaan Anda ke dalam koleksi bertema — misalnya "Karier 2026" atau "Refleksi Cinta".
              </p>
            </div>
          )}

          <div className="space-y-3">
            {collections.map((collection) => {
              const readings = entries.filter((e) => collection.readingIds.includes(e.id));
              const isOpen = expanded === collection.id;
              return (
                <motion.div key={collection.id} layout className="glass-panel rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <button className="flex-1 text-left touch-target" onClick={() => setExpanded(isOpen ? null : collection.id)}>
                      <h3 className="font-cinzel text-sm text-cream">{collection.name}</h3>
                      <p className="font-inter text-[11px] text-muted mt-0.5">{readings.length} pembacaan</p>
                    </button>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setExpanded(isOpen ? null : collection.id)} className="touch-target text-muted hover:text-cream">
                        {isOpen ? <ChevronUp className="w-4 h-4" strokeWidth={1.5} /> : <ChevronDown className="w-4 h-4" strokeWidth={1.5} />}
                      </button>
                      <button onClick={() => setConfirmDelete(collection.id)} className="touch-target text-muted hover:text-red-400">
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <div className="mt-3 pt-3 border-t border-cream/10 space-y-2">
                          {readings.length === 0 && <p className="font-inter text-xs text-muted">Belum ada pembacaan di koleksi ini.</p>}
                          {readings.map((r) => (
                            <div key={r.id} className="flex items-center justify-between text-xs font-inter">
                              <span className="text-cream/80 truncate">{r.question || r.spreadName} · {formatDate(r.date)}</span>
                              <button onClick={() => removeReading(collection.id, r.id)} className="text-muted hover:text-red-400 touch-target ml-2 flex-shrink-0">Keluarkan</button>
                            </div>
                          ))}
                          <details className="mt-2">
                            <summary className="font-inter text-xs text-gold/70 cursor-pointer touch-target">+ Tambah pembacaan</summary>
                            <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
                              {entries.filter((e) => !collection.readingIds.includes(e.id)).map((e) => (
                                <button key={e.id} onClick={() => addReading(collection.id, e.id)}
                                  className="w-full text-left font-inter text-xs text-cream/70 hover:text-gold px-2 py-1.5 rounded hover:bg-gold/5 touch-target truncate">
                                  {e.question || e.spreadName} · {formatDate(e.date)}
                                </button>
                              ))}
                            </div>
                          </details>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>

        <AnimatePresence>
          {creating && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCreating(false)}
              className="fixed inset-0 bg-midnight/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()} className="glass-panel rounded-2xl p-6 max-w-sm w-full">
                <h3 className="font-cinzel text-base text-cream mb-4 text-center">Koleksi Baru</h3>
                <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                  placeholder="Nama koleksi..."
                  className="w-full glass-panel rounded-lg px-4 py-2.5 text-sm text-cream font-inter placeholder:text-muted/50 focus:outline-none focus:border-gold/30 transition-colors mb-4" />
                <div className="flex gap-3 justify-center">
                  <MysticButton variant="ghost" onClick={() => setCreating(false)}>Batal</MysticButton>
                  <MysticButton onClick={handleCreate} disabled={!name.trim()}>Buat</MysticButton>
                </div>
              </motion.div>
            </motion.div>
          )}
          {confirmDelete && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConfirmDelete(null)}
              className="fixed inset-0 bg-midnight/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()} className="glass-panel rounded-2xl p-6 max-w-sm w-full text-center">
                <p className="font-cormorant text-lg text-cream/80 italic mb-6">Hapus koleksi ini? Pembacaan di dalamnya tidak akan terhapus.</p>
                <div className="flex gap-3 justify-center">
                  <MysticButton variant="ghost" onClick={() => setConfirmDelete(null)}>Batal</MysticButton>
                  <MysticButton variant="danger" onClick={() => { remove(confirmDelete); setConfirmDelete(null); }}>Hapus</MysticButton>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}

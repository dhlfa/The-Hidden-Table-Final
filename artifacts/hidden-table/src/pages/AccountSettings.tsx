import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, Download, Trash2 } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
import { BackButton } from '../components/ui/BackButton';
import { SectionTitle } from '../components/ui/SectionTitle';
import { MysticButton } from '../components/ui/MysticButton';
import { useAuth } from '../hooks/useAuth';
import { useJournal } from '../hooks/useJournal';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { useToast } from '../components/ui/Toast';
import { downloadBackup } from '../services/backup';
import { formatDate } from '../utils/date';

export function AccountSettings() {
  const navigate = useNavigate();
  const { currentUser, isGuest, logout, actionPending } = useAuth();
  const { clearAll } = useJournal();
  const { showToast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEscapeKey(() => setConfirmDelete(false));

  if (isGuest) {
    return (
      <PageTransition>
        <div className="min-h-screen px-4 py-8 flex flex-col items-center justify-center text-center">
          <BackButton to="/chamber" label="Kembali" />
          <p className="font-cormorant text-lg text-muted italic mt-8 mb-6 max-w-sm">
            Masuk untuk melihat pengaturan akun Anda.
          </p>
          <MysticButton onClick={() => navigate('/login')}>Masuk Sekarang</MysticButton>
        </div>
      </PageTransition>
    );
  }

  const handleLogout = async () => {
    await logout();
    showToast('Berhasil keluar.');
    navigate('/chamber', { replace: true });
  };

  const handleExport = () => {
    downloadBackup();
    showToast('Data lokal Anda berhasil diunduh.');
  };

  const handleDeleteAccountData = () => {
    clearAll();
    setConfirmDelete(false);
    showToast('Data pembacaan lokal telah dihapus.');
  };

  return (
    <PageTransition>
      <div className="min-h-screen px-4 py-6 md:py-8">
        <div className="max-w-lg mx-auto">
          <BackButton to="/profile" label="Kembali" />
          <SectionTitle className="mt-6 mb-8">Pengaturan Akun</SectionTitle>

          <div className="space-y-6">
            <div className="glass-panel rounded-xl p-5">
              <h3 className="font-cinzel text-sm text-gold-light mb-4">Informasi Akun</h3>
              <div className="space-y-2.5 font-inter text-sm">
                <div className="flex justify-between"><span className="text-muted">Email</span><span className="text-cream">{currentUser?.email}</span></div>
                <div className="flex justify-between"><span className="text-muted">Nama</span><span className="text-cream">{currentUser?.displayName}</span></div>
                <div className="flex justify-between"><span className="text-muted">Penyedia</span><span className="text-cream capitalize">{currentUser?.provider ?? 'google'}</span></div>
                {currentUser?.createdAt && (
                  <div className="flex justify-between"><span className="text-muted">Bergabung sejak</span><span className="text-cream">{formatDate(currentUser.createdAt)}</span></div>
                )}
              </div>
            </div>

            <div className="glass-panel rounded-xl p-5">
              <h3 className="font-cinzel text-sm text-gold-light mb-3">Data Saya</h3>
              <p className="font-inter text-xs text-muted mb-4">Unduh salinan seluruh data lokal (jurnal, favorit, pengaturan) sebagai berkas JSON.</p>
              <MysticButton variant="outline" size="sm" onClick={handleExport}>
                <Download className="w-3.5 h-3.5" strokeWidth={1.5} /> Unduh Data Saya
              </MysticButton>
            </div>

            <div className="glass-panel rounded-xl p-5">
              <h3 className="font-cinzel text-sm text-gold-light mb-3">Sesi</h3>
              <MysticButton variant="ghost" size="sm" onClick={handleLogout} disabled={actionPending}>
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} /> {actionPending ? 'Keluar…' : 'Keluar dari Akun'}
              </MysticButton>
            </div>

            <div className="glass-panel rounded-xl p-5">
              <h3 className="font-cinzel text-sm text-gold-light mb-3">Zona Berbahaya</h3>
              <p className="font-inter text-xs text-muted mb-4">Menghapus data pembacaan bersifat permanen di perangkat ini. Cadangan cloud Anda tidak berubah kecuali Anda menghubungi dukungan.</p>
              <MysticButton variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Hapus Data Pembacaan Lokal
              </MysticButton>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {confirmDelete && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConfirmDelete(false)}
              className="fixed inset-0 bg-midnight/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()} className="glass-panel rounded-2xl p-6 max-w-sm w-full text-center">
                <p className="font-cormorant text-lg text-cream/80 italic mb-6">Hapus seluruh data pembacaan di perangkat ini?</p>
                <div className="flex gap-3 justify-center">
                  <MysticButton variant="ghost" onClick={() => setConfirmDelete(false)}>Batal</MysticButton>
                  <MysticButton variant="danger" onClick={handleDeleteAccountData}>Hapus</MysticButton>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  );
}

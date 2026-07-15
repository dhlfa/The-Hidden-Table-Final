import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PageTransition } from '../components/ui/PageTransition';
import { BackButton } from '../components/ui/BackButton';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';
import { useAuth } from '../hooks/useAuth';
import { useJournal } from '../hooks/useJournal';
import { useToast } from '../components/ui/Toast';

export function LoginPage() {
  const navigate = useNavigate();
  const { loginWithGoogle, actionPending, setPendingMigration } = useAuth();
  const { entries } = useJournal();
  const { showToast } = useToast();
  const [error, setError] = useState<string | null>(null);

  const handleCredential = async (idToken: string) => {
    setError(null);
    try {
      await loginWithGoogle(idToken);
      const declined = (() => {
        try { return localStorage.getItem('the-hidden-table:migration-declined') === 'true'; } catch { return false; }
      })();
      if (entries.length > 0 && !declined) setPendingMigration(true);
      showToast('Berhasil masuk. Selamat datang kembali.');
      navigate('/chamber', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk dengan Google.');
    }
  };

  return (
    <PageTransition>
      <div className="min-h-screen px-4 py-8 flex flex-col items-center justify-center relative overflow-hidden">
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}
          className="absolute inset-0 -z-10"
          style={{ background: 'radial-gradient(ellipse at center, rgba(200,167,91,0.06) 0%, transparent 70%)' }}
        />
        <div className="w-full max-w-sm">
          <BackButton to="/chamber" label="Kembali" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          className="glass-panel rounded-2xl p-8 max-w-sm w-full text-center mt-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.3 }}
            className="text-3xl mb-4" style={{ color: 'rgba(200,167,91,0.7)' }}
          >
            ✦
          </motion.div>
          <h1 className="font-cinzel text-xl text-cream mb-2">Masuk ke The Hidden Table</h1>
          <p className="font-cormorant text-sm text-muted italic mb-8">
            Sinkronkan jurnal, favorit, dan refleksi Anda di semua perangkat.
          </p>

          <GoogleSignInButton onCredential={handleCredential} disabled={actionPending} />

          {error && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-inter text-xs text-red-400/90 mt-4">
              {error}
            </motion.p>
          )}

          <p className="font-inter text-[10px] text-muted/60 mt-8 leading-relaxed">
            Anda tidak perlu masuk untuk menggunakan The Hidden Table — mode tamu tetap menyimpan data secara lokal di perangkat ini.
          </p>
          <button onClick={() => navigate('/chamber')} className="font-inter text-xs text-gold/70 hover:text-gold transition-colors mt-3 touch-target">
            Lanjutkan sebagai Tamu
          </button>
        </motion.div>
      </div>
    </PageTransition>
  );
}

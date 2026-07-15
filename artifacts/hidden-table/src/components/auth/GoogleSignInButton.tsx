import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Gagal memuat Google Identity Services.')));
      return;
    }
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Gagal memuat Google Identity Services.'));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

interface GoogleSignInButtonProps {
  onCredential: (idToken: string) => void;
  disabled?: boolean;
}

/**
 * Renders Google's own hosted Sign-In button (via Google Identity Services) inside a
 * gold-glow frame matching the app's style. Falls back to a clear, non-crashing
 * "belum dikonfigurasi" state when `VITE_GOOGLE_CLIENT_ID` hasn't been set yet —
 * never throws, so the login page never white-screens on a missing env var.
 */
export function GoogleSignInButton({ onCredential, disabled }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unconfigured' | 'error'>('loading');

  useEffect(() => {
    if (!CLIENT_ID) {
      setStatus('unconfigured');
      return;
    }
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) => onCredential(response.credential),
        });
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: 280,
        });
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (status === 'unconfigured') {
    return (
      <div className="glass-panel rounded-xl p-4 text-center max-w-xs mx-auto">
        <p className="font-inter text-xs text-muted">
          Login Google belum dikonfigurasi. Tambahkan <code className="text-gold/80">VITE_GOOGLE_CLIENT_ID</code> untuk mengaktifkan fitur ini.
        </p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <p className="font-inter text-xs text-red-400/90 text-center max-w-xs mx-auto">
        Gagal memuat layanan Google. Periksa koneksi Anda dan muat ulang halaman.
      </p>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: disabled ? 0.5 : 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex justify-center"
      style={{ pointerEvents: disabled ? 'none' : 'auto' }}
    >
      <div
        ref={containerRef}
        className="rounded-full overflow-hidden"
        style={status === 'ready' ? { boxShadow: '0 0 18px rgba(200,167,91,0.25)' } : undefined}
      />
      {status === 'loading' && <span className="font-inter text-xs text-muted">Memuat tombol Google…</span>}
    </motion.div>
  );
}

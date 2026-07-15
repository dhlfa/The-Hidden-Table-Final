import { motion } from 'framer-motion';
import { useSettings } from '../../hooks/useSettings';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Full-screen loading state shown only while the initial auth/session check is in
 * flight, so the app never shows a bare white screen during that window.
 */
export function MysticLoadingScreen({ label = 'Membuka Ruang Tersembunyi…' }: { label?: string }) {
  const { settings } = useSettings();
  const reducedMotion = useReducedMotion(settings.reduceMotion);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center gap-4"
      style={{ background: 'linear-gradient(135deg, #0E1426 0%, #151C2E 50%, #0E1426 100%)' }}
    >
      <motion.div
        animate={reducedMotion ? { opacity: [0.5, 1, 0.5] } : { rotate: 360 }}
        transition={reducedMotion ? { duration: 2, repeat: Infinity } : { duration: 3, repeat: Infinity, ease: 'linear' }}
        className="text-4xl"
        style={{ color: 'rgba(200,167,91,0.7)' }}
      >
        ✦
      </motion.div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        className="font-cormorant italic text-sm"
        style={{ color: 'rgba(245,240,230,0.6)' }}
      >
        {label}
      </motion.p>
    </div>
  );
}

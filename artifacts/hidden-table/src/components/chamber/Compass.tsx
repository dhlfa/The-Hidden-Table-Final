import { motion } from 'framer-motion';
import { useSettings } from '../../hooks/useSettings';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function AntiqueCompass() {
  const { settings } = useSettings();
  const reducedMotion = useReducedMotion(settings.reduceMotion);

  return (
    <div className="relative" style={{ width: 36, height: 36 }}>
      <svg viewBox="0 0 36 36" className="w-full h-full" fill="none">
        <circle cx="18" cy="18" r="16" stroke="rgba(200, 167, 91, 0.3)" strokeWidth="1" fill="rgba(200, 167, 91, 0.05)" />
        <circle cx="18" cy="18" r="12" stroke="rgba(200, 167, 91, 0.15)" strokeWidth="0.5" fill="none" />
        <motion.g
          style={{ transformOrigin: '18px 18px' }}
          animate={reducedMotion ? {} : { rotate: [0, 12, -8, 5, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path d="M18 6 L20 18 L18 30 L16 18 Z" fill="rgba(200, 167, 91, 0.3)" />
          <path d="M6 18 L18 16 L30 18 L18 20 Z" fill="rgba(200, 167, 91, 0.15)" />
        </motion.g>
        <circle cx="18" cy="18" r="2" fill="rgba(200, 167, 91, 0.5)" />
      </svg>
    </div>
  );
}

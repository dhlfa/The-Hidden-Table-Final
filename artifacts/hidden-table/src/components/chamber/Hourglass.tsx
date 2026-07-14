import { motion } from 'framer-motion';
import { useSettings } from '../../hooks/useSettings';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function HourglassIcon() {
  const { settings } = useSettings();
  const reducedMotion = useReducedMotion(settings.reduceMotion);

  return (
    <motion.div
      className="relative"
      style={{ width: 30, height: 40 }}
      animate={reducedMotion ? {} : { rotate: [0, 0, 180, 180, 360] }}
      transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', times: [0, 0.4, 0.5, 0.9, 1] }}
    >
      <svg viewBox="0 0 30 40" className="w-full h-full" fill="none">
        <path d="M5 2 L25 2 L25 8 L18 20 L25 32 L25 38 L5 38 L5 32 L12 20 L5 8 Z" stroke="rgba(200, 167, 91, 0.4)" strokeWidth="1" fill="rgba(200, 167, 91, 0.05)" />
        <motion.path
          d="M10 6 L20 6 L20 10 L15 18 L10 10 Z"
          fill="rgba(200, 167, 91, 0.2)"
          animate={reducedMotion ? {} : { opacity: [0.6, 0.2, 0.6] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.path
          d="M14 22 L16 22 L15 30 L14 22 Z"
          fill="rgba(200, 167, 91, 0.15)"
          animate={reducedMotion ? {} : { opacity: [0.3, 0.7, 0.3] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    </motion.div>
  );
}

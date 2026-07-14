import { motion } from 'framer-motion';
import { useSettings } from '../../hooks/useSettings';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export function OldBook() {
  const { settings } = useSettings();
  const reducedMotion = useReducedMotion(settings.reduceMotion);

  return (
    <motion.div
      className="relative"
      style={{ width: 40, height: 30 }}
      animate={reducedMotion ? {} : { rotate: [0, -2, 0, 1.5, 0], y: [0, -1.5, 0] }}
      transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
    >
      <div className="absolute inset-0 rounded-sm" style={{ background: 'linear-gradient(135deg, #8B6F3A 0%, #5a4520 100%)', border: '1px solid rgba(200, 167, 91, 0.2)' }} />
      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: 4, width: 2, height: 22, background: 'rgba(200, 167, 91, 0.3)' }} />
      <div className="absolute" style={{ top: 6, left: 8, right: 8, height: 1, background: 'rgba(200, 167, 91, 0.15)' }} />
    </motion.div>
  );
}

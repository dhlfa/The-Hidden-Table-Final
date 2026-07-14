import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useSettings } from '../../hooks/useSettings';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface RoundTableProps { children?: ReactNode; }

export function RoundTable({ children }: RoundTableProps) {
  const { settings } = useSettings();
  const reducedMotion = useReducedMotion(settings.reduceMotion);

  return (
    <motion.div
      className="relative rounded-full"
      style={{ width: 280, height: 280,
        background: 'radial-gradient(ellipse at center, #1a1f2e 0%, #0E1426 60%, #05070D 100%)',
        border: '2px solid rgba(200, 167, 91, 0.15)' }}
      animate={reducedMotion ? { boxShadow: 'inset 0 0 60px rgba(0,0,0,0.6), 0 0 30px rgba(200,167,91,0.08)' } : {
        boxShadow: [
          'inset 0 0 60px rgba(0,0,0,0.6), 0 0 30px rgba(200,167,91,0.08)',
          'inset 0 0 60px rgba(0,0,0,0.6), 0 0 42px rgba(200,167,91,0.16)',
          'inset 0 0 60px rgba(0,0,0,0.6), 0 0 30px rgba(200,167,91,0.08)',
        ],
      }}
      transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
    >
      <motion.div
        className="absolute inset-3 rounded-full"
        style={{ border: '1px solid rgba(200, 167, 91, 0.08)' }}
        animate={reducedMotion ? {} : { rotate: 360 }}
        transition={reducedMotion ? {} : { duration: 90, repeat: Infinity, ease: 'linear' }}
      />
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </motion.div>
  );
}

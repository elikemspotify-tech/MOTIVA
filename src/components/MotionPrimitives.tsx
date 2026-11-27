import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const MOTIVA_EASE = [0.16, 1, 0.3, 1] as const;

export function EditorialReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const shouldReduce = useReducedMotion();
  if (shouldReduce) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.48, delay, ease: MOTIVA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduce = useReducedMotion();
  if (shouldReduce) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: 0.06,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduce = useReducedMotion();
  if (shouldReduce) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.4, ease: MOTIVA_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PageTransition({
  children,
  routeKey,
}: {
  children: React.ReactNode;
  routeKey: string;
}) {
  const shouldReduce = useReducedMotion();
  if (shouldReduce) {
    return <>{children}</>;
  }
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: MOTIVA_EASE }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Afrofuturist kinetic orbital & woven geometric backdrop.
 * Uses pure compositor transforms on desktop; static subtle geometry on reduced motion.
 */
export function KineticGeometry({ className = '' }: { className?: string }) {
  const shouldReduce = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      <motion.svg
        viewBox="0 0 420 420"
        className="w-full h-full opacity-80"
        animate={shouldReduce ? undefined : { rotate: 360 }}
        transition={
          shouldReduce
            ? undefined
            : { duration: 68, repeat: Infinity, ease: 'linear' }
        }
      >
        <circle
          cx="210"
          cy="210"
          r="190"
          fill="none"
          stroke="#C7A56B"
          strokeWidth="1"
          strokeDasharray="6 10"
        />
        <circle
          cx="210"
          cy="210"
          r="145"
          fill="none"
          stroke="#D0FF24"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <polygon
          points="210,36 360,296 60,296"
          fill="none"
          stroke="#6548F5"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
      </motion.svg>
      <motion.svg
        viewBox="0 0 420 420"
        className="w-full h-full absolute inset-0 opacity-70"
        animate={shouldReduce ? undefined : { rotate: -360 }}
        transition={
          shouldReduce
            ? undefined
            : { duration: 92, repeat: Infinity, ease: 'linear' }
        }
      >
        <rect
          x="105"
          y="105"
          width="210"
          height="210"
          fill="none"
          stroke="#F2EBDD"
          strokeOpacity="0.22"
          strokeWidth="1"
          transform="rotate(45 210 210)"
        />
        <circle
          cx="210"
          cy="210"
          r="72"
          fill="none"
          stroke="#FF6848"
          strokeOpacity="0.5"
          strokeWidth="1"
          strokeDasharray="3 6"
        />
      </motion.svg>
    </div>
  );
}

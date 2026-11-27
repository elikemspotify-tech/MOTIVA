import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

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
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.44, delay, ease: MOTIVA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PanelReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const shouldReduce = useReducedMotion();
  if (shouldReduce) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, delay, ease: MOTIVA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ExpandableSection({
  isOpen,
  children,
  className = '',
}: {
  isOpen: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const shouldReduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          initial={shouldReduce ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={shouldReduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
          transition={
            shouldReduce
              ? { duration: 0 }
              : { duration: 0.24, ease: MOTIVA_EASE }
          }
          className={`overflow-hidden ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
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
      viewport={{ once: true, amount: 0.06 }}
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: 0.055,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Mount-triggered stagger grid for dynamically filtered/fetched lists (e.g. DiscoverPage)
 * so results always animate cleanly without getting stuck below viewport fold.
 */
export function MountStaggerGrid({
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
      animate="show"
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: 0.045,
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
        hidden: { opacity: 0, y: 12 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.34, ease: MOTIVA_EASE },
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
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={routeKey}
        initial={{ opacity: 0, y: 10, scale: 0.995 }}
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.22, ease: MOTIVA_EASE },
        }}
        exit={{
          opacity: 0,
          y: -6,
          scale: 0.997,
          transition: { duration: 0.14, ease: MOTIVA_EASE },
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * Afrofuturist kinetic orbital & woven geometric backdrop.
 * Uses pure compositor transforms; static subtle geometry on reduced motion.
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

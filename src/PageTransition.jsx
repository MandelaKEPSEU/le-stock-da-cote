import { motion, useReducedMotion } from 'framer-motion';
import { useLayoutEffect, useRef } from 'react';

const variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

export default function PageTransition({ children, entryKey, restore, positions }) {
  const reduced = useReducedMotion();
  const ref = useRef(null);
  useLayoutEffect(() => {
    const target = restore ? (positions.get(entryKey) ?? 0) : 0;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    let pending = true;
    let observer;
    const stop = () => {
      pending = false;
      observer?.disconnect();
    };
    const apply = () => {
      if (!pending) return;
      window.scrollTo(0, target);
      if (Math.abs(window.scrollY - target) < 2) stop();
    };
    observer = new ResizeObserver(apply);
    observer.observe(ref.current);
    apply();
    const timer = window.setTimeout(stop, 5000);
    const save = () => {
      if (!pending) positions.set(entryKey, window.scrollY);
    };
    window.addEventListener('scroll', save, { passive: true });
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchstart', stop, { passive: true });
    return () => {
      if (!pending) positions.set(entryKey, window.scrollY);
      stop();
      window.clearTimeout(timer);
      window.removeEventListener('scroll', save);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.history.scrollRestoration = previous;
    };
  }, [entryKey, restore, positions]);
  return (
    <motion.div
      ref={ref}
      className="page-transition"
      variants={reduced ? undefined : variants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: reduced ? 0 : 0.22, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

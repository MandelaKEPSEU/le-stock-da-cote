import { motion, useReducedMotion } from 'framer-motion';
import { useLayoutEffect } from 'react';
const variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};
export default function PageTransition({ children }) {
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <motion.div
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

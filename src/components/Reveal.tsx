import React from 'react';
import { motion } from 'framer-motion';

/** Fade and rise the first time the block scrolls into view. */
const Reveal: React.FC<{ children: React.ReactNode; delay?: number }> = ({ children, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay }}
    style={{ height: '100%' }}
  >
    {children}
  </motion.div>
);

export default Reveal;

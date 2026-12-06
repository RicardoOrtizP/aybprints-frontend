import { motion } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Transicion de página: fade + slide suave
 * Con AnimatePresence en App, al cambiar de ruta la página saliente se desvanece
 */
export const PageTransition = ({ children }: { children: ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -16 }}
    transition={{ duration: 0.35, ease: "easeOut" }}
    className="w-full"
  >
    {children}
  </motion.div>
);

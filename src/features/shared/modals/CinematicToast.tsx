import React from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";

interface CinematicToastProps {
  message: string | null;
}

export const CinematicToast: React.FC<CinematicToastProps> = ({ message }) => {
  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[9999] flex items-center justify-center pointer-events-none px-3.5 py-2 border border-white/15 bg-black/70 backdrop-blur-md rounded-lg shadow-[0_8px_24px_rgba(0,0,0,0.35)] w-max max-w-[min(320px,calc(100vw-32px))]"
        >
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] select-none text-white text-center leading-tight">
            {message}
          </span>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

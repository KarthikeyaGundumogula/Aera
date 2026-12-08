import { motion } from "motion/react";
import { Logo } from "./Logo";

interface FHLoaderProps {
  label?: string;
  className?: string;
}

export function FHLoader({ label = "Loading", className = "" }: FHLoaderProps) {
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className="relative flex items-center justify-center w-24 h-24">
        {/* Subtle theatre amber ambient glow */}
        <motion.div
          animate={{ opacity: [0.2, 0.45, 0.2], scale: [0.92, 1.05, 0.92] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-3 rounded-2xl bg-amber-500/15 blur-xl pointer-events-none"
        />

        {/* Breathing 35mm viewfinder corner brackets */}
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.55, 1, 0.55] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-2 pointer-events-none"
        >
          <span className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-amber-500/80 rounded-tl-sm" />
          <span className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-amber-500/80 rounded-tr-sm" />
          <span className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-amber-500/80 rounded-bl-sm" />
          <span className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-amber-500/80 rounded-br-sm" />
        </motion.div>

        {/* Outer dashed aperture tick ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 rounded-full border border-dashed border-white/10 pointer-events-none"
        />

        {/* Centerpiece FH Mark */}
        <div className="relative flex items-center justify-center overflow-hidden rounded-xl">
          <Logo
            showText={false}
            className="!min-w-0 !min-h-0 justify-center scale-[1.25] pointer-events-none"
          />
          {/* Projector light sweep */}
          <motion.div
            animate={{ x: ["-120%", "140%"] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut", repeatDelay: 0.4 }}
            className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-amber-400/20 to-transparent skew-x-[-20deg] pointer-events-none"
          />
        </div>
      </div>

      {label && (
        <p className="mt-4 text-[10px] font-black uppercase tracking-[0.4em] text-white/45 animate-pulse text-center">
          {label}
        </p>
      )}
    </div>
  );
}

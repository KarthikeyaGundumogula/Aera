import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { AppToastDetail } from "@/lib/api";

export function GlobalToast() {
  const [toast, setToast] = useState<AppToastDetail | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleToast = (event: Event) => {
      const customEvent = event as CustomEvent<AppToastDetail>;
      if (!customEvent.detail?.message) return;

      setToast(customEvent.detail);

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, 3200);
    };

    window.addEventListener("aera:toast", handleToast);
    return () => {
      window.removeEventListener("aera:toast", handleToast);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-[9999] flex items-center justify-center gap-2 pointer-events-none px-3.5 py-2 border backdrop-blur-md rounded-lg shadow-[0_8px_24px_rgba(0,0,0,0.45)] w-max max-w-[min(320px,calc(100vw-32px))] ${
            toast.variant === "error"
              ? "border-red-500/35 bg-red-950/80 text-red-100"
              : toast.variant === "success"
                ? "border-emerald-500/30 bg-black/75 text-white"
                : "border-white/15 bg-black/70 text-white"
          }`}
        >
          {toast.variant === "error" && (
            <AlertCircle className="w-3 h-3 text-red-400 shrink-0" />
          )}
          {toast.variant === "success" && (
            <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
          )}
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] select-none text-center leading-tight">
            {toast.message}
          </span>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

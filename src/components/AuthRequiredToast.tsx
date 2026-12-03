import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Lock, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { AuthRequiredDetail } from "@/lib/api";

export function AuthRequiredToast() {
  const navigate = useNavigate();
  const [toast, setToast] = useState<AuthRequiredDetail | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleAuthRequired = (event: Event) => {
      const customEvent = event as CustomEvent<AuthRequiredDetail>;
      if (!customEvent.detail) return;

      setToast(customEvent.detail);

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, 4500);
    };

    window.addEventListener("aera:auth-required", handleAuthRequired);
    return () => {
      window.removeEventListener("aera:auth-required", handleAuthRequired);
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
          key={`${toast.operation}-${toast.path}`}
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          aria-live="polite"
          className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-[9999] w-[calc(100vw-24px)] max-w-md pointer-events-auto"
        >
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-black/90 backdrop-blur-2xl border border-amber-500/35 shadow-[0_16px_48px_rgba(0,0,0,0.8),0_0_24px_rgba(217,119,6,0.16)]">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-amber-400" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold tracking-wide text-white/90 leading-snug">
                You are not logged in to perform{" "}
                <span className="text-amber-400 font-black">
                  "{toast.operation}"
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setToast(null);
                navigate("/profile/login");
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-[9px] font-black uppercase tracking-[0.2em] transition-colors shrink-0 cursor-pointer"
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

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
          className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-[9999] w-max max-w-[calc(100vw-24px)] pointer-events-auto"
        >
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-black/90 backdrop-blur-2xl border border-[#D97706]/35 shadow-[0_12px_36px_rgba(0,0,0,0.75)]">
            <div className="w-6 h-6 rounded-lg bg-[#D97706]/15 border border-[#D97706]/30 flex items-center justify-center shrink-0">
              <Lock className="w-3 h-3 text-[#D97706]" />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-wide text-white/90 leading-snug">
                Sign in to{" "}
                <span className="text-[#D97706] font-bold">
                  {toast.operation}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setToast(null);
                navigate("/profile/login");
              }}
              className="px-2.5 py-1 rounded-lg bg-[#D97706] hover:bg-amber-500 text-black text-[9px] font-black uppercase tracking-[0.15em] transition-colors shrink-0 cursor-pointer"
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded-md text-white/40 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

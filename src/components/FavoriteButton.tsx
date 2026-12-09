import React, { useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Heart } from "lucide-react";

interface FavoriteButtonProps {
  isFavorited: boolean;
  onFavorite?: () => void;
  onLongPress?: () => void;
  /** Primary brand color for the filled state. Defaults to amber-500. */
  activeColor?: string;
  className?: string;
  iconSize?: number;
  hideRipple?: boolean;
  children?: React.ReactNode;
}

const LONG_PRESS_MS = 450;

export const FavoriteButton: React.FC<FavoriteButtonProps> = ({
  isFavorited,
  onFavorite,
  onLongPress,
  activeColor = "#F59E0B",
  className = "p-2",
  iconSize = 32,
  hideRipple = false,
  children,
}) => {
  const timerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!onLongPress) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    clearTimer();
    longPressTriggeredRef.current = false;
    timerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      timerRef.current = null;
      onLongPress();
    }, LONG_PRESS_MS);
  };

  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      onPointerDown={handlePointerDown}
      onPointerUp={clearTimer}
      onPointerLeave={clearTimer}
      onPointerCancel={clearTimer}
      onContextMenu={(e) => {
        if (onLongPress) e.preventDefault();
      }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (longPressTriggeredRef.current) {
          longPressTriggeredRef.current = false;
          return;
        }
        onFavorite?.();
      }}
      className={`relative transition-all duration-300 flex items-center justify-center overflow-visible select-none ${className}`}
    >
      {/* Subtle expansion ripple on favorite */}
      {!hideRipple && (
        <AnimatePresence>
          {isFavorited && (
            <motion.div
              key="favorite-ripple"
              initial={{ scale: 0.5, opacity: 0.8 }}
              animate={{ scale: 3, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="absolute inset-0 rounded-xl pointer-events-none blur-sm"
              style={{ backgroundColor: `${activeColor}66` }}
            />
          )}
        </AnimatePresence>
      )}

      <motion.div
        initial={false}
        animate={{
          scale: isFavorited ? [1, 1.3, 1] : [1, 0.9, 1],
        }}
        transition={{ type: "spring", stiffness: 400, damping: 15 }}
        className="flex items-center gap-1.5"
      >
        <Heart 
          size={iconSize}
          className="relative z-10 transition-colors duration-500 hover:text-white"
          style={
            isFavorited
              ? {
                  color: activeColor,
                  fill: activeColor,
                  filter: `drop-shadow(0 0 12px ${activeColor}99)`,
                }
              : {
                  color: "rgba(255, 255, 255, 0.4)",
                  fill: "transparent",
                }
          }
        />
        {children}
      </motion.div>
    </motion.button>
  );
};

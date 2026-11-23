/**
 * @fileoverview useLongPress — A React hook that detects long-press gestures on
 *              touch devices or mouse events. It provides handler callbacks that
 *      distinguish between a long-press action and a regular click, preventing
 *      unwanted click behavior when the user intentionally holds their finger down.
 *
 * @module hooks/useLongPress
 *
 * @why Centralizes long-press detection logic so it can be reused across buttons,
 *      cards, or any interactive element that needs a different action on hold
 *      vs. tap. Without this hook, each component would need its own timeout and
 *      state management to avoid the "click-after-hold" problem.
 *
 * @how The hook sets a `setTimeout` with a configurable `delay` (default 400ms).
 *      If the user releases before the timeout, `onClick` fires (with a small
 *      tolerance to avoid firing on scroll). If the user holds past the timeout,
 *      `onLongPress` fires. Movement thresholds (`dx < 10`, `dy < 10`) prevent
 *      click from firing during intentional scroll/hold.
 *
 * @connections Used by interactive UI components that need to differentiate
 *      between tap and long-press. The returned `onPointerDown`, `onPointerUp`,
 *      `onPointerLeave`, `onPointerCancel`, and `onContextMenu` handlers should
 *      be spread onto the target element's event listeners.
 */
import { useCallback, useRef } from "react";

interface UseLongPressOptions {
  onLongPress: () => void;
  onClick?: () => void;
  delay?: number;
}

export function useLongPress({ onLongPress, onClick, delay = 400 }: UseLongPressOptions) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPressRef = useRef(false);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);

  const start = useCallback(
    (e: React.PointerEvent) => {
      // Ignore right clicks
      if (e.button !== 0) return;

      isLongPressRef.current = false;
      startPosRef.current = { x: e.clientX, y: e.clientY };

      timeoutRef.current = setTimeout(() => {
        isLongPressRef.current = true;
        onLongPress();
      }, delay);
    },
    [onLongPress, delay]
  );

  const clear = useCallback(
    (e?: React.PointerEvent) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      // If it wasn't a long press and we have an onClick handler, and it wasn't cancelled by movement
      if (e && !isLongPressRef.current && onClick) {
        if (startPosRef.current) {
          const dx = Math.abs(e.clientX - startPosRef.current.x);
          const dy = Math.abs(e.clientY - startPosRef.current.y);
          // Only fire click if they didn't move their finger much (prevent click on scroll)
          if (dx < 10 && dy < 10) {
            onClick();
          }
        } else {
          onClick();
        }
      }
      
      startPosRef.current = null;
    },
    [onClick]
  );

  const cancel = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    startPosRef.current = null;
  }, []);

  return {
    onPointerDown: start,
    onPointerUp: clear,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    // Prevent default context menu on touch devices when long pressing
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };
}

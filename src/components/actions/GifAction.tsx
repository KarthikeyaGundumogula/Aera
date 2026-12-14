import React from "react";
import { Clapperboard } from "lucide-react";
import { getActionClasses, handleActionClick } from "./utils";

interface GifActionProps {
  isActive: boolean;
  onClick: (e?: React.MouseEvent) => void;
  count?: string | number;
  variant?: "viewer" | "feed" | "wall";
  className?: string;
}

export const GifAction: React.FC<GifActionProps> = ({
  isActive,
  onClick,
  count,
  variant = "viewer",
  className = "",
}) => {
  const actionHandler = handleActionClick(onClick);

  if (variant === "wall") {
    return (
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={actionHandler}
        className={`h-11 px-3 rounded-2xl border text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shrink-0 active:scale-95 cursor-pointer ${
          isActive
            ? "bg-amber-500/15 border-amber-500/35 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.18)]"
            : "bg-white/[0.03] border-white/10 text-white/70 hover:text-white hover:bg-white/[0.06]"
        } ${className}`.trim()}
        aria-label="Open GIFs"
        aria-expanded={isActive}
      >
        <Clapperboard className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">GIFs</span>
        {count !== undefined && (
          <span className="text-[10px] font-bold tabular-nums opacity-80">
            {count}
          </span>
        )}
      </button>
    );
  }

  const isFeed = variant === "feed";

  const activeClasses = isFeed
    ? "bg-amber-500/15 text-amber-300 shadow-[0_0_14px_rgba(217,119,6,0.18)]"
    : "border-amber-500/40 bg-amber-500/15 text-amber-300";

  const idleClasses = isFeed
    ? "text-white/35 hover:text-white/90 hover:bg-white/[0.06]"
    : "border-white/8 bg-white/3 text-white/45 hover:text-white/85 hover:bg-white/10";

  const classes = getActionClasses(variant, isActive, activeClasses, idleClasses, className);

  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={actionHandler}
      className={classes}
      aria-label="Open GIFs"
      aria-expanded={isActive}
    >
      <Clapperboard
        className={isFeed ? "w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" : "w-[13px] h-[13px] shrink-0"}
      />
      <span className={isFeed ? "hidden sm:inline" : "text-[11px] font-bold"}>
        GIFs
      </span>
      {count !== undefined && (
        <span className="text-[11px] font-bold tabular-nums opacity-75">
          {count}
        </span>
      )}
    </button>
  );
};

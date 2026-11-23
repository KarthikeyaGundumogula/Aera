import { useLocation, useNavigate } from "react-router-dom";

export function MobileNavBar() {
  const navigate = useNavigate();
  const location = useLocation();

  const getNavItemClassName = (active: boolean) =>
    `flex min-w-0 flex-col items-center justify-center rounded-2xl px-2 py-3 text-[9px] font-bold uppercase tracking-[0.2em] transition-all min-h-[44px] touch-manipulation cursor-pointer ${
      active
        ? "bg-white text-black shadow-[0_10px_30px_rgba(255,255,255,0.08)]"
        : "text-white/45 hover:text-white active:text-white"
    }`;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-surface-deep/90 backdrop-blur-xl px-3 sm:px-4 pt-2.5 pb-[calc(0.6rem+env(safe-area-inset-bottom,0px))] shadow-[0_-8px_30px_rgba(0,0,0,0.5)]">
      <div className="grid grid-cols-5 gap-1">
        <button
          onClick={() => navigate("/center")}
          className={getNavItemClassName(location.pathname === "/center")}
        >
          Center
        </button>
        <button
          onClick={() => navigate("/")}
          className={getNavItemClassName(location.pathname === "/")}
        >
          Hall
        </button>
        <button
          onClick={() => navigate("/theatre")}
          className={getNavItemClassName(location.pathname === "/theatre")}
        >
          Theatre
        </button>
        <button
          onClick={() => navigate("/originals")}
          className={getNavItemClassName(
            location.pathname.startsWith("/originals"),
          )}
        >
          Originals
        </button>
        <button
          onClick={() => navigate("/sets")}
          className={getNavItemClassName(location.pathname === "/sets")}
        >
          Sets
        </button>
      </div>
    </nav>
  );
}

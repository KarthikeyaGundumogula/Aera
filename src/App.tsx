/**
 * App.tsx
 *
 * Entry point: global providers + router shell.
 * All page components are imported via src/router/lazyRoutes.ts.
 */
import { Suspense } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useParams,
} from "react-router-dom";
import { ScrollToTop } from "@/components/utils/ScrollToTop";
import { MobileNavBar } from "@/features/navigation/MobileNavBar";
import { AuthProvider } from "@/context/AuthContext";
import { RecommendationProvider } from "@/context/RecommendationContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { GlobalActionFAB } from "@/components/GlobalActionFAB";
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt";
import { SEOHead } from "@/components/SEOHead";
import { AuthRequiredToast } from "@/components/AuthRequiredToast";
import { GlobalToast } from "@/components/GlobalToast";

import {
  // Hall
  HallPage,
  // Theatre
  TheatrePage,
  ContextualTheatrePage,
  // Originals
  OriginalPage,
  OriginalCreatePage,
  OriginalsListPage,
  // Profile
  ArtistSetupPage,
  LoginPage,
  StudioPage,
  ProfileEditPage,
  ProfilePage,
  OriginalRecommendationsPage,
  RecommendationsPage,
  WallPostPage,
  SavedPage,
  // Works
  WorkPage,
  WorkLobbyPage,
  TaggedWorksPage,
  SavedWorksPage,
  UploadPage,
  OriginalReleaseUploadPage,
  LedgerPage,
  LedgerViewer,
  // Sets & Festivals
  SetsPage,
  SetDetailPage,
  DiscussionPage,
  FestivalDetailPage,
  // Center
  CenterPage,
  // Misc
  ContactPage,
  AdminPage,
} from "@/router/lazyRoutes";

// ─── Loading fallback ─────────────────────────────────────────────────────────

function RouteFallback() {
  return (
    <div className="min-h-screen bg-surface-deep text-white flex items-center justify-center">
      <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/35">
        Loading Scene
      </p>
    </div>
  );
}

import { NotFoundOverlay } from "@/components/NotFoundOverlay";

function NotFoundPage() {
  return <NotFoundOverlay mode="page" />;
}

function RedirectParam({
  param,
  to,
}: {
  param: string;
  to: (value: string) => string;
}) {
  const params = useParams();
  const value = params[param];
  if (!value) return <Navigate to="/" replace />;
  return <Navigate to={to(value)} replace />;
}

/**
 * AppRoutes — separated so it can use useLocation inside BrowserRouter.
 *
 * Works (/works/:id) are full-page Viewer Screens, not overlays.
 */
function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <MobileNavBar />

      <Suspense fallback={<RouteFallback />}>
        <ErrorBoundary>
          <Routes>
            {/* ── Hall (Home) ─────────────────────────────── */}
            <Route path="/" element={<HallPage />} />

            {/* ── Discovery ───────────────────────────────── */}
            <Route path="/center" element={<CenterPage />} />
            <Route path="/theatre" element={<TheatrePage />} />

            {/* ── Originals ───────────────────────────────── */}
            <Route path="/originals" element={<OriginalsListPage />} />
            <Route path="/originals/:id" element={<OriginalPage />} />
            <Route
              path="/originals/:id/theatre"
              element={<ContextualTheatrePage type="original" />}
            />
            <Route
              path="/originals/:id/releases"
              element={
                <RedirectParam
                  param="id"
                  to={(id) => `/originals/${id}#releases`}
                />
              }
            />
            <Route
              path="/originals/:id/releases/new"
              element={<OriginalReleaseUploadPage />}
            />

            {/* ── Sets & Festivals ────────────────────────── */}
            <Route path="/sets" element={<SetsPage />} />
            <Route path="/sets/:id" element={<SetDetailPage />} />
            <Route
              path="/sets/:id/theatre"
              element={<ContextualTheatrePage type="set" />}
            />
            <Route
              path="/sets/:setId/discussions/:discussionId"
              element={<DiscussionPage />}
            />
            <Route
              path="/discussions/:discussionId"
              element={<DiscussionPage />}
            />
            <Route path="/festivals/:id" element={<FestivalDetailPage />} />
            <Route
              path="/festivals/:id/theatre"
              element={<ContextualTheatrePage type="festival" />}
            />

            {/* ── Profile ─────────────────────────────────── */}
            <Route path="/profile/new" element={<ArtistSetupPage />} />
            <Route path="/profile/login" element={<LoginPage />} />
            <Route path="/profile/edit" element={<ProfileEditPage />} />
            <Route path="/profile/:profileId" element={<ProfilePage />} />
            <Route path="/profile/:profileId/recommendations/:originalId" element={<OriginalRecommendationsPage />} />
            <Route path="/recommendations" element={<RecommendationsPage />} />
            {/* Wall post deep-link — standalone single post viewer */}
            <Route path="/wall/:artistId/:postId" element={<WallPostPage />} />
            <Route path="/wall/:postId" element={<WallPostPage />} />
            <Route path="/post/:postId" element={<WallPostPage />} />
            <Route path="/saved" element={<SavedPage />} />

            {/* ── Studio & Works ──────────────────────────── */}
            <Route path="/studio" element={<StudioPage />} />
            <Route path="/works/new" element={<UploadPage />} />
            <Route path="/works/:id/lobby" element={<WorkLobbyPage />} />
            <Route path="/works/:id" element={<WorkPage />} />
            <Route path="/saved-works/:originalId" element={<SavedWorksPage />} />
            <Route path="/tagged-works/:originalId" element={<TaggedWorksPage />} />
            <Route path="/ledger" element={<LedgerPage />} />
            <Route path="/ledger/:id" element={<LedgerViewer />} />

            {/* ── Artists (alias of profile) ─────────────────── */}
            <Route
              path="/artists/:id"
              element={
                <RedirectParam
                  param="id"
                  to={(id) => `/profile/${id}`}
                />
              }
            />

            {/* ── Admin ───────────────────────────────────── */}
            <Route path="/admin" element={<AdminPage />} />
            <Route
              path="/admin/originals/new"
              element={<OriginalCreatePage />}
            />
            <Route path="/admin/profile/new" element={<ArtistSetupPage />} />

            {/* ── Misc ────────────────────────────────────── */}
            <Route path="/contact" element={<ContactPage />} />

            {/* ── 404 Fallback ─────────────────────────────── */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ErrorBoundary>
      </Suspense>
    </>
  );
}

// ─── App root ─────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <AuthProvider>
      <RecommendationProvider>
        <BrowserRouter>
          <SEOHead />
          <AppRoutes />
          <GlobalActionFAB />
          <AuthRequiredToast />
          <GlobalToast />
          <PWAInstallPrompt />
        </BrowserRouter>
      </RecommendationProvider>
    </AuthProvider>
  );
}

# FrameHouse / Aera — Architecture Codemap

**Last Updated:** November 2026  
**Stack:** React 19, Vite, TypeScript, Tailwind CSS v4, Motion, React Router v7

---

## 1. System Overview

FrameHouse (Aera) is an immersive cinematic platform designed for filmmakers, digital artists, and cinephiles. It unifies original cinematic productions, video edits, graphic posters, and screenplays into a cohesive visual ecosystem.

```mermaid
flowchart TD
    App["App.tsx (Global Providers & Shell)"] --> Router["AppRoutes (React Router v7)"]
    Router --> Hall["The Hall (/)"]
    Router --> Theatre["The Theatre (/theatre)"]
    Router --> Originals["Originals (/originals/:id)"]
    Router --> Profile["Artist Stage & Studio (/profile/:id, /studio)"]
    Router --> Sets["Sets & Festivals (/sets/:id, /festivals/:id)"]
    Router --> Ledger["Ledger & Breakdowns (/ledger/:id)"]
    Router --> Works["Works Fullscreen Viewer (/works/:id)"]

    App --> AuthCtx["AuthContext (Session & Color Themes)"]
    App --> RecCtx["RecommendationContext"]
    App --> FAB["GlobalActionFAB (Directional Autohide)"]

    Hall & Theatre & Originals & Profile & Sets & Ledger & Works --> API["apiFetch / apiUrl (src/lib/api.ts)"]
    API --> Backend["TARS Backend (Rust/Axum) or LAN Dev Proxy"]
```

---

## 2. Directory Structure

```text
src/
├── App.tsx                     # Top-level shell with providers, FAB, and route tree
├── main.tsx                    # React 19 DOM bootstrap
├── vite-env.d.ts               # Global Vite & environment typings
├── components/                 # Global UI primitives & shared shell elements
│   ├── icons/AppIcons.tsx      # Canonical icon definitions
│   ├── fab/                    # Directional floating action bar & triggers
│   ├── actions/, effects/      # Shared action buttons & visual overlays
│   ├── recommendation/, search/, surge/, utils/
│   ├── CinematicColorPicker.tsx# HSL/Hex palette picker for stages
│   ├── ErrorBoundary.tsx       # Crash boundary with recovery screen
│   ├── GlobalActionFAB.tsx     # Global action bar trigger
│   ├── NotFoundOverlay.tsx     # 404 cinematic missing-reel view
│   ├── PostCard.tsx, QuoteModal.tsx, RecommendationCard.tsx
│   ├── PWAInstallPrompt.tsx    # Mobile PWA installation prompt
│   ├── SectionHeader.tsx       # Reusable cinematic section header
│   └── SEOHead.tsx             # Dynamic metadata, OG tags, and page titles
├── constants/                  # Formats, original defaults, placeholder cards, quotes
├── context/
│   ├── AuthContext.tsx         # User identity, artist role, and active color theme
│   ├── FeedContext.tsx         # Theatre feed sync
│   └── RecommendationContext.tsx# Recommendation state and dispatch
├── features/                   # Domain-driven feature modules
│   ├── admin/                  # Administrative tools & original creation
│   ├── center/                 # Discovery center & search hub
│   ├── contact/                # Contact & inquiry form
│   ├── festivals/              # Festival stages, rules, and entry reels
│   ├── hall/                   # The Hall (home landing feed with modular sections)
│   ├── ledger/                 # Watchlists, film breakdowns, maker/star details
│   ├── navigation/             # MobileNavBar, DesktopHeader, MobileTopHeader
│   ├── originals/              # Original film pages, stars/makers, releases
│   ├── profile/                # Artist profile, Studio editor, live preview, wall
│   ├── recommendations/        # Film and work recommendations
│   ├── saved/                  # Bookmarked works and collections
│   ├── sets/                   # Cinematic sets, community hubs, discussions
│   ├── shared/                 # Cross-feature modals, cards, badges
│   ├── theatre/                # Deterministic cluster engine, 2D canvas, flow grids
│   ├── upload/                 # Multi-step upload wizard for works & releases
│   └── works/                  # Fullscreen work viewers (edits, posters, scripts)
├── hooks/                      # Custom React hooks (debounce, scroll direction, etc.)
├── lib/
│   ├── api.ts                  # Central API client, LAN auto-proxying, error events
│   └── search.ts               # Client and remote search utilities
├── router/
│   └── lazyRoutes.ts           # Route-level code-splitting with React.lazy
├── styles/
│   └── index.css               # Tailwind CSS v4 directives, custom scrollbars, noise
├── types/                      # TypeScript domain interfaces
│   ├── index.ts                # Barrel exports
│   ├── artists.ts              # Artist profile & social schemas
│   ├── discussions.ts          # Thought threads and comment trees
│   ├── foyer.ts                # Foyer artists & spotlight contracts
│   ├── ledger.ts               # Ledger items, breakdowns, and maker attributions
│   ├── originals.ts            # Original productions, roles, and stats
│   ├── reactions.ts            # Reaction types & payloads
│   ├── recommendations.ts      # Recommendation card & viewer DTOs
│   ├── sets.ts                 # Sets & community hub DTOs
│   ├── theatre.ts              # Theatre items, cluster definitions, slot geometries
│   └── wall.ts                 # Artist wall posts, media attachments, reactions
└── utils/                      # Color parsing, formatting, clipboard helpers
```

---

## 3. Core Domains

### A. The Hall (`src/features/hall/`)
The primary foyer and landing experience. Composed of high-impact modular sections:
- **Hero Wall:** Dynamic artist dispatches and creative status.
- **Top Originals:** Showcase carousel of premier releases.
- **Spotlight & YouTube Releases:** Featured video premieres.
- **Discussions & Thoughts:** Active community threads and debate prompts.
- **Festivals Showcase:** Running challenges and festival submission deadlines.

### B. The Theatre (`src/features/theatre/`)
The media engine of FrameHouse.
- **Desktop 2D Canvas (`DesktopCanvas.tsx`):** Infinite spatial panning and zooming across cluster templates (A–D).
- **Desktop Flow Grid (`StaticDesktopCluster.tsx`):** High-density vertical scrolling with 16×8 cluster templates (F–J).
- **Mobile Cluster Grid (`MobileClusterView.tsx`):** Two-column `grid-cols-2 grid-rows-6` cluster templates (A–E, with a single `16/9` tile fallback for 1-item clusters) to protect mobile GPU performance without horizontal canvas drag.
- **Engines (`clusterBuilder.ts` & `mobileClusterBuilder.ts`):** Deterministic bucketing by work type (`edits`, `poster`, `storyboard`, `recommendation`).

### C. Artist Stage & Studio (`src/features/profile/`)
- **Stage Display (`ProfilePage.tsx`):** Atmospheric banner, presence score, social linkages, wall posts, and portfolio tabs.
- **Color Themes:** Dual-hex color system (`#HEX_TEXT,#HEX_BG`) providing custom atmospheric aura gradients for each artist.
- **Studio Editor (`StudioPage.tsx`):** Live Stage preview with Pan X/Y controls, avatar uploading, bio, socials, and color pickers.
- **Wall (`WallPostPage.tsx`):** Micro-blogging dispatch stream with rich media attachments, quotes, and delete secondary confirmations.

### D. Originals (`src/features/originals/`)
- Full production dossiers: Loglines, synopsis, release schedule, cast (Stars) and crew (Makers).
- Contextual theatre: Deep-links into filtered theatre canvases containing only works affiliated with that original (`/originals/:id/theatre`).

### E. Sets & Discussions (`src/features/sets/`)
- Community spaces centered around genres, aesthetic movements, or festivals.
- Discussion boards (`DiscussionPage.tsx`) supporting nested comments, reaction counters, and delete confirmation flows.

### F. Ledger (`src/features/ledger/`)
- Detailed breakdown dossiers for cinema works.
- Explicit visual distinction between makers (directors, cinematographers) and stars (actors).
- Direct delete controls for authenticated entry authors.

---

## 4. Networking & API Client (`src/lib/api.ts`)

- **Base URL Resolution:** Reads `VITE_API_URL` (or falls back to current origin).
- **Automatic LAN Device Proxying:** When developing on mobile devices over local WiFi (e.g., `http://192.168.x.x:3000`), requests targeting `localhost:8000` are automatically rerouted through the Vite dev server proxy to avoid loopback resolution errors on mobile handsets.
- **Global Error Interception:** `onApiError` event emitter captures HTTP 4xx/5xx responses for unified UI toasts.

---

## 5. Architectural Invariants

1. **Dark-Luxury Semantic Tokens:** Never hardcode raw hex values like `#050505` for main page backgrounds; always use `bg-surface-deep` and Tailwind CSS tokens defined in [`DESIGN.md`](../../DESIGN.md).
2. **Cinematic Image Cropping:** All media thumbnails and portrait images must use `object-cover object-top` to preserve face framing and cinematic horizons.
3. **Database & Git Safeguards:** No automatic git commits or unapproved database migrations. All local edits are kept clean for user review.
4. **Mobile Performance Guardrails:** Limit heavy CSS blurs and avoid multi-column horizontal canvas drag on mobile devices. Use CSS transforms and single-column streams.

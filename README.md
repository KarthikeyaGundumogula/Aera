# FrameHouse (Aera)

> An immersive, dark-luxury cinematic platform for originals, edits, posters, and screenplays.

---

## 🎬 What is FrameHouse?

**FrameHouse** (also known as **Aera**) is a bespoke web platform designed for filmmakers, digital artists, editors, and cinephiles. It treats cinema and video edits not as plain video feeds, but as curated gallery exhibitions.

Whether a creator is publishing a full-scale **Original production**, a synchronized **Video Edit**, an architectural **Graphic Poster**, or a formatted **Screenplay**, FrameHouse provides a tactile, atmospheric stage with custom visual grading, community discourse, and film breakdowns.

---

## 🏛️ Core Spaces & Platform Features

| Space | Route | Purpose & Experience |
| :--- | :--- | :--- |
| **The Hall** | [`/`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/hall/HallPage.tsx) | The grand entrance. Features live artist dispatch walls, top original premieres, festival spotlights, YouTube showcases, community thoughts, and curator recommendations. |
| **The Theatre** | [`/theatre`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/theatre/TheatrePage.tsx) | The visual heart of the app. A spatial 2D infinite canvas (desktop) and focused single-column stream (mobile) powered by the **Deterministic Cluster Engine**. Supports contextual filtering via `/originals/:id/theatre`, `/sets/:id/theatre`, and `/festivals/:id/theatre`. |
| **Originals** | [`/originals`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/originals/OriginalsListPage.tsx) | Comprehensive production dossiers featuring full release schedules, trailers, loglines, star/maker attachments, and affiliated contextual feeds. |
| **Artist Stage & Studio** | [`/profile/:id`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/profile/ProfilePage.tsx) & [`/studio`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/profile/StudioPage.tsx) | Creator headquarters. Includes interactive Pan X/Y portrait positioning, customizable dual-hex atmospheric aura grading (`color_theme`), wall posts, and creative asset management. |
| **Sets & Festivals** | [`/sets`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/sets/SetsPage.tsx) & [`/festivals/:id`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/festivals/FestivalDetailPage.tsx) | Curated community collectives, film festivals, competitions, and threaded discussion arenas (`/discussions/:id`). |
| **The Ledger** | [`/ledger`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/ledger/LedgerPage.tsx) & [`/ledger/:id`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/ledger/LedgerViewer.tsx) | Editorial film breakdown dossiers separating directorial makers from on-screen stars, with watchlist curation and author management. |
| **Works Viewer** | [`/works/:id`](file:///Users/karthikeya/Documents/Framehouse/Aera/src/features/works/WorkPage.tsx) | Dedicated full-viewport cinematic player for Edits (video), Posters (graphic), and Scripts (screenplay readers) with reactions and tags. |

---

## 🛠️ Tech Stack

- **Framework**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Bundler & Tooling**: [Vite 8](https://vitejs.dev/) with `@vitejs/plugin-react`
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) with native CSS variables and modern layout primitives
- **Motion & Gestures**: [Motion](https://motion.dev/) (formerly Framer Motion)
- **Routing**: [React Router v7](https://reactrouter.com/) (declarative, code-split with `React.lazy`)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Testing**: [Playwright](https://playwright.dev/) for End-to-End browser verification

---

## 📁 Repository Structure

```text
src/
├── App.tsx                     # Global providers (Auth, Recs), FAB, and route declarations
├── main.tsx                    # React 19 bootstrap
├── components/                 # Shared UI primitives (FAB, ErrorBoundary, SEOHead, Pickers)
├── constants/                  # Formats, original defaults, placeholder cards, quotes
├── context/
│   ├── AuthContext.tsx         # User identity, artist role, active color themes, session
│   └── RecommendationContext.tsx# Dynamic recommendation state
├── features/                   # Domain-driven feature architecture
│   ├── admin/                  # Administrative management & creation tools
│   ├── center/                 # Discovery & search center
│   ├── contact/                # Contact and inquiries
│   ├── festivals/              # Festival stages, guidelines, countdowns
│   ├── hall/                   # The Hall (home landing feed)
│   ├── ledger/                 # Watchlists & editorial film breakdown views
│   ├── navigation/             # MobileNavBar, DesktopHeader, MobileTopHeader
│   ├── originals/              # Original film pages, stars/makers, releases
│   ├── profile/                # Artist profile, Studio editor, live stage preview, wall
│   ├── recommendations/        # Recommendation carousels & detail modals
│   ├── saved/                  # Bookmarked media collections
│   ├── sets/                   # Cinematic sets, community hubs, discussions
│   ├── shared/                 # Reusable cross-feature modals, cards, badges
│   ├── theatre/                # Deterministic cluster engine, 2D canvas, flow grids
│   ├── upload/                 # Multi-step creation wizard for works & releases
│   └── works/                  # Fullscreen work viewers (edits, posters, scripts)
├── hooks/                      # Custom React hooks (debounce, scroll direction, header auto-hide)
├── lib/
│   ├── api.ts                  # Central API client, LAN auto-proxying, error interception
│   └── search.ts               # Local and remote search utilities
├── router/
│   └── lazyRoutes.ts           # Route-level code splitting
├── styles/
│   └── index.css               # Tailwind CSS v4 directives, custom scrollbars, grain noise
├── types/                      # Domain TypeScript interfaces (artists, theatre, ledger, wall)
└── utils/                      # Color parsing, formatting, clipboard helpers
```

---

## 🧠 Key Architecture Concepts

### 1. Deterministic Cluster Engine
Rather than presenting a predictable, uniform grid, FrameHouse categorizes incoming media based on its category and native aspect ratio (`imax`, `wide`, `vertical`, `square`, `poster`, `script`). It then deterministically packs these into asymmetrical cinematic cluster templates (Templates A–J).
- **Desktop**: Renders an infinite 2D canvas or structured flow mode.
- **Mobile**: Transforms cleanly into a strict single-column stream to preserve image aspect ratios and conserve GPU fill rate.
- *Detailed specification:* [`docs/theatre-layout-engine.md`](file:///Users/karthikeya/Documents/Framehouse/Aera/docs/theatre-layout-engine.md) & [`docs/CODEMAPS/layouts.md`](file:///Users/karthikeya/Documents/Framehouse/Aera/docs/CODEMAPS/layouts.md).

### 2. Atmospheric Stage Color Themes (`color_theme`)
Every artist profile has a dual-hex color signature: `#HEX_TEXT,#HEX_BG` (e.g. `#FAC107,#0F1A42`).
- `themeTextColor`: Accents stage names, borders, and active highlights.
- `themeBgColor`: Drives atmospheric radial background auras across the artist's page and affiliated works, eliminating the need for expensive multi-layer CSS blurs.

### 3. Transparent Network & Mobile LAN Proxying (`src/lib/api.ts`)
The API layer automatically adapts between environments:
- Local development (`http://localhost:8000`)
- Remote production (`https://api.framehouse.in`)
- **Mobile LAN auto-routing**: When testing on physical smartphones over local Wi-Fi (e.g. `192.168.x.x:3000`), the client transparently routes backend requests through the Vite dev proxy instead of failing against the phone's loopback interface.

---

## 🎨 Design Philosophy & Tokens

FrameHouse follows a **Cinematic Dark-Luxury** aesthetic (see [`DESIGN.md`](file:///Users/karthikeya/Documents/Framehouse/Aera/DESIGN.md)):
- **Deep Black Backgrounds**: Always use the semantic token `bg-surface-deep` (`#050505`) rather than arbitrary hex values.
- **Image Cropping Invariant**: All film stills, posters, and avatars MUST use `object-cover object-top` to preserve face framing and cinematic horizons.
- **Micro-Interactions**: Smooth 400ms cubic-bezier transitions, subtle film-grain overlays, and glowing interactive hover states.

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- `npm`

### Installation & Local Run
```bash
# 1. Install dependencies
npm install

# 2. Start the local Vite development server
npm run dev

# 3. Type-check the codebase
npm run lint

# 4. Run Playwright End-to-End tests
npm run test:e2e
```

The application will be live at `http://localhost:3000` (and bound to `0.0.0.0` for local network access).

---

## 🔒 Development Rules & Safe Practices

1. **Git Operations**: Never run `git add`, `git commit`, or `git push` without direct, explicit instructions from the user. Local changes remain unstaged in the working tree for review.
2. **Database Migrations**: Database schemas and migrations (`tars/migrations/*`) are managed strictly by the user. Do not create or edit migration files.
3. **Destructive Actions**: All user delete actions (wall posts, ledger entries, discussions, comments) must require secondary confirmation from the user before executing the API call.

---

## 📚 Further Reading

- [Design System & Palette Tokens](file:///Users/karthikeya/Documents/Framehouse/Aera/DESIGN.md)
- [Engineering Rules & Invariants](file:///Users/karthikeya/Documents/Framehouse/Aera/RULES.md)
- [Architecture Codemap](file:///Users/karthikeya/Documents/Framehouse/Aera/docs/CODEMAPS/architecture.md)
- [Theatre Layouts Codemap](file:///Users/karthikeya/Documents/Framehouse/Aera/docs/CODEMAPS/layouts.md)
- [Theatre Layout Engine Specification](file:///Users/karthikeya/Documents/Framehouse/Aera/docs/theatre-layout-engine.md)

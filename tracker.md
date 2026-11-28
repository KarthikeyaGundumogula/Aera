# FrameHouse Backend & Frontend Integration Tracker

This document tracks the implementation status of the **TARS** (Rust/Axum) backend and its live integration with the **Aera** (React/Vite) frontend.

---

## 🏗️ 1. Core Infrastructure
| Feature | Status | TARS (Rust) | Frontend (Aera) | Notes |
| :--- | :---: | :--- | :--- | :--- |
| **Database Schema** | 🟢 | Migrations 1–19 applied | N/A | PostgreSQL / ParadeDB + SQLx |
| **Auth System** | 🟢 | Argon2id + JWT (`auth_token`) + rotating `refresh_token` | `AuthContext.tsx` + `api.ts` 401 refresh | HttpOnly cookies (`credentials: 'include'`) |
| **Rate Limiting & CORS** | 🟢 | `tower_governor` on `/auth/*` & `/search/*` | `src/lib/api.ts` + Vite proxy | Automatic LAN proxying supported |
| **Deterministic Layout** | 🟢 | Serves `/theatre` & contextual feeds | `clusterBuilder.ts` & `mobileClusterBuilder.ts` | Client-side deterministic cluster packing |

---

## 🎬 2. Originals Engine
| Feature | Status | TARS (Rust) | Frontend (Aera) | Notes |
| :--- | :---: | :--- | :--- | :--- |
| **Original Creation & Update** | 🟢 | `POST /originals/new`, `POST /originals/{id}/update` | `OriginalCreatePage.tsx`, `AdminOriginalModal.tsx` | Stars/Makers role management active |
| **Fetch Originals & Detail** | 🟢 | `GET /originals`, `GET /originals/{id}`, `GET /originals/{id}/releases` | `OriginalsListPage.tsx`, `OriginalPage.tsx` | Live API (mock data removed) |
| **Contextual Theatre** | 🟢 | `GET /originals/{id}/theatre` | `ContextualTheatrePage.tsx` | Filtered theatre view per original |

---

## 🖼️ 3. Works Engine (Artifacts)
| Feature | Status | TARS (Rust) | Frontend (Aera) | Notes |
| :--- | :---: | :--- | :--- | :--- |
| **Create / Update / Delete Work** | 🟢 | `POST /works/new/{work_type}`, `POST /works/{id}/update`, `DELETE /works/{id}/delete` | `UploadStudioFlow.tsx`, `AuthContext.tsx`, `StudioWorkCard.tsx` | Supports `EDIT`, `POSTER`, `SCRIPT` |
| **Get Work & Originals** | 🟢 | `GET /works/{id}`, `GET /works/{id}/originals` | `WorkPage.tsx`, `EditViewer`, `PosterViewer`, `StoryboardViewer` | Live API |
| **Theatre Feed** | 🟢 | `GET /theatre`, `GET /works` | `DesktopCanvas.tsx`, `MobileCanvas.tsx`, `YoutubeReleasesSection.tsx` | Cursor-paginated feed |

---

## 👤 4. Artist Vault & Wall
| Feature | Status | TARS (Rust) | Frontend (Aera) | Notes |
| :--- | :---: | :--- | :--- | :--- |
| **Artist Profiles & Stage** | 🟢 | `GET /profiles/me`, `/profiles/get_profile_details/{user_name}`, `POST /artists/update_stage` | `ProfilePage.tsx`, `StudioPage.tsx` | Dual-hex `color_theme` + pan controls |
| **Wall Posts & Reactions** | 🟢 | `GET /wall/foyer`, `POST /artists/new/wall_post`, `POST /artists/add_reaction` | `FoyerSwiper.tsx`, `PostCard.tsx`, `WallPostPage.tsx` | Delete confirmations active |
| **Bookmarks & Stars** | 🟢 | `star_work`, `save_work`, `unsave_*`, `saved_works` | `ViewerFrame.tsx`, `SavedPage.tsx` | Live API |

---

## 📒 5. Watchlist / Ledger & Recommendations
| Feature | Status | TARS (Rust) | Frontend (Aera) | Notes |
| :--- | :---: | :--- | :--- | :--- |
| **Library Entries & Sheets** | 🟢 | `GET /library`, `POST /library/new`, `POST /library/{id}/update`, `DELETE /library/{id}/delete` | `LedgerPage.tsx`, `LedgerViewer.tsx`, `LedgerEntryModal.tsx` | Surge scores & Maker/Star breakdown |
| **Recommendations** | 🟢 | `GET /library/recommendations`, `GET /library/recommendations/{id}`, `POST /library/recommendations/new` | `RecommendationsPage.tsx`, `RecommendationViewer.tsx`, `CreateRecommendationModal.tsx` | Live API |

---

## 💬 6. Sets, Discussions & Festivals
| Feature | Status | TARS (Rust) | Frontend (Aera) | Notes |
| :--- | :---: | :--- | :--- | :--- |
| **Sets & Membership** | 🟢 | `GET /sets`, `POST /sets/new`, `POST /sets/join`, `DELETE /sets/{id}/leave` | `SetsPage.tsx`, `SetDetailPage.tsx` | Organizer/Admin creation |
| **Discussions & Comments** | 🟢 | `POST /sets/{id}/new/discussion`, `POST /sets/{id}/new/comment`, delete endpoints | `CreateDiscussionWidget.tsx`, `DiscussionPage.tsx` | E2E covered in `sets_discussions.spec.ts` |
| **Festivals** | 🟢 | `GET /festivals`, `GET /festivals/{id}`, `POST /sets/{id}/new_festival` | `FestivalStage.tsx`, `FestivalDetailPage.tsx` | Spotlight & theatre feeds |

---

## 🛠️ Stack Summary
- **Backend (`tars`)**: Rust 2024, Axum 0.8, PostgreSQL / ParadeDB + `sqlx`, Argon2id + JWT/refresh cookies
- **Frontend (`Aera`)**: React 19, Vite 8, TypeScript, Tailwind CSS v4, Playwright E2E (`e2e/*.spec.ts`)

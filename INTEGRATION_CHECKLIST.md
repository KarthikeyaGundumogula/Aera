# 📋 TARS API Integration & Progress Checklist

> **Workspace**: `Aera` (Frontend) & `tars` (Rust Backend)  
> **Last Updated**: November 28, 2026  
> **Status Overview**: Core `GET` & Mutation Flows Integrated Across All Major Domains (Mock Data Removed; 6 Playwright E2E Spec Files / 21 Tests)

---

## 🔍 1. Required Read / Getter Endpoints (`GET`)

### A. System & Health
- [x] `GET /health_check` — Backend Health Check  
  - **Status**: ✅ Implemented in `tars` & Verified via E2E (`e2e/health.spec.ts`)

### B. Profiles & Artist Stages (`/profiles`)
- [x] `GET /profiles/get_profile_details/{user_name}` — Fetch Artist Stage Details, Branding & Top Works  
  - **Status**: ✅ Implemented in `tars` (`src/routes/profiles.rs`) & Integrated in `Aera` (`src/features/profile/StudioPage.tsx`)
- [x] `GET /profiles/me` — Fetch Active Authenticated Profile Details & Assigned Role  
  - **Status**: ✅ Integrated in `AuthContext.tsx` — called on mount, after login, and after stage updates
- [ ] `GET /profiles/all` — Fetch Artist Profiles Directory (Foyer / Profiles Directory)  
  - **Status**: ⏳ Needed for Directory Grid


### C. Originals Registry (`/originals`)
- [x] `GET /originals` — List All Originals Titles (Theatre & Hall feed)  
  - **Status**: ✅ Wired (`usePaginatedOriginals.ts`, `OriginalsSearch.tsx`, `UploadPage.tsx`, `CenterFeedLayout.tsx`)
- [x] `GET /originals/{original_id}` — Fetch Single Original Details, Stars, Makers & Stats  
  - **Status**: ✅ Wired (`OriginalPage.tsx`, `ContextualTheatrePage.tsx`, `OriginalWorksPage.tsx`, `UploadStudioFlow.tsx`)
- [x] `GET /originals/{original_id}/releases` — Fetch Original Release History & Asset Binaries  
  - **Status**: ✅ Wired (`OriginalPage.tsx`)

### D. Sets & Community Hubs (`/sets`)
- [x] `GET /sets` — List All Set Communities (Set Registry `/sets`)  
  - **Status**: ✅ Wired (`usePaginatedSets.ts`, verified in `e2e/sets_discussions.spec.ts`)
- [x] `GET /sets/{set_id}` — Fetch Single Set Details, Curator, Active Festival & Members  
  - **Status**: ✅ Wired (`SetDetailPage.tsx`, `ContextualTheatrePage.tsx`, verified in `e2e/sets_discussions.spec.ts`)
- [x] `GET /sets/{set_id}/discussions` — Fetch Discussion Posts & Comments for a Set  
  - **Status**: ✅ Wired (`SetDetailPage.tsx`, `DiscussionPage.tsx`, verified in `e2e/sets_discussions.spec.ts`)

### E. Festivals & Challenges (`/festivals`)
- [x] `GET /festivals` — List Active & Upcoming Festivals (Festival Stage Snap Scroller)  
  - **Status**: ✅ Wired (`HallPage.tsx`, `FestivalStage.tsx`, `CenterFeedLayout.tsx`)
- [x] `GET /festivals/{festival_id}` — Fetch Single Festival Details, Rules, Prizes & Submissions  
  - **Status**: ✅ Wired (`FestivalDetailPage.tsx`, `ContextualTheatrePage.tsx`)

### F. Works & Media (`/works`)
- [x] `GET /works` & `GET /theatre` — List Works & Theatre Grid  
  - **Status**: ✅ Wired (`YoutubeReleasesSection.tsx`, `DesktopCanvas.tsx`, `MobileCanvas.tsx`)
- [x] `GET /works/{work_id}` — Fetch Single Work Details, Author, Stars & Reactions  
  - **Status**: ✅ Wired (`WorkPage.tsx`)

### G. Cinematic Library (`/library`)
- [x] `GET /library` — Fetch Cinematic Library Entries & Surge Scores  
  - **Status**: ✅ Wired (`LedgerPage.tsx`, `LedgerTabsZone.tsx`, `LinkedOriginalsOverlay.tsx`)
- [x] `GET /library/recommendations` — Fetch Community Recommendations  
  - **Status**: ✅ Wired (`RecommendationsPage.tsx`, `RecommendationModal.tsx`, `StudioPage.tsx`)

### H. System Admin & RBAC (`/admin`)
- [ ] `GET /admin/admins` — List System Admin Accounts (`admins` table)  
  - **Status**: ⏳ Needed for Admin Account List View
- [ ] `GET /admin/roles` — List System Roles & Permissions Matrix  
  - **Status**: ⏳ Needed for RBAC Role Matrix View

---

## 🔐 2. Authentication & Admin Security (`/auth`)

- [x] `GET /health_check` — Backend Health Check  
  - **Status**: ✅ Completed & Verified via E2E (`e2e/health.spec.ts`)
- [x] `POST /auth/register` — Artist Registration  
  - **Status**: ✅ Completed & Verified (`src/features/profile/LoginPage.tsx` & `e2e/auth.spec.ts`)
  - **Rules**: Lowercase handles enforced in UI & backend validation, 8+ char password rules (min 1 uppercase, 1 lowercase, 1 number).
- [x] `POST /auth/login` — Artist Login  
  - **Status**: ✅ Completed & Verified (`src/features/profile/LoginPage.tsx` & `e2e/auth.spec.ts`)
  - **Rules**: Form handles trimmed and lowercased in real-time.
- [x] `POST /auth/logout` — Artist Logout  
  - **Status**: ✅ Completed & Verified (`src/context/AuthContext.tsx`)
- [x] `POST /auth/reset-password` — Artist Reset Password  
  - **Status**: ✅ Completed & Verified (`src/features/profile/components/PasswordResetModal.tsx`)
  - **Rules**: Real-time password rules checklist, client-side validation & error payload guidance.
- [x] `POST /auth/admin/login` — System Admin Login (`admins` table)  
  - **Status**: ✅ Completed & Verified (`src/features/admin/AdminPage.tsx` & `AdminRoleForm.tsx`)
  - **Rules**: Lock screen blocks administrative panel until logged in.
- [x] `POST /auth/admin/logout` — System Admin Logout  
  - **Status**: ✅ Completed & Verified (`src/features/admin/AdminPage.tsx`)
- [x] `POST /auth/admin/register` — Register New Admin Account (`admins` table)  
  - **Status**: ✅ Completed & Verified (`src/features/admin/components/AdminRoleForm.tsx`)
  - **Rules**: Requires active `AdminUser` session, strict password rules checklist displayed during admin creation.
- [x] `DELETE /auth/admin/delete/{admin_id}` — Delete Admin Account (`admins` table)  
  - **Status**: ✅ Completed & Verified (`src/features/admin/components/AdminRoleForm.tsx`)
  - **Rules**: Requires `AdminUser` auth, client-side UUID regex validation, single-admin deletion safeguard (`COUNT(*) > 1`).

---

## 👑 3. Admin & RBAC Protocol (`/admin`)

- [x] `POST /admin/update_user_role` — Promote/Demote Profile Role (`profiles` table)  
  - **Status**: ✅ Completed & Verified (`src/features/admin/components/AdminRoleForm.tsx`)
  - **Rules**: Accepts `organizer` or `artist` roles, enforces 36-character UUID validation, syncs client session in real-time.
- [x] `POST /admin/new_role` — Create Custom System Role  
  - **Status**: ✅ Completed & Verified (`src/features/admin/components/AdminRoleForm.tsx`)
- [x] `POST /admin/new_permission` — Create Custom System Permission  
  - **Status**: ✅ Completed & Verified (`src/features/admin/components/AdminRoleForm.tsx`)
- [x] `POST /admin/assign_permission` — Assign Permission to System Role  
  - **Status**: ✅ Completed (`src/features/admin/components/AdminRoleForm.tsx`)
- [x] `POST /admin/revoke_permission` — Revoke Permission from System Role  
  - **Status**: ✅ Completed (`src/features/admin/components/AdminRoleForm.tsx`)

---

## 👤 4. Profiles & Artist Stages (`/profiles` & `/artists`)

- [x] `GET /profiles/get_profile_details/{user_name}` — Fetch Profile Stage Details  
  - **Status**: ✅ Completed (`src/lib/api.ts` & `src/features/profile/StudioPage.tsx`)
- [x] `POST /artists/update_stage` — Update Profile Stage & Branding  
  - **Status**: ✅ Completed (`src/context/AuthContext.tsx` — `updateProfile`)
- [ ] `POST /artists/favorite_artist` — Favorite an Artist Profile  
  - **Status**: ⏳ Pending
- [ ] `POST /artists/unfavorite_artist` — Unfavorite an Artist Profile  
  - **Status**: ⏳ Pending
- [x] `POST /artists/save_work` — Save Work to Artist Library  
  - **Status**: ✅ Completed (`src/features/works/layouts/ViewerFrame.tsx` — payload: `{ entity_id: Uuid }`)
- [x] `DELETE /artists/unsave_work` — Remove Saved Work from Library  
  - **Status**: ✅ Completed (`src/features/works/layouts/ViewerFrame.tsx` — payload: `{ entity_id: Uuid }`)
- [x] `POST /artists/star_work` — Star/Like a Work  
  - **Status**: ✅ Completed (`src/features/works/layouts/ViewerFrame.tsx` — payload: `{ entity_id: Uuid }`)
- [x] `DELETE /artists/unstar_work` — Unstar/Dislike a Work  
  - **Status**: ✅ Completed (`src/features/works/layouts/ViewerFrame.tsx` — payload: `{ entity_id: Uuid }`)

- [ ] `POST /artists/boost_recommendation` — Boost Recommendation Score  
  - **Status**: ⏳ Pending
- [ ] `DELETE /artists/remove_recommendation_boost` — Remove Boost  
  - **Status**: ⏳ Pending
- [ ] `POST /artists/save_recommendation` — Save Recommendation  
  - **Status**: ⏳ Pending
- [x] `DELETE /artists/unsave_recommendation` — Unsave Recommendation  
  - **Status**: ✅ Wired (`src/features/saved/SavedPage.tsx`)
- [x] `POST /artists/new/wall_post` — Publish Artist Wall Post (Pin / Quote)  
  - **Status**: ✅ Completed (`src/components/QuoteModal.tsx` & `src/features/works/layouts/ViewerFrame.tsx` — payload: `{ text_line, work_id }`, text_line trimmed & max 500 chars)
- [x] `DELETE /artists/delete/wall_post/{resource_id}` — Delete Wall Post  
  - **Status**: ✅ Wired (`src/features/profile/ProfilePage.tsx`, `src/features/profile/StudioPage.tsx`)
- [x] `POST /artists/add_reaction` — React to Wall Post  
  - **Status**: ✅ Wired (`src/components/PostCard.tsx`, `src/features/hall/components/FoyerSwiper.tsx`, `src/features/profile/WallPostPage.tsx`)
- [x] `POST /artists/remove_reaction` — Remove Wall Post Reaction  
  - **Status**: ✅ Wired (`src/components/PostCard.tsx`, `src/features/hall/components/FoyerSwiper.tsx`, `src/features/profile/WallPostPage.tsx`)

---

## 🎬 5. Originals Registry (`/originals`)

- [x] `POST /originals/new` — Create New Original Title  
  - **Status**: ✅ Wired (`src/features/admin/components/AdminOriginalModal.tsx`, `src/features/originals/OriginalCreatePage.tsx`)
- [x] `POST /originals/{original_id}/update` — Update Original Metadata  
  - **Status**: ✅ Wired (`src/features/admin/components/AdminOriginalModal.tsx`)
- [x] `POST /originals/{original_id}/new_role` — Add Star/Maker Role to Original  
  - **Status**: ✅ Wired (`src/features/admin/components/AdminOriginalModal.tsx`)
- [x] `DELETE /originals/{original_id}/delete_role` — Remove Role from Original  
  - **Status**: ✅ Wired (`src/features/admin/components/AdminOriginalModal.tsx`)
- [ ] `DELETE /originals/{original_id}/delete` — Delete Original Title  
  - **Status**: ⏳ Pending
- [ ] `POST /originals/{resource_id}/new_release/{release_type}` — Upload Release Binary/Asset  
  - **Status**: ⏳ Pending

---

## 🎪 6. Sets & Community Hubs (`/sets`)

- [x] `POST /sets/new` — Establish New Set Community  
  - **Status**: ✅ Completed (`src/features/sets/components/CreateSetModal.tsx` & `SetsGrid.tsx`)
  - **Rules**: Restricted to logged-in user profiles with `role == 'organizer'` or `role == 'admin'`, binds `curator` to active profile ID.
- [x] `POST /sets/{resource_id}/new_festival` — Launch Festival Event inside Set  
  - **Status**: ✅ Wired (`src/features/sets/SetDetailPage.tsx`)
- [ ] `POST /sets/{resource_id}/update` — Update Set Details & Aesthetic  
  - **Status**: ⏳ Pending
- [x] `POST /sets/join` — Join Set as Member  
  - **Status**: ✅ Wired (`src/features/sets/SetDetailPage.tsx`)
- [x] `DELETE /sets/{entity_id}/leave` — Leave Set Community  
  - **Status**: ✅ Wired (`src/features/sets/SetDetailPage.tsx`)
- [x] `POST /sets/{entity_id}/new/discussion` — Publish Set Discussion Post  
  - **Status**: ✅ Wired (`src/features/sets/components/CreateDiscussionWidget.tsx`, verified in `e2e/sets_discussions.spec.ts`)
- [x] `POST /sets/{entity_id}/new/comment` — Post Discussion Comment  
  - **Status**: ✅ Wired (`src/features/sets/DiscussionPage.tsx`, verified in `e2e/sets_discussions.spec.ts`)
- [ ] `POST /sets/update/discussion_post/{resource_id}` — Edit Discussion Post  
  - **Status**: ⏳ Pending
- [ ] `POST /sets/update/comment/{resource_id}` — Edit Comment  
  - **Status**: ⏳ Pending
- [x] `DELETE /sets/delete/discussion_post/{resource_id}` — Delete Discussion Post  
  - **Status**: ✅ Wired (`SetDetailPage.tsx`, `DiscussionPage.tsx`, `StudioPage.tsx`)
- [x] `DELETE /sets/delete/comment/{resource_id}` — Delete Comment  
  - **Status**: ✅ Wired (`DiscussionPage.tsx`)

---

## 🏆 7. Festivals & Challenges (`/festivals`)

- [ ] `POST /festivals/{resource_id}/update` — Update Festival Event Details  
  - **Status**: ⏳ Pending
- [ ] `POST /festivals/{resource_id}/panelists/update` — Update Jury/Panelists  
  - **Status**: ⏳ Pending
- [ ] `POST /festivals/{entity_id}/panelist/new/{work_type}` — Submit Panelist Work  
  - **Status**: ⏳ Pending
- [ ] `POST /festivals/{entity_id}/member/new/{work_type}` — Submit Member Challenge Work  
  - **Status**: ⏳ Pending

---

## 🎥 8. Works & Media Submissions (`/works`)

- [x] `POST /works/new/{work_type}` — Upload New Work  
  - **Status**: ✅ Completed (`src/features/upload/components/UploadStudioFlow.tsx`) — payload aligned to TARS enums (YOUTUBE/TWITTER/NATIVE, IMAX/ACADEMY/SQUARE/VERTICAL, CANVAS/STANDARD), works list refreshed on success
- [x] `POST /works/{resource_id}/update` — Update Work Title  
  - **Status**: ✅ Completed (`src/context/AuthContext.tsx` — `updateWorkTitle`) — optimistic update + backend persist
- [x] `DELETE /works/{resource_id}/delete` — Delete Work  
  - **Status**: ✅ Completed (`src/context/AuthContext.tsx` — `deleteWork`, `src/features/profile/components/StudioWorkCard.tsx` — delete button + confirmation modal)


---

## 📚 9. Cinematic Library & Recommendations (`/library`)

- [x] `POST /library/new` — Create Library Entry  
  - **Status**: ✅ Wired (`LedgerPage.tsx`, `LedgerEntryModal.tsx`, `LinkedOriginalsOverlay.tsx`)
- [x] `POST /library/{resource_id}/update` — Update Library Entry  
  - **Status**: ✅ Wired (`LedgerViewer.tsx`, `LedgerEntryModal.tsx`, `LinkedOriginalsOverlay.tsx`)
- [ ] `POST /library/{resource_id}/tag_work` — Tag Work in Library Entry  
  - **Status**: ⏳ Pending
- [x] `DELETE /library/{resource_id}/delete` — Delete Library Entry  
  - **Status**: ✅ Wired (`LedgerViewer.tsx`)
- [x] `POST /library/recommendations/new` — Create Recommendation  
  - **Status**: ✅ Wired (`CreateRecommendationModal.tsx`)
- [ ] `POST /library/recommendations/{resource_id}/update` — Update Recommendation  
  - **Status**: ⏳ Pending
- [x] `DELETE /library/recommendations/{resource_id}/delete` — Delete Recommendation  
  - **Status**: ✅ Wired (`StudioPage.tsx`)

---

## 🧪 E2E Test Suite Status

Run E2E verification anytime:
```bash
npm run test:e2e
```
- **Spec Files (`e2e/`)**: 6 files (`health.spec.ts`, `auth.spec.ts`, `navigation.spec.ts`, `profile.spec.ts`, `sets_discussions.spec.ts`, `upload.spec.ts` — 21 tests total)
- **TypeScript Check**: `npm run lint` (`tsc --noEmit`)

## ✅ Studio Page Integration (July 31, 2026)

| Feature | Endpoint | Status |
| :--- | :--- | :--- |
| Profile auto-load | `GET /profiles/me` | ✅ Wired |
| Stage branding update | `POST /artists/update_stage` | ✅ Wired |
| Studio works feed | `GET /profiles/{id}/works` | ✅ Wired |
| Work title rename | `POST /works/{id}/update` | ✅ Wired |
| Work deletion | `DELETE /works/{id}/delete` | ✅ Wired |
| Upload release (Edit/Poster/Script) | `POST /works/new/{work_type}` | ✅ Payload aligned |
| Wall feed (profile page) | `GET /profiles/{id}/wall` | ✅ Mapped |
| Profile page works tab | `GET /profiles/{id}/works` | ✅ Mapped |


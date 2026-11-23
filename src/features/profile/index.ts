/**
 * @fileoverview Profile feature exports — re-exports all profile-related page
 *              components for the Aera application.
 *
 * @module features/profile/index
 *
 * @why Provides a single entry point for all artist setup, login, studio, and
 *      profile management functionality, ensuring consistent imports across the
 *      application.
 *
 * @connections Exports ArtistSetupPage, LoginPage, StudioPage, ProfileEditPage,
 *      ProfilePage, and OriginalRecommendationsPage from their respective locations.
 */
export { default as ArtistSetupPage } from "./ArtistSetupPage";
export { default as LoginPage } from "./LoginPage";
export { default as StudioPage } from "./StudioPage";
export { default as ProfileEditPage } from "./ProfileEditPage";
export { default as ProfilePage } from "./ProfilePage";
export { default as OriginalRecommendationsPage } from "./OriginalRecommendationsPage";

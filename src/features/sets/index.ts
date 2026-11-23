/**
 * @fileoverview Sets feature exports — re-exports all set-related page and component
 *              components for the Aera application.
 *
 * @module features/sets/index
 *
 * @why Provides a single entry point for all set discovery, detail, and discussion
 *      functionality, ensuring consistent imports across the application.
 *
 * @connections Exports SetsPage, SetDetailPage, DiscussionPage, and
 *      CreateDiscussionWidget from their respective locations.
 */
export { SetsPage } from './SetsPage';
export { SetDetailPage } from './SetDetailPage';
export { DiscussionPage } from './DiscussionPage';
export { CreateDiscussionWidget } from './components/CreateDiscussionWidget';


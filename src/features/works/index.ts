/**
 * @fileoverview Works feature exports — re-exports the main component for viewing a single work.
 *
 * @module features/works/index
 *
 * @why Provides a single entry point for the canonical work detail page, ensuring
 *      consistent routing and component usage across the application.
 *
 * @connections Exports the WorkPage component from its source location.
 */
export { default as WorkPage } from "./WorkPage";

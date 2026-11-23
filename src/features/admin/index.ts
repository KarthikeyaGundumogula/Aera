/**
 * @fileoverview Admin feature exports — re-exports the main administrative page
 *              for privileged access to backend configuration and oversight.
 *
 * @module features/admin/index
 *
 * @why Provides a single entry point for the administrative dashboard, ensuring
 *      consistent routing and access control logic is applied at the boundary.
 *
 * @connections Exports the AdminPage component from its source location.
 */
export { AdminPage } from "./AdminPage";

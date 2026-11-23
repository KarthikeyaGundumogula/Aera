/**
 * @fileoverview FeedContext — Provides a shared context for theatre items
 *              across the feed rendering pipeline.
 *
 * @module context/FeedContext
 *
 * @why Centralizes the theatre items array so that components can subscribe
 *      to the latest feed data without prop-drilling, particularly useful for
 *      sections like RecentReleasesSection and related recommendation displays.
 *
 * @how Creates a React Context holding `TheatreItem[] | undefined`. Consumers
 *      use `useContext(FeedContext)` to access the current items. The context
 *      value can be updated by any provider component higher in the tree.
 *
 * @connections Consumed by {@link RecentReleasesSection} and any component
 *      that needs to reactively display the latest or cached theatre works.
 */
import { createContext } from "react";
import { TheatreItem } from "../types";

export const FeedContext = createContext<TheatreItem[] | undefined>(undefined);

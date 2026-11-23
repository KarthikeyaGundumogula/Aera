/**
 * @fileoverview useWorkNavigation — A hook for navigating to work detail pages
 *              while maintaining feed context and tunnel state.
 *
 * @module hooks/useWorkNavigation
 *
 * @why Provides a unified way to open work detail pages, handling both the initial
 *      navigation (pushing to history) and the "tunnel" case (replacing history entry
 *      so the back button returns to the correct entry point). State is passed via
 *      React Router's `navigate` state mechanism and the FeedContext for instant
 *      rendering.
 *
 * @how The `openWork` function checks if the current URL already starts with `/works/`
 *      to decide whether to `replace` the history entry or `push` a new one. It
 *      gathers feed items from the `FeedContext`, `location.state`, or an explicit
 *      parameter, and passes the item and feed state to the navigation.
 *
 * @connections Uses `FeedContext` from ../context/FeedContext, `TheatreItem` from ../types,
 *      and React Router's `useNavigate` and `useLocation`.
 */
import { useContext } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { TheatreItem } from "../types";
import { FeedContext } from "../context/FeedContext";

/**
 * useWorkNavigation
 *
 * Navigates to /works/:id as a standard full-page push.
 * The item and surrounding feed items (from FeedContext) are passed in state
 * for instant rendering and feed-context navigation in the viewer.
 * If already inside a work (a tunnel), it replaces the history entry so the back button
 * escapes directly back to the original entry point (e.g. Home or Search).
 */
/**
 * Navigates to /works/:id as a standard full-page push.
 * The item and surrounding feed items (from FeedContext) are passed in state
 * for instant rendering and feed-context navigation in the viewer.
 * If already inside a work (a tunnel), it replaces the history entry so the back button
 * escapes directly back to the original entry point (e.g. Home or Search).
 *
 * @param item - The {@link TheatreItem} to view.
 * @param {TheatreItem[]} [explicitFeedItems] - Optional array of feed items to pass as context.
 * @returns {void}
 */
export function useWorkNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const feedItems = useContext(FeedContext);

  const openWork = (item: TheatreItem, explicitFeedItems?: TheatreItem[]) => {
    const isAlreadyInTunnel = location.pathname.startsWith("/works/");
    const locationState = location.state as { item?: TheatreItem; feedItems?: TheatreItem[] } | null;
    const contextItems = explicitFeedItems || feedItems || locationState?.feedItems || [];

    navigate(`/works/${item.id}`, {
      state: { item, feedItems: contextItems },
      replace: isAlreadyInTunnel,
    });
  };

  return { openWork };
}

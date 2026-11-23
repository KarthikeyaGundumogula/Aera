/**
 * @fileoverview Type definitions for generic work items across the Aera frontend.
 *
 * @module features/shared/work/types
 *
 * @why Centralizes the shape of a {@link TheatreItem} and provides utility functions
 *      to categorize work by its intended type (Edit, Poster, Storyboard, etc.), ensuring
 *      components render correctly regardless of how the data was sourced.
 *
 * @how Exports {@link WorkVariant}, {@link WorkKind}, and helper functions
 *      like {@link isEditWork} and {@link getWorkKind} which inspect the item's
 *      category or a dedicated `workType` field.
 *
 * @connections Used by {@link WorkPreview}, {@link EditWork}, {@link PosterWork},
 *      and various presentation components like {@link FeedRecommendationCard}.
 */
import { TheatreItem } from "../../../types";

export type WorkVariant = "theatre-mobile" | "theatre-desktop" | "feed";

export interface BaseWorkProps {
  item: TheatreItem;
  variant: WorkVariant;
  className?: string;
  showBadge?: boolean;
  showHoverOverlay?: boolean;
  priority?: "eager" | "lazy";
}

export type WorkKind = "edit" | "poster" | "storyboard" | "recommendation";

export function getWorkTypeString(item: TheatreItem): string {
  /**
   * Normalizes the work type/category from a TheatreItem.
   *
   * @param item - The TheatreItem whose category or workType will be extracted.
   * @returns The lowercase category string (e.g. "edit", "poster", "storyboard"),
   *          or an empty string if none is found.
   *
   * @why Provides a single source of truth for determining the work type from
   *      potentially inconsistent data shapes (different backends may use
   *      different field names like `category`, `work_type`, or `type`).
   *
   * @how Inspects `item.category`, `item.workType`, then falls back to
   *      `item["work_type"]` or `item["type"]` using `any` casting, and
   *      finally converts to lowercase.
   *
   * @connections Consumed by {@link isEditWork}, {@link isPosterWork},
   *      {@link isStoryboardWork}, and {@link isRecommendationWork}.
   */
  if (!item) return "";
  const cat = (
    item.category ||
    item.workType ||
    (item as any).work_type ||
    (item as any).type ||
    ""
  ).toString().toLowerCase();
  return cat;
}

export function isEditWork(item: TheatreItem): boolean {
  /**
   * Determines if a TheatreItem represents an Edit work type.
   *
   * @param item - The TheatreItem to check.
   * @returns `true` if the category is "edit", "hype_cut", or empty (which defaults to edit).
   *
   * @why Enables components to conditionally render edit-specific UI (e.g. timeline,
   *      clapperboard, embed players) without duplicating type-checking logic.
   *
   * @how Uses {@link getWorkTypeString} and compares against "edit", "hype_cut", or
   *      empty string — empty is treated as edit because legacy data may omit the field.
   *
   * @connections Consumed by any component that needs to branch on work type,
   *      such as EditWork, FeedRecommendationCard, or recent releases sections.
   */
  const cat = getWorkTypeString(item);
  return cat === "edit" || cat === "hype_cut" || cat === "";
}

export function isPosterWork(item: TheatreItem): boolean {
  /**
   * Determines if a TheatreItem represents a Poster work type.
   *
   * @param item - The TheatreItem to check.
   * @returns `true` if the work type is "poster".
   *
   * @why Enables correct rendering of poster-specific UI elements, such as aspect-ratio-based
   *      containers, distinct badges, and static image previews.
   *
   * @how Uses {@link getWorkTypeString} to check for the "poster" category.
   *
   * @connections Used by PosterWork and related UI components that must render
   *      a static artifact preview instead of a video player.
   */
  const cat = getWorkTypeString(item);
  return cat === "poster";
}

export function isStoryboardWork(item: TheatreItem): boolean {
  /**
   * Determines if a TheatreItem represents a Storyboard work type.
   *
   * @param item - The TheatreItem to check.
   * @returns `true` if the category is "storyboard" or "script".
   *
   * @why Enables correct rendering of multi-page storyboard interfaces,
   *      including text fields for narrative and multi-image upload.
   *
   * @how Uses {@link getWorkTypeString} to check for "storyboard" or "script" categories.
   *
   * @connections Used by SourceStep and StoryboardWork components that handle
   *      multi-page narrative input.
   */
  const cat = getWorkTypeString(item);
  return cat === "storyboard" || cat === "script";
}

export function isRecommendationWork(item: TheatreItem): boolean {
  /**
   * Determines if a TheatreItem represents a Recommendation work type.
   *
   * @param item - The TheatreItem to check.
   * @returns `true` if the work type is "recommendation".
   *
   * @why Allows components to specifically render recommendation cards, which have
   *      a distinct UI pattern (e.g., less emphasis on final master format, more on discovery).
   *
   * @how Uses {@link getWorkTypeString} to check for the "recommendation" category.
   *
   * @connections Used by FeedRecommendationCard for rendering distinct discovery UI.
   */
  const cat = getWorkTypeString(item);
  return cat === "recommendation";
}

export function getWorkKind(item: TheatreItem): WorkKind {
  /**
   * Returns the canonical WorkKind enum for a given TheatreItem.
   *
   * @param item - The TheatreItem to classify.
   * @returns One of "edit", "poster", "storyboard", or "recommendation".
   *
   * @why Provides a single, ordered priority check so callers don't need to chain
   *      multiple `isXWork` calls. The priority order (recommendation > storyboard > poster > edit)
   *      handles edge cases where an item might match multiple types.
   *
   * @how Checks `isRecommendationWork` → `isStoryboardWork` → `isPosterWork` → defaults to "edit".
   *
   * @connections Used by WorkPreview and any component needing a definitive WorkKind
   *      for switch-case rendering or variant selection.
   */
  if (isRecommendationWork(item)) return "recommendation";
  if (isStoryboardWork(item)) return "storyboard";
  if (isPosterWork(item)) return "poster";
  return "edit";
}

export function getCategoryBadgeVariant(
  variant: WorkVariant,
): "mobile" | "desktop" | "feed" {
  /**
   * Maps a component's rendering variant to a standardized badge type.
   *
   * @param variant - The rendering variant ("theatre-mobile" | "theatre-desktop" | "feed").
   * @returns The corresponding badge type string.
   *
   * @why Ensures UI elements (like badges) across different contexts (e.g.,
   *      feed vs. dedicated theatre view) use consistent styling and logic.
   *
   * @how Maps specific variant strings to standardized badge keys.
   *
   * @connections Used by various presentation components that rely on badge styling.
   */
  if (variant === "theatre-mobile") return "mobile";
  if (variant === "feed") return "feed";
  return "desktop";
}

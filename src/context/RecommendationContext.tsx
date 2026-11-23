/**
 * @fileoverview RecommendationContext — Manages the global visibility and index state
 *              for the cinematic recommendation modal.
 *
 * @module context/RecommendationContext
 *
 * @why Centralizes the state of the discovery modal, allowing any component
 *      (such as the GlobalActionFAB) to trigger the recommendation sequence
 *      without passing state through intermediate components.
 *
 * @how Maintains `isOpen` and `startIndex` state. Provides `openRecommendation`
 *      to trigger the modal at a specific starting point and `closeRecommendation`
 *      to dismiss it.
 *
 * @connections Consumed by {@link useRecommendationContext}, and used by the
 *      GlobalActionFAB to launch discovery flows.
 */
import React, { createContext, useContext, useState, useCallback, ReactNode, useMemo } from "react";

/**
 * RecommendationContext — manages global recommendation modal state.
 *
 * Provides openRecommendation / closeRecommendation actions and the
 * isOpen / startIndex state. Both are co-located here since the only
 * consumer (GlobalActionFAB) needs both at once.
 */

/**
 * Defines the state and actions available for the recommendation modal.
 * @property isOpen - True if the recommendation modal is currently visible.
 * @property startIndex - The index of the recommendation to display first.
 * @property openRecommendation - Function to open the modal, optionally with a starting index.
 * @property closeRecommendation - Function to close the modal.
 */
interface RecommendationState {
  isOpen: boolean;
  startIndex: number;
  openRecommendation: (startIndex?: number) => void;
  closeRecommendation: () => void;
}

const RecommendationContext = createContext<RecommendationState | undefined>(undefined);

/**
 * Provides the context for recommendation state.
 *
 * @param {ReactNode} children - The child components to wrap with the provider.
 */
export function RecommendationProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [startIndex, setStartIndex] = useState(0);

  /**
   * Opens the recommendation modal at the specified index.
   * @param {number} [index=0] - The index of the recommendation to display first.
   */
  const openRecommendation = useCallback((index = 0) => {
    setStartIndex(index);
    setIsOpen(true);
  }, []);

  /**
   * Closes the recommendation modal.
   */
  const closeRecommendation = useCallback(() => {
    setIsOpen(false);
  }, []);

  const value = useMemo(
    () => ({ isOpen, startIndex, openRecommendation, closeRecommendation }),
    [isOpen, startIndex, openRecommendation, closeRecommendation]
  );

  return (
    <RecommendationContext.Provider value={value}>
      {children}
    </RecommendationContext.Provider>
  );
}

/**
 * Custom hook to consume the RecommendationContext.
 * @returns {RecommendationState} The current recommendation state and action handlers.
 * @throws {Error} If used outside a RecommendationProvider.
 */
export function useRecommendationContext(): RecommendationState {
  const ctx = useContext(RecommendationContext);
  if (!ctx) {
    throw new Error("useRecommendationContext must be used inside a RecommendationProvider");
  }
  return ctx;
}

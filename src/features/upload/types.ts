/**
 * @fileoverview Upload flow type definitions for the multi-step release creation process.
 *
 * @module features/upload/types
 *
 * @why Provides TypeScript interfaces that define the shape of form state,
 *      configuration options, and navigation steps for the upload flow.
 *      Centralized type definitions ensure consistent data shapes across
 *      all upload components and prevent type errors at runtime.
 *
 * @how Exports type aliases for all step categories, platforms, form fields,
 *      and component configuration props. Uses discriminated unions to enforce
 *      type safety for workflow transitions.
 *
 * @connections Types are consumed by all upload flow components,
 *      coordinating the shared state management pattern.
 */
import type { Original } from "../../types";

export type UploadCategory = "Edit" | "Poster" | "Storyboard";
export type UploadPlatform = "youtube" | "twitter";
export type UploadStep = "IDENTITY" | "CREDITS" | "SOURCE" | "FORMAT" | "REVIEW";

export interface UploadStoryboardPage {
  url: string;
  text: string;
}

export interface UploadFormData {
  originalIds: string[];
  title: string;
  category: UploadCategory;
  contentUrl: string;
  storyboardPages: UploadStoryboardPage[];
  aspectRatio: number;
  platform: UploadPlatform;
}

type UploadFormPatch = Partial<UploadFormData>;
export type UpdateUploadFormData = (data: UploadFormPatch) => void;

export interface UploadFlowConfig {
  exitLabel: string;
  headerEyebrow: string;
  title: string;
  accentIcon?: "line" | "sparkles";
  onExit: () => void;
  onComplete: () => void;
  originals: Original[];
  initialOriginalIds?: string[];
  festivalId?: string;
  setId?: string;
  role?: string;
  uploadTargetUrl?: string;
  isOriginalRelease?: boolean;
  originalId?: string;
}

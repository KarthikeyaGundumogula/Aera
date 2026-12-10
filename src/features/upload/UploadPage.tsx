/**
 * @fileoverview UploadPage — The entry point for the content release studio session.
 *
 * @module features/upload/UploadPage
 *
 * @why Provides a single, authenticated entry point to the entire content
 *      creation workflow, routing based on URL query parameters (festivalId, setId, etc.).
 *      This prevents redundant page logic for different release contexts.
 *
 * @how It checks user authentication via {@link useAuth} and fetches a list of
 *      available originals from the backend. It then renders {@link UploadStudioFlow},
 *      passing necessary context like IDs and exit callbacks derived from URL params.
 *
 * @connections Consumes useAuth from @/context/AuthContext and uses apiFetch from @/lib/api.
 *      Renders {@link UploadStudioFlow} which orchestrates all subsequent step components.
 */
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Navigate } from "react-router-dom";
import { UploadStudioFlow } from "./components/UploadStudioFlow";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, getSafeApiErrorMessage, showToast } from "@/lib/api";
import type { Original } from "@/types";

export default function UploadPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentArtist, isLoading } = useAuth();
  const [initialOriginals, setInitialOriginals] = useState<Original[]>([]);

  const festivalId = searchParams.get("festivalId") || undefined;
  const setId = searchParams.get("setId") || undefined;
  const role = searchParams.get("role") || undefined;
  const originalId = searchParams.get("originalId") || undefined;

  useEffect(() => {
    let isMounted = true;
    apiFetch("/originals?limit=24")
      .then(async (res) => {
        if (res.ok && isMounted) {
          const json = await res.json();
          const items = json.data ?? [];
          const mapped: Original[] = items.map((o: any) => ({
            id: o.id,
            title: o.title || "Untitled Film",
            description: o.description || "",
            coverImage: o.coverImage || "",
            stats: { presence: 0, members: 0, releases: 0 },
            topArtists: [],
            works: [],
          }));
          setInitialOriginals(mapped);
        } else if (isMounted) {
          showToast(getSafeApiErrorMessage(res, "Failed to load originals list"), "error");
        }
      })
      .catch(() => {
        if (isMounted) showToast("Network error while loading originals", "error");
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (!isLoading && !currentArtist) {
    return <Navigate to="/profile/login" replace />;
  }

  const handleExit = () => {
    if (festivalId) {
      navigate(`/festivals/${festivalId}`);
    } else if (setId) {
      navigate(`/sets/${setId}`);
    } else {
      navigate("/studio");
    }
  };

  const handleComplete = () => {
    if (festivalId) {
      navigate(`/festivals/${festivalId}`);
    } else if (setId) {
      navigate(`/sets/${setId}`);
    } else {
      navigate("/studio");
    }
  };

  return (
    <UploadStudioFlow
      exitLabel={festivalId || setId ? "Cancel Release" : "Exit Studio"}
      headerEyebrow={festivalId ? "Festival Release" : setId ? "Set Release" : "The Studio Session"}
      title={"Initiate\nRelease"}
      onExit={handleExit}
      onComplete={handleComplete}
      originals={initialOriginals}
      initialOriginalIds={originalId ? [originalId] : []}
      originalId={originalId}
      festivalId={festivalId}
      setId={setId}
      role={role}
    />
  );
}

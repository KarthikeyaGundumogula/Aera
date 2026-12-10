/**
 * @fileoverview OriginalReleaseUploadPage — Specialized studio flow for creating
 *               a release for a specific existing Original.
 *
 * @module features/upload/OriginalReleaseUploadPage
 *
 * @why Targets creators who want to cut a new Official Release against an existing
 *      Original (e.g., an anthology or recurring series). It pre-loads the target
 *      Original and feeds it as the primary context into the studio flow.
 *
 * @how It fetches the Original details via apiFetch, initializes UploadStudioFlow
 *      with the original loaded, and defines completion/exit navigation paths.
 *
 * @connections Consumes apiFetch from @/lib/api and UploadStudioFlow from ./components.
 */
import { useState, useEffect } from "react";
import { useParams, useNavigate, Navigate } from "react-router-dom";
import { UploadStudioFlow } from "./components/UploadStudioFlow";
import { apiFetch, getSafeApiErrorMessage, showToast } from "@/lib/api";
import { FHLoader } from "@/components/FHLoader";
import { useAuth } from "@/context/AuthContext";

export default function OriginalReleaseUploadPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentArtist, isLoading } = useAuth();

  const [original, setOriginal] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(!!id);

  if (!isLoading && !currentArtist) {
    return <Navigate to="/profile/login" replace />;
  }

  useEffect(() => {
    if (!id) return;
    let isMounted = true;

    apiFetch(`/originals/${id}`)
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          const remote = json.data;
          if (remote && isMounted) {
            setOriginal({
              id: remote.id,
              title: remote.title || "Untitled Original",
              coverImage: remote.coverImage || "",
              description: remote.description || "",
            });
          }
        } else if (isMounted) {
          showToast(getSafeApiErrorMessage(res, "Failed to load original details"), "error");
        }
      })
      .catch(() => {
        if (isMounted) showToast("Network error loading original details", "error");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080807] flex items-center justify-center">
        <FHLoader label="Initializing Release Studio…" />
      </div>
    );
  }

  // Safe fallback if original record is not yet in DB/mock
  const activeOriginal = original || {
    id: id || "unknown",
    title: "Official Release",
    coverImage: "",
    description: "",
  };

  return (
    <UploadStudioFlow
      exitLabel={`Return to ${activeOriginal.title}`}
      headerEyebrow={`Studio Session: ${activeOriginal.title}`}
      title={"Initiate\nOfficial Release"}
      accentIcon="sparkles"
      onExit={() => navigate(-1)}
      onComplete={() => navigate(`/originals/${id}`)}
      originals={[activeOriginal]}
      initialOriginalIds={id ? [id] : []}
      isOriginalRelease={true}
      originalId={id}
    />
  );
}

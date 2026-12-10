import { useState, useEffect } from "react";
import { Youtube } from "lucide-react";
import { RecentReleasesSection } from "../../shared/components/RecentReleasesSection";
import { apiFetch, getSafeApiErrorMessage, showToast } from "@/lib/api";

export function YoutubeReleasesSection() {
  const [releases, setReleases] = useState<any[]>([]);

  useEffect(() => {
    apiFetch("/works/official_releases?limit=10")
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          const items = json.data ?? [];
          const mapped = items.map((w: any) => ({
            id: w.id,
            title: w.title || "Untitled Release",
            srcId: w.srcId || w.id,
            platform: (w.platform || "youtube").toUpperCase(),
            artist: w.artistName || "Official Release",
            category: "EDIT",
          }));
          setReleases(mapped);
        } else {
          showToast(getSafeApiErrorMessage(res, "Failed to load top releases"), "error");
        }
      })
      .catch(() => {
        showToast("Network error while loading top releases", "error");
      });
  }, []);

  if (releases.length === 0) return null;

  return (
    <RecentReleasesSection
      title="Top Releases this Week"
      icon={Youtube}
      works={releases}
      className=""
      headerClassName="mb-5 opacity-100"
    />
  );
}

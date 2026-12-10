import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { apiFetch, getSafeApiErrorMessage } from "@/lib/api";
import type { WorkDetail, EditWorkDetail, PosterWorkDetail, ScriptWorkDetail, TheatreItem } from "../../types";
import { EditViewer } from "./layouts/EditViewer";
import { PosterViewer } from "./layouts/PosterViewer";
import { StoryboardViewer } from "./layouts/StoryboardViewer";
import { RecommendationViewer } from "./layouts/RecommendationViewer";
import { FHLoader } from "@/components/FHLoader";

export default function WorkPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as { item?: TheatreItem } | null;
  const isRec = id?.startsWith("rec-") || locationState?.item?.category === "Recommendation" || locationState?.item?.category === "RECOMMENDATION";

  const [workDetail, setWorkDetail] = useState<WorkDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(!isRec);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!id || isRec) return;
    let isMounted = true;

    const fetchWork = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await apiFetch(`/works/${id}`);
        if (res.ok && isMounted) {
          const json = await res.json();
          if (json.data) {
            setWorkDetail(json.data);
          } else {
            setErrorMessage("Work not found");
          }
        } else if (isMounted) {
          setErrorMessage(
            res.status === 404
              ? "Work not found"
              : getSafeApiErrorMessage(res, "Failed to load work.")
          );
        }
      } catch {
        if (isMounted) setErrorMessage("Unable to reach server. Please try again.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchWork();

    return () => {
      isMounted = false;
    };
  }, [id, isRec]);

  if (isRec && id) {
    const item: TheatreItem = locationState?.item || {
      id,
      category: "Recommendation",
      recId: id.replace(/^rec-/, ""),
      title: "Recommendation",
      image: "",
      artist: "",
    };
    return <RecommendationViewer item={item} />;
  }

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#080807]">
        <FHLoader label="Retrieving Scene..." />
      </div>
    );
  }

  if (errorMessage || !workDetail) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#080807] px-6 text-center">
        <p className={`text-[10px] font-black uppercase tracking-[0.4em] ${errorMessage && errorMessage !== "Work not found" ? "text-red-400" : "text-white/30"}`}>
          {errorMessage || "Work not found"}
        </p>
        <button
          onClick={() => navigate("/theatre")}
          className="mt-6 px-6 py-2.5 rounded-xl border border-white/15 text-white/50 text-[9px] font-black uppercase tracking-[0.25em] hover:bg-white hover:text-black transition-all"
        >
          Return to Theatre
        </button>
      </div>
    );
  }

  switch (workDetail.category) {
    case "POSTER":
      return <PosterViewer work={workDetail as PosterWorkDetail} />;
    case "STORYBOARD":
    case "SCRIPT":
      return <StoryboardViewer work={workDetail as ScriptWorkDetail} />;
    case "EDIT":
    default:
      return <EditViewer work={workDetail as EditWorkDetail} />;
  }
}

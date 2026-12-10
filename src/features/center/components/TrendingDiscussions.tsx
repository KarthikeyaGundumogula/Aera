import { MessageSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SectionHeader } from "../../../components/SectionHeader";
import { DiscussionCard } from "../../shared/discussions/DiscussionCard";
import { apiFetch, getSafeApiErrorMessage, showToast } from "@/lib/api";
import { useState, useEffect } from "react";

export function TrendingDiscussions() {
  const navigate = useNavigate();
  const [thoughts, setThoughts] = useState<any[]>([]);

  useEffect(() => {
    apiFetch("/thoughts")
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          setThoughts(json.data ?? []);
        } else {
          showToast(getSafeApiErrorMessage(res, "Failed to load discussions"), "error");
        }
      })
      .catch(() => {
        showToast("Network error while loading discussions", "error");
      });
  }, []);

  if (!thoughts || thoughts.length === 0) {
    return null;
  }

  return (
    <section className="mb-12">
      <SectionHeader
        icon={MessageSquare}
        title="Trending Discussions"
        containerClassName="px-6 md:px-12 mb-6"
      />
      <div className="overflow-x-auto no-scrollbar pb-6 px-6 md:px-12">
        <div className="flex gap-4 sm:gap-6 w-max">
          {thoughts.map((thought: any) => {
            const targetSetId = thought.setId || thought.set_id;
            return (
              <DiscussionCard
                key={thought.id}
                thought={thought}
                onCardClick={() =>
                  navigate(
                    targetSetId
                      ? `/sets/${targetSetId}/discussions/${thought.id}`
                      : `/discussions/${thought.id}`
                  )
                }
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

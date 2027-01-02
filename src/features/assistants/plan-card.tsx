import type { ReactNode } from "react";
import { formatDate, today } from "@/domain/dates";
import { type Author, countDays, type Plan } from "@/domain/plan";
import type { Trip } from "@/domain/trip";
import { AuthorTag, Card } from "./assistant-card";

/** What the Trip Architect says about its plan. The days themselves stand below the stops. */
export function PlanCard({ trip, plan, children }: { trip: Trip; plan: Plan; children?: ReactNode }) {
  const days = countDays(trip.stops);
  return (
    <Card kind="plan" title={`${days} ${days === 1 ? "day" : "days"}, planned`}>
      {plan.summary && <p className="wrap-anywhere text-pretty text-[0.9375rem] leading-relaxed">{plan.summary}</p>}
      <Signature by={plan.by} madeAt={plan.madeAt} verb="Planned" />
      {children}
    </Card>
  );
}

/** Who has made it, which stays with it for good. */
export function Signature({ by, madeAt, verb }: { by: Author; madeAt: string; verb: string }) {
  return by === "claude" ? (
    <p className="text-[0.8125rem] text-faint leading-snug">
      {verb} by Claude on {formatDate(today(new Date(madeAt)))}. AI can be wrong, so check what matters.
    </p>
  ) : (
    <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-faint leading-snug">
      <AuthorTag by={by} />
      Put together by the app, without AI
    </p>
  );
}

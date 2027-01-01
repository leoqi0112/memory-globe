import { PlanRequest } from "@/ai/architect";
import { answer } from "@/ai/server";

export const POST = (request: Request) =>
  answer(request, PlanRequest, (claude, asked, call) => claude.plan(asked, call));

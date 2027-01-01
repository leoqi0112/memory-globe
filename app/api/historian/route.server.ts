import { StoryRequest } from "@/ai/historian";
import { answer } from "@/ai/server";

export const POST = (request: Request) =>
  answer(request, StoryRequest, (claude, asked, call) => claude.tell(asked, call));

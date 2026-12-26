import { z } from "zod";
import { line } from "./fields.ts";

/** Something worth knowing about one statement, such as how many or what came of it. */
export const ProfileQuestion = z.object({
  id: z.string().min(1),
  entryId: z.string().min(1),
  statementId: z.string().min(1),
  question: z.string().min(1).max(300),
});
export type ProfileQuestion = z.infer<typeof ProfileQuestion>;

export const QuestionAnswer = line(300);

/** The longest story someone can write about their experience. */
export const MAX_STORY = 20_000;
export const Story = line(MAX_STORY);

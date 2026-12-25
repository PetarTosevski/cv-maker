import type { TargetReading } from "@cv/protocol";
import type { TargetReader } from "../ports.ts";

/** Gives the same answers for every position, without calling an AI. */
export class ScriptedTargetReader implements TargetReader {
  fromPosting(): Promise<TargetReading> {
    return Promise.resolve(samplePostingReading);
  }

  fromTitle(title: string): Promise<TargetReading> {
    return Promise.resolve({
      title,
      employer: "",
      requirements: [
        { text: "Experience in a similar job", mustHave: true, passage: "" },
        { text: "Good communication", mustHave: false, passage: "" },
      ],
    });
  }
}

/** A made-up posting. */
export const samplePosting = `Digital Marketing Manager
Lipa Tea Company, Manchester

We are looking for someone to lead our online marketing.

What you need:
- At least 3 years of experience in digital marketing
- Confident use of Google Analytics
- Excellent written English

It's a plus if you:
- have worked in food or drink
- speak a second language

We offer 25 days of holiday and a friendly team.`;

export const samplePostingReading: TargetReading = {
  title: "Digital Marketing Manager",
  employer: "Lipa Tea Company",
  requirements: [
    {
      text: "3+ years of digital marketing experience",
      mustHave: true,
      passage: "At least 3 years of experience in digital marketing",
    },
    {
      text: "Google Analytics",
      mustHave: true,
      passage: "Confident use of Google Analytics",
    },
    {
      text: "Excellent written English",
      mustHave: true,
      passage: "Excellent written English",
    },
    {
      text: "Experience in food or drink",
      mustHave: false,
      passage: "have worked in food or drink",
    },
    { text: "A second language", mustHave: false, passage: "speak a second language" },
  ],
};

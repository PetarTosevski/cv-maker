import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Annotated } from "@/components/Annotated";
import { Message } from "@/components/Message";
import { PageFrame } from "@/components/PageFrame";
import { Sheet } from "@/components/Sheet";

/**
 * What the app really does with personal data. Change it together with the code:
 * a new table, service or kind of text sent to the AI belongs here.
 */
const PARTS = [
  { title: "keepTitle", points: ["keepAccount", "keepProfile", "keepJobs", "keepFile"] },
  { title: "aiTitle", points: ["aiWho", "aiUpload", "aiNever", "aiKeeps"] },
  {
    title: "othersTitle",
    points: ["othersConvex", "othersVercel", "othersResend", "othersSearch", "othersNobody"],
  },
  { title: "timeTitle", points: ["timeText"] },
  { title: "rightsTitle", points: ["rightsSee", "rightsAccount", "rightsComplain"] },
  { title: "cookiesTitle", points: ["cookiesText"] },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Privacy"))("title") };
}

export default async function PrivacyPage() {
  const t = await getTranslations("Privacy");
  return (
    <PageFrame title={t("title")}>
      <Annotated>
        <Message kind="note">{t("draft")}</Message>
        <div className="mt-6 space-y-6">
          {PARTS.map(({ title, points }) => (
            <Sheet key={title} id={title} title={t(title)}>
              {points.length === 1 ? (
                <p className="mt-2">{t(points[0])}</p>
              ) : (
                <ul className="mt-2 list-disc space-y-2 pl-5">
                  {points.map((point) => (
                    <li key={point}>{t(point)}</li>
                  ))}
                </ul>
              )}
            </Sheet>
          ))}
        </div>
      </Annotated>
    </PageFrame>
  );
}

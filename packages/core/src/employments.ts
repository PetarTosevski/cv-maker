/**
 * Work for several clients of one employer is one job per client in the
 * profile, and one employment in a CV: the employer once, each client under it.
 */
import type { Entry } from "@cv/protocol";
import { plain } from "./plain-text.ts";
import { periodOf, WORRYING_GAP, type Period } from "./timeline.ts";

/** Only the order of the periods matters here, so what is still going on ends last. */
const SOMEDAY = "9999-12";

type Job = Extract<Entry["details"], { kind: "job" }>;
interface Item {
  id: string;
  entry: Entry;
}

export interface Employment<T extends Item = Item> {
  /** Newest first. One job alone is an employment too. */
  members: T[];
  /** Whether any of it was for a client, so that it is printed in parts. */
  forClients: boolean;
}

/**
 * The jobs among `sorted` (newest first) as employments. Jobs belong together
 * when they follow one another with the same title, employer and place, at
 * least one of them names a client, and no long stretch lies between them: a
 * gap in the dates must stay visible, and so must a return to an old employer.
 * At most one of them is without a client: the work that was for no one client.
 */
export function employments<T extends Item>(sorted: T[]): Employment<T>[] {
  const found: { members: T[]; span: Period | null }[] = [];
  for (const item of sorted) {
    const { details } = item.entry;
    if (details.kind !== "job") continue;
    const period = periodOf(details, SOMEDAY);
    const last = found.at(-1);
    const [first] = last?.members ?? [];
    const span = last?.span ?? null;
    const joins =
      last !== undefined &&
      first !== undefined &&
      span !== null &&
      period !== null &&
      sameJob(jobOf(first), details) &&
      span.start - period.end < WORRYING_GAP &&
      (details.client !== undefined || last.members.every((member) => jobOf(member)?.client));
    if (joins) {
      last.members.push(item);
      last.span = {
        start: Math.min(span.start, period.start),
        end: Math.max(span.end, period.end),
      };
    } else found.push({ members: [item], span: period });
  }
  return found.flatMap(({ members }): Employment<T>[] =>
    members.some((member) => jobOf(member)?.client !== undefined)
      ? [{ members, forClients: true }]
      : members.map((member) => ({ members: [member], forClients: false })),
  );
}

/** From the earliest start to the latest end, as the profile writes them. */
export function spanOf(members: Item[]): Pick<Job, "start" | "end" | "current"> {
  const dated = members.flatMap((member) => {
    const job = jobOf(member);
    const period = job && periodOf(job, SOMEDAY);
    return job && period ? [{ job, period }] : [];
  });
  const [first] = dated;
  if (first === undefined) return {};
  const earliest = dated.reduce((a, b) => (b.period.start < a.period.start ? b : a), first);
  const latest = dated.reduce((a, b) => (b.period.end > a.period.end ? b : a), first);
  const current = dated.some(({ job }) => job.current);
  return {
    ...(earliest.job.start !== undefined && { start: earliest.job.start }),
    ...(current ? { current } : latest.job.end !== undefined && { end: latest.job.end }),
  };
}

function jobOf({ entry: { details } }: Item): Job | undefined {
  return details.kind === "job" ? details : undefined;
}

function sameJob(a: Job | undefined, b: Job): boolean {
  if (a?.employer === undefined || b.employer === undefined) return false;
  const same = (one = "", other = "") => plain(one) === plain(other);
  return same(a.title, b.title) && same(a.employer, b.employer) && same(a.location, b.location);
}

import type { Application, ApplicationStatus } from "@cv/protocol";

/**
 * The application after the user says where it stands now. The day they applied
 * is set by "applied", kept through what follows, and forgotten when the job
 * goes back to only being saved.
 */
export function moveApplication(
  current: Application | undefined,
  status: ApplicationStatus,
  today: string,
): Application {
  if (current?.status === status) return current;
  const appliedOn = status === "applied" ? today : current?.appliedOn;
  return {
    status,
    since: today,
    ...(status !== "saved" && appliedOn !== undefined && { appliedOn }),
  };
}

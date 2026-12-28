/** The kinds of CV. To add one, add its name to `CvLayout` and its row here. */
import type { CvLayout, EntryKind } from "@cv/protocol";

export interface LayoutRules {
  /**
   * The sections in order. Every kind is listed, so nothing can go missing,
   * except `about`, which the summary speaks for.
   */
  sections: readonly Exclude<EntryKind, "about">[];
  /** Fewer pages than the country allows, if this kind of CV is always short. */
  maxPages?: number;
  /** Lists everything in full, however long it gets. */
  complete?: true;
  /** Contact details under each other with their names, or together on one line. */
  contact: "line" | "list";
}

export const CV_LAYOUTS: Record<CvLayout, LayoutRules> = {
  classic: {
    sections: ["job", "education", "project", "certification", "publication", "skill", "language"],
    contact: "line",
  },
  hybrid: {
    sections: ["skill", "job", "project", "education", "certification", "publication", "language"],
    contact: "line",
  },
  student: {
    sections: ["education", "project", "job", "certification", "publication", "skill", "language"],
    contact: "line",
  },
  technical: {
    sections: ["skill", "job", "project", "education", "certification", "publication", "language"],
    maxPages: 1,
    contact: "line",
  },
  academic: {
    sections: ["education", "job", "publication", "project", "certification", "skill", "language"],
    complete: true,
    contact: "line",
  },
  europass: {
    sections: ["job", "education", "language", "skill", "project", "certification", "publication"],
    contact: "list",
  },
};

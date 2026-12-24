"use client";

import { api } from "@cv/backend/api";
import type { EntryKind } from "@cv/protocol";
import { useMutation } from "convex/react";
import { useState } from "react";
import { EntryForm } from "./EntryForm";

export function NewEntryForm({ kind, onClose }: { kind: EntryKind; onClose: () => void }) {
  const addEntry = useMutation(api.profile.addEntry);
  // One id for as long as the form is open, so saving twice adds one entry.
  const [requestId] = useState(() => crypto.randomUUID());
  return (
    <EntryForm
      kind={kind}
      draft={null}
      onSave={(draft) => addEntry({ requestId, draft })}
      onClose={onClose}
    />
  );
}

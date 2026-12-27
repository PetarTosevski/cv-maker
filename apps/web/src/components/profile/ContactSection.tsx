"use client";

import type { ContactDraft } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Sheet } from "@/components/Sheet";
import { ContactForm } from "./ContactForm";
import { ContactText } from "./ContactText";
import { PhotoField } from "./PhotoField";

export function ContactSection({
  contact,
  accountEmail,
}: {
  contact: ContactDraft | null;
  accountEmail: string | null;
}) {
  const t = useTranslations("Profile");
  const [editing, setEditing] = useState(false);
  const label = contact === null ? t("add") : t("edit");

  return (
    <Sheet
      id="contact"
      title={t("contact")}
      action={
        !editing && (
          <Button aria-label={`${label}: ${t("contact")}`} onClick={() => setEditing(true)}>
            {label}
          </Button>
        )
      }
    >
      {editing ? (
        <ContactForm
          values={contact ?? (accountEmail === null ? {} : { email: accountEmail })}
          onClose={() => setEditing(false)}
        />
      ) : contact === null ? (
        <p className="py-2 text-ink-quiet">{t("noContact")}</p>
      ) : (
        <ContactText contact={contact} />
      )}
      <PhotoField />
    </Sheet>
  );
}

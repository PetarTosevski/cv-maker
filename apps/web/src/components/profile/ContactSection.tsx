"use client";

import type { ContactDraft } from "@cv/protocol";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { TextButton } from "@/components/TextButton";
import { ContactForm } from "./ContactForm";
import { ContactText } from "./ContactText";
import { PhotoField } from "./PhotoField";
import { Section } from "./Section";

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
    <Section
      title={t("contact")}
      action={
        !editing && (
          <TextButton aria-label={`${label}: ${t("contact")}`} onClick={() => setEditing(true)}>
            {label}
          </TextButton>
        )
      }
    >
      {editing ? (
        <ContactForm
          values={contact ?? (accountEmail === null ? {} : { email: accountEmail })}
          onClose={() => setEditing(false)}
        />
      ) : contact === null ? (
        <p className="py-2 text-muted">{t("noContact")}</p>
      ) : (
        <ContactText contact={contact} />
      )}
      <PhotoField />
    </Section>
  );
}

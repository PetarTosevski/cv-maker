import { notFound } from "next/navigation";

/** Catches unknown addresses, so that "not found" is shown in the visitor's language. */
export default function UnknownPage() {
  notFound();
}

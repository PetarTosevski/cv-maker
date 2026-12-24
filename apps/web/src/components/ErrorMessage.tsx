/** Announced by screen readers as soon as it appears. */
export function ErrorMessage({ text }: { text: string | null }) {
  return <div role="alert">{text !== null && <p className="mt-3 text-danger">{text}</p>}</div>;
}

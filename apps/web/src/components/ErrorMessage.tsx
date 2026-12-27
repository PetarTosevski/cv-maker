import { Icon } from "./Icon";

/** Announced by screen readers as soon as it appears. */
export function ErrorMessage({ text }: { text: string | null }) {
  return (
    <div role="alert">
      {text !== null && (
        <p className="mt-3 flex max-w-prose gap-2 font-semibold text-problem">
          <Icon name="warning" className="mt-0.5" />
          <span>{text}</span>
        </p>
      )}
    </div>
  );
}

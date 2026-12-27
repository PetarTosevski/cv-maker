import { useId, type ComponentProps } from "react";
import { Icon } from "./Icon";

const BOX =
  "mt-2 min-h-11 w-full rounded border border-field bg-paper px-3 aria-invalid:border-2 aria-invalid:border-problem disabled:bg-panel";

interface Labelled {
  label: string;
  hint?: string | undefined;
  problem?: string | undefined;
}

/** A labelled input. Its hint and problem are read out together with the label. */
export function TextField({ label, hint, problem, ...input }: Labelled & ComponentProps<"input">) {
  const { id, described, notes } = useNotes(hint, problem);
  return (
    <div className="mt-5">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <input id={id} className={BOX} {...described} {...input} />
      {notes}
    </div>
  );
}

export function TextArea({
  label,
  hint,
  problem,
  ...input
}: Labelled & ComponentProps<"textarea">) {
  const { id, described, notes } = useNotes(hint, problem);
  return (
    <div className="mt-5">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <textarea id={id} className={`${BOX} py-2`} {...described} {...input} />
      {notes}
    </div>
  );
}

function useNotes(hint: string | undefined, problem: string | undefined) {
  const id = useId();
  const text = problem ?? hint;
  return {
    id,
    described: {
      "aria-invalid": problem !== undefined,
      "aria-describedby": text === undefined ? undefined : `${id}-note`,
    },
    notes: text !== undefined && (
      <p
        id={`${id}-note`}
        className={`mt-1 flex gap-2 text-sm ${problem ? "font-semibold text-problem" : "text-ink-quiet"}`}
      >
        {problem && <Icon name="warning" />}
        {text}
      </p>
    ),
  };
}

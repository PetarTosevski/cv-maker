import { useId, type ComponentProps } from "react";

const BOX = "mt-2 min-h-11 w-full rounded border border-field bg-white px-3";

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
      <label htmlFor={id} className="block font-medium">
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
      <label htmlFor={id} className="block font-medium">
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
      <p id={`${id}-note`} className={`mt-1 text-sm ${problem ? "text-danger" : "text-muted"}`}>
        {text}
      </p>
    ),
  };
}

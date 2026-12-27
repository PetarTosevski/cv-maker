import { useId } from "react";

/** One of several, each with a line that says when to pick it. */
export function RadioChoice<T extends string>({
  title,
  value,
  options,
  busy = false,
  onChoose,
}: {
  title: string;
  value: T;
  options: { value: T; label: string; hint: string }[];
  busy?: boolean;
  onChoose: (value: T) => void;
}) {
  const id = useId();
  return (
    <fieldset disabled={busy}>
      <legend className="font-serif text-xl font-semibold">{title}</legend>
      {options.map((option) => (
        <div key={option.value} className="mt-2">
          <label className="flex min-h-9 cursor-pointer items-center gap-3 font-semibold">
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={option.value === value}
              aria-describedby={`${id}-${option.value}`}
              onChange={() => onChoose(option.value)}
              className="size-6 shrink-0 accent-pencil"
            />
            {option.label}
          </label>
          <p id={`${id}-${option.value}`} className="ml-9 text-sm text-ink-quiet">
            {option.hint}
          </p>
        </div>
      ))}
    </fieldset>
  );
}

import { useId, type ReactNode } from "react";

/** A setting that takes effect as soon as it is chosen. */
export function ChoiceField<T extends string>({
  label,
  hint,
  value,
  options,
  busy,
  onChoose,
  children,
}: {
  label: string;
  hint: string;
  value: T;
  options: { value: T; label: string }[];
  busy: boolean;
  onChoose: (value: T) => void;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="mt-8">
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={busy}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const chosen = options.find((option) => option.value === event.target.value);
          if (chosen) onChoose(chosen.value);
        }}
        className="mt-2 min-h-11 max-w-full rounded border border-field bg-white px-3"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <p id={`${id}-hint`} className="mt-1 max-w-prose text-sm text-muted">
        {hint}
      </p>
      {children}
    </div>
  );
}

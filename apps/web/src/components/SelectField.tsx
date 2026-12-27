import { useId, type ReactNode } from "react";

/** A labelled choice from a short list. */
export function SelectField({
  label,
  name,
  defaultValue,
  children,
}: {
  label: string;
  name: string;
  defaultValue: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="mt-5">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue}
        className="mt-2 min-h-11 rounded border border-field bg-paper px-3"
      >
        {children}
      </select>
    </div>
  );
}

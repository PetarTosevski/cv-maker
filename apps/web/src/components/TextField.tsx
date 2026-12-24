import { useId, type ComponentProps } from "react";

export function TextField({ label, ...input }: { label: string } & ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="mt-6">
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <input
        id={id}
        className="mt-2 min-h-11 w-full rounded border border-field bg-white px-3"
        {...input}
      />
    </div>
  );
}

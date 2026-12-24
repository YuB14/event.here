import { useId, type ComponentProps } from "react";

const control =
  "min-h-12 w-full rounded-control border border-control bg-surface px-3 text-base disabled:bg-sunken disabled:text-muted aria-invalid:border-danger";

type FieldProps = ComponentProps<"input"> & { label: string; hint?: string; errors?: string[] };

export function Field({ label, hint, errors, ...props }: FieldProps) {
  const id = useId();
  const note = errors?.[0] ?? hint;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input
        id={id}
        className={control}
        aria-invalid={errors ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        {...props}
      />
      {note && (
        <p id={`${id}-note`} className={`text-sm ${errors ? "font-medium text-danger" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export function RoleSelect({ defaultValue }: { defaultValue: "CUSTOMER" | "ADMIN" }) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-semibold">
        Peran
      </label>
      <select id={id} name="role" defaultValue={defaultValue} className={control}>
        <option value="CUSTOMER">Customer</option>
        <option value="ADMIN">Admin</option>
      </select>
    </div>
  );
}

export function FormMessage({ error, success }: { error?: string | null; success?: string | null }) {
  return (
    <div aria-live="polite" className="empty:-mt-5">
      {error && <p className="font-medium text-danger">{error}</p>}
      {!error && success && <p className="font-medium">{success}</p>}
    </div>
  );
}

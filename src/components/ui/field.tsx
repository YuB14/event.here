import { useId, type ComponentProps, type ReactNode } from "react";
import { SelectBox } from "./select-box";

const control =
  "min-h-12 w-full rounded-control border border-control bg-surface px-3 text-base transition-[border-color,box-shadow] duration-150 focus:border-accent focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_25%,transparent)] focus:outline-none disabled:bg-sunken disabled:text-muted aria-invalid:border-danger";

type Common = { label: string; hint?: string; errors?: string[] };
type ControlProps = {
  id: string;
  className: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
};

/** Label di atas, pesan kesalahan di bawah, dan keduanya terhubung untuk pembaca layar. */
function Frame({ label, hint, errors, children }: Common & { children: (props: ControlProps) => ReactNode }) {
  const id = useId();
  const note = errors?.[0] ?? hint;
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children({
        id,
        className: control,
        "aria-invalid": errors ? true : undefined,
        "aria-describedby": note ? `${id}-note` : undefined,
      })}
      {note && (
        <p id={`${id}-note`} className={`text-sm ${errors ? "font-medium text-danger" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export function Field({ label, hint, errors, ...props }: Common & ComponentProps<"input">) {
  return (
    <Frame label={label} hint={hint} errors={errors}>
      {(control) => <input {...control} {...props} />}
    </Frame>
  );
}

export function TextArea({ label, hint, errors, ...props }: Common & ComponentProps<"textarea">) {
  return (
    <Frame label={label} hint={hint} errors={errors}>
      {(control) => <textarea {...control} {...props} className={`${control.className} py-2.5`} />}
    </Frame>
  );
}

export function Select({ label, hint, errors, ...props }: Common & ComponentProps<"select">) {
  return (
    <Frame label={label} hint={hint} errors={errors}>
      {(control) => <SelectBox {...control} {...props} />}
    </Frame>
  );
}

export function RoleSelect({ defaultValue }: { defaultValue: "CUSTOMER" | "ADMIN" }) {
  return (
    <Select label="Peran" name="role" defaultValue={defaultValue}>
      <option value="CUSTOMER">Customer</option>
      <option value="ADMIN">Admin</option>
    </Select>
  );
}

export function FormMessage({ error, success }: { error?: string | null; success?: string | null }) {
  return (
    <div aria-live="polite" className="empty:-mt-5">
      {error && <p className="font-medium text-danger">{error}</p>}
      {!error && success && <p className="font-medium text-success">{success}</p>}
    </div>
  );
}

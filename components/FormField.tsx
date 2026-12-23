/** Decorative: each input also carries `required`, which screen readers announce. */
export function Required() {
  return (
    <span aria-hidden="true" className="text-bad">
      *
    </span>
  );
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[13px] font-medium text-ink">
        {label} <Required /> <span className="font-normal text-muted">· {hint}</span>
      </label>
      {children}
      <FieldError id={id} message={error} />
    </div>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={`${id}-error`} role="alert" className="m-0 mt-1 text-[12.5px] text-bad">
      {message}
    </p>
  ) : null;
}

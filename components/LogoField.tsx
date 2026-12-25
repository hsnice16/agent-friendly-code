import { LOGO_MAX_BYTES, LOGO_TYPES } from "@/lib/sponsors/config";
import { LOGO_MAX_SIDE } from "@/lib/sponsors/validate";
import { Field } from "./FormField";

type Props = {
  id: string;
  fileName?: string;
  error?: string;
  invalid: Record<string, unknown>;
  onPick: (file: File | null) => void;
};

export function LogoField({ id, fileName, error, invalid, onPick }: Props) {
  return (
    <Field
      id={id}
      label="Logo"
      hint={`PNG, JPG or WebP, under ${LOGO_MAX_BYTES / 1024} KB and ${LOGO_MAX_SIDE} px a side; square works best`}
      error={error}
    >
      {/* Styled as a field: the browser's own file button can't be made to match the other inputs. */}
      <div className="field relative flex w-full items-center gap-3 focus-within:border-accent">
        <input
          id={id}
          type="file"
          required
          accept={LOGO_TYPES.join(",")}
          onChange={(e) => onPick(e.target.files?.[0] ?? null)}
          className="absolute inset-0 cursor-pointer opacity-0"
          {...invalid}
        />
        {/* btn-sm is position: relative, which would stack it above the input and swallow the click. */}
        <span aria-hidden="true" className="btn-secondary btn-sm pointer-events-none shrink-0">
          Choose file
        </span>
        <span
          aria-hidden="true"
          className={`pointer-events-none truncate text-[14px] ${fileName ? "text-ink" : "text-muted"}`}
        >
          {fileName ?? "No file chosen"}
        </span>
      </div>
    </Field>
  );
}

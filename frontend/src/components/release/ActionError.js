import { FieldError } from "@/components/create/Field";

// A friendly error with a hint. Never a raw error, never red.
export default function ActionError({ error }) {
  if (!error) return null;
  return (
    <div role="alert" className="rounded-2xl bg-white px-4 py-3 text-ink">
      <FieldError message={error.message} />
      {error.hint && <p className="mt-1 pl-7 text-sm text-ink/75">{error.hint}</p>}
    </div>
  );
}

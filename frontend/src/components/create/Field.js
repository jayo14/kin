import InfoIcon from "@/components/icons/InfoIcon";

// Form building blocks. Every field has a real <label>, and its error is
// linked with aria-describedby so screen readers read it out.
// Errors are friendly ink text with a blue icon, never red.

export function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 flex items-start gap-2 text-sm font-semibold text-ink">
      <InfoIcon size={18} className="mt-px shrink-0 text-blue" />
      {message}
    </p>
  );
}

function describedBy(id, error, hint) {
  const ids = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

export function TextField({ id, label, value, onChange, error, hint, mono = false, className = "", ...rest }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`field ${mono ? "font-mono text-[0.95rem]" : ""}`}
        {...rest}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink/70">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export function SelectField({ id, label, value, onChange, options, error, placeholder = "Choose one", className = "" }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error)}
        className="field field-select"
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

// The big heading at the top of each step. It takes focus when the step
// changes, so screen reader users hear the new question.
export function StepHeading({ ref, children }) {
  return (
    <h1 ref={ref} tabIndex={-1} className="headline text-[clamp(2rem,7vw,2.75rem)] outline-none">
      {children}
    </h1>
  );
}

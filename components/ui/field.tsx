export function Field({
  label,
  name,
  type = "text",
  required = true,
  minLength,
  autoComplete,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="block text-sm text-muted mb-1.5">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        className="w-full border border-border bg-surface-raised px-4 py-3 text-foreground placeholder:text-muted focus:border-purple focus:outline-none focus:ring-0"
      />
    </label>
  );
}

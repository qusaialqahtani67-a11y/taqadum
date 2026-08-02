import Link from "next/link";

export function TrackCard({
  href,
  title,
  description,
  cta,
  accent,
  disabled,
}: {
  href: string;
  title: string;
  description: string;
  cta: string;
  accent: "purple" | "teal" | "muted";
  disabled?: boolean;
}) {
  const accentClass =
    accent === "purple" ? "text-purple-soft" : accent === "teal" ? "text-teal-soft" : "text-muted";

  const content = (
    <div className="h-full rounded-2xl border border-border bg-surface p-6 flex flex-col gap-3 transition-colors hover:border-purple-soft/60">
      <span
        className={`inline-block h-2.5 w-2.5 rounded-sm rotate-45 ${
          accent === "purple" ? "bg-purple" : accent === "teal" ? "bg-teal" : "bg-border"
        }`}
        aria-hidden
      />
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-sm text-muted flex-1">{description}</p>
      <span className={`text-sm font-medium ${accentClass}`}>{cta} →</span>
    </div>
  );

  if (disabled) {
    return (
      <div aria-disabled className="opacity-60 cursor-not-allowed">
        {content}
      </div>
    );
  }

  return <Link href={href}>{content}</Link>;
}

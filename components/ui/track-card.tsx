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
    accent === "purple"
      ? "[--card-accent:var(--blue)]"
      : accent === "teal"
        ? "[--card-accent:var(--green)]"
        : "[--card-accent:var(--muted)]";

  const ctaClass =
    accent === "purple"
      ? "bg-purple text-foreground"
      : accent === "teal"
        ? "bg-teal text-white"
        : "bg-foreground text-background";

  const content = (
    <div className={`signal-card ${accentClass} flex h-full flex-col p-6 sm:p-8`}>
      <div className="mb-8 flex items-center justify-between gap-4">
        <span className="signal-eyebrow">{"//"} {title}</span>
        <span className="h-2 w-2 bg-[var(--card-accent)]" aria-hidden />
      </div>
      <h2 className="max-w-[16ch] text-[clamp(1.75rem,3vw,2.25rem)] font-bold leading-none tracking-[-0.025em]">
        {title}
      </h2>
      <p className="mt-5 max-w-[50ch] flex-1 text-sm leading-6 text-muted">{description}</p>
      <span
        className={`mt-8 inline-flex w-fit items-center rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] ${ctaClass}`}
      >
        {cta} →
      </span>
    </div>
  );

  if (disabled) {
    return (
      <div aria-disabled className="cursor-not-allowed opacity-65">
        {content}
      </div>
    );
  }

  return (
    <Link href={href} className="group block h-full">
      {content}
    </Link>
  );
}

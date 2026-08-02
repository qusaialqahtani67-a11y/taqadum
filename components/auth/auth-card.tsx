export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="signal-shell py-16 sm:py-24">
      <div className="mx-auto max-w-lg border border-border bg-surface-raised p-7 sm:p-10">
        <div className="mb-7 h-0.5 w-12 bg-purple" aria-hidden />
        <h1 className="mb-8 text-[clamp(2rem,5vw,3rem)] font-bold uppercase leading-[0.95] tracking-[-0.035em]">
          {title}
        </h1>
        {children}
      </div>
    </div>
  );
}

export function FormMessage({ text, tone = "error" }: { text?: string; tone?: "error" | "success" }) {
  if (!text) return null;
  return (
    <p
      role="alert"
      className={`mb-5 border px-4 py-3 text-sm ${
        tone === "error"
          ? "border-danger/30 bg-danger/8 text-danger"
          : "border-success/30 bg-success/8 text-success"
      }`}
    >
      {text}
    </p>
  );
}

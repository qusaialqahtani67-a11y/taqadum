export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-16">
      <div className="rounded-2xl border border-border bg-surface p-8">
        <h1 className="text-2xl font-bold mb-6">{title}</h1>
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
      className={`mb-4 rounded-lg px-4 py-2.5 text-sm ${
        tone === "error" ? "bg-danger/10 text-danger" : "bg-success/10 text-success"
      }`}
    >
      {text}
    </p>
  );
}

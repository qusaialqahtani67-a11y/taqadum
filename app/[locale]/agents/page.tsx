import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import { listAgentDefinitions } from "@/lib/agents/registry";

export default async function AgentCatalogPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!hasLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;
  const dict = await getDictionary(locale);
  const agents = listAgentDefinitions();

  return (
    <main className="signal-shell py-16 sm:py-24">
      <header className="mb-12 max-w-4xl border-b border-border pb-10">
        <span className="signal-eyebrow">TAQADUM // AI</span>
        <h1 className="signal-section-title mt-5">{t(dict, "agents.catalogTitle")}</h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-muted">
          {t(dict, "agents.catalogBody")}
        </p>
      </header>

      <section className="signal-grid grid sm:grid-cols-2 lg:grid-cols-3">
        {agents.map((agent, index) => (
          <article
            key={agent.id}
            className="signal-card flex min-h-[19rem] flex-col p-6 sm:p-8"
            style={{ borderTopColor: index % 2 === 0 ? "var(--blue)" : "var(--green)" }}
          >
            <span className="signal-eyebrow">
              {agent.exam} {"//"} {agent.languages.join(" + ").toUpperCase()}
            </span>
            <h2 className="mt-8 text-3xl font-bold leading-tight">
              {agent.displayName[locale]}
            </h2>
            <div className="mt-auto pt-10">
              <Link
                href={`/${locale}/agents/${agent.id}`}
                className="signal-button-secondary inline-flex"
              >
                {t(dict, "agents.openAgent")} <span aria-hidden>→</span>
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section className="signal-dark-grid mt-12 p-7 text-background sm:p-10">
        <span className="signal-eyebrow text-background/60">{"//"} {t(dict, "agents.dataPolicy")}</span>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-background/80">
          {t(dict, "agents.dataPolicyBody")}
        </p>
      </section>
    </main>
  );
}

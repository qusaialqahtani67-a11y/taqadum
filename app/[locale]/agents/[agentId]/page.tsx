import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { t } from "@/lib/i18n/t";
import {
  deriveAgentNamespaces,
  getAgentDefinition,
  isAgentId,
} from "@/lib/agents/registry";
import { requireActiveSubscription } from "@/lib/auth/guards";

export default async function StudyAgentPage({
  params,
}: {
  params: Promise<{ locale: string; agentId: string }>;
}) {
  const { locale: rawLocale, agentId: rawAgentId } = await params;
  if (!hasLocale(rawLocale) || !isAgentId(rawAgentId)) notFound();
  const locale = rawLocale as Locale;
  const dict = await getDictionary(locale);

  await requireActiveSubscription(locale);

  const agent = getAgentDefinition(rawAgentId);
  const namespaces = deriveAgentNamespaces(rawAgentId);

  return (
    <main className="signal-shell py-16 sm:py-24">
      <header className="max-w-4xl border-b border-border pb-10">
        <span className="signal-eyebrow">
          {agent.exam} {"//"} {agent.subject.replaceAll("_", " ")}
        </span>
        <h1 className="signal-section-title mt-5">{agent.displayName[locale]}</h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-muted">
          {t(dict, "agents.agentBody")}
        </p>
      </header>

      <div className="mt-10 grid gap-0 border border-border lg:grid-cols-2">
        <section className="border-b border-border bg-surface-raised p-7 lg:border-b-0 lg:border-e">
          <span className="signal-eyebrow">{"//"} {t(dict, "agents.languages")}</span>
          <div className="mt-6 flex flex-wrap gap-2">
            {agent.languages.map((language) => (
              <span key={language} className="rounded-full border border-border px-4 py-2 text-xs font-bold uppercase">
                {language === "ar" ? "العربية" : "English"}
              </span>
            ))}
          </div>
          <div className="mt-8 space-y-2 text-xs text-muted">
            {namespaces.map((namespace) => (
              <code key={namespace} className="block border-s-2 border-purple ps-3">
                {namespace}
              </code>
            ))}
          </div>
        </section>

        <section className="bg-foreground p-7 text-background">
          <span className="signal-eyebrow text-background/60">{"//"} {t(dict, "agents.providerStatus")}</span>
          <p className="mt-6 leading-7 text-background/80">
            {t(dict, "agents.providerNotConfigured")}
          </p>
        </section>
      </div>

      <Link href={`/${locale}/agents`} className="signal-button-secondary mt-8 inline-flex">
        <span aria-hidden>←</span> {t(dict, "agents.backCatalog")}
      </Link>
    </main>
  );
}

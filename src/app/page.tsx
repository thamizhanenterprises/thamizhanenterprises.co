import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail, MapPin, Cpu, Route, Activity } from "lucide-react";
import { Github } from "@/components/ui/GithubIcon";
import { Navbar } from "@/components/site/Navbar";
import { StarField } from "@/components/site/StarField";
import { RailMap } from "@/components/site/RailMap";
import { RevealObserver } from "@/components/site/Reveal";
import { ContactForm } from "@/components/site/ContactForm";
import { LogoMark } from "@/components/ui/Logo";
import { pipeline, projects, site, stats, team, type Project } from "@/content/site";

const accent: Record<Project["accent"], { text: string; ring: string; bg: string; icon: typeof Cpu }> = {
  signal: { text: "text-white group-hover:text-series-1", ring: "hover:border-series-1/50", bg: "bg-white/[0.06] group-hover:bg-series-1/12", icon: Cpu },
  go: { text: "text-white group-hover:text-series-3", ring: "hover:border-series-3/50", bg: "bg-white/[0.06] group-hover:bg-series-3/12", icon: Route },
  amber: { text: "text-white group-hover:text-series-2", ring: "hover:border-series-2/50", bg: "bg-white/[0.06] group-hover:bg-series-2/12", icon: Activity },
};

export default function Home() {
  return (
    <>
      <noscript>
        <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <Navbar />
      <RevealObserver />

      <main>
        {/* ---------------- Hero ---------------- */}
        <section className="relative isolate overflow-hidden pt-28 pb-20 sm:pt-36 sm:pb-28">
          <StarField />
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_70%_30%,color-mix(in_oklab,var(--series-1)_13%,transparent),transparent_70%)]" />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-ink-950" />

          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-3 py-1 text-xs font-semibold tracking-[0.18em] text-ink-100 uppercase">
                <span className="size-1.5 animate-pulse-dot rounded-full bg-go" />
                Control system online<span className="hidden sm:inline"> · {site.location}</span>
              </p>
              <h1
                className="animate-rise mt-6 font-display text-[2.4rem] leading-[1.02] font-bold sm:text-6xl lg:text-[3.6rem] xl:text-[4.25rem]"
                style={{ animationDelay: "80ms" }}
              >
                <span className="text-glow text-white">Railway intelligence,</span>
                <br />
                <span className="text-outline">engineered&nbsp;in Tamil&nbsp;Nadu.</span>
              </h1>
              <p className="animate-rise mt-6 max-w-xl text-base leading-relaxed text-ink-300 sm:text-lg" style={{ animationDelay: "160ms" }}>
                {site.name} builds the data, routing and optimisation tools that help trains run on time — from
                mapping every station to planning maintenance around live traffic.
              </p>
              <div className="animate-rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
                <a
                  href="#work"
                  className="group inline-flex items-center gap-2 rounded-xl bg-signal px-5 py-3 text-sm font-semibold text-ink-950 btn-glow transition hover:bg-signal-soft"
                >
                  See our work
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </a>
                <Link
                  href="/portal"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-ink-100 transition hover:border-white/25 hover:bg-white/[0.06]"
                >
                  Enter team portal
                </Link>
              </div>
            </div>

            <div className="animate-rise relative" style={{ animationDelay: "200ms" }}>
              <div className="panel relative overflow-hidden p-4 sm:p-6">
                <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-ink-400">
                  <span>NETWORK · TN-SOUTH</span>
                  <span className="flex items-center gap-1.5 text-white">
                    <span className="size-1.5 animate-pulse-dot rounded-full bg-go" /> LIVE SIM
                  </span>
                </div>
                <RailMap />
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- Stats ---------------- */}
        <section aria-label="Highlights" className="border-y border-white/[0.06] bg-ink-900/40">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-px px-5 lg:grid-cols-4">
            {stats.map((s, i) => (
              <div key={s.label} data-reveal style={{ "--reveal-delay": `${i * 70}ms` } as React.CSSProperties} className="py-8 pr-4">
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-display text-2xl font-bold text-white sm:text-3xl">{s.value}</dd>
                <dd className="mt-1.5 text-xs leading-snug text-ink-400 sm:text-sm">{s.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ---------------- Work ---------------- */}
        <section id="work" className="scroll-mt-20 py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHeading kicker="What we build" title="Three systems, one railway brain." />
            <div className="mt-14 grid gap-5 lg:grid-cols-3">
              {projects.map((p, i) => {
                const a = accent[p.accent];
                const Icon = a.icon;
                return (
                  <article
                    key={p.title}
                    data-reveal
                    style={{ "--reveal-delay": `${i * 90}ms` } as React.CSSProperties}
                    className={`group panel flex flex-col p-6 transition-all duration-300 hover:-translate-y-1 ${a.ring}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`grid size-11 place-items-center rounded-xl transition-colors ${a.bg}`}>
                        <Icon className={`size-5 transition-colors ${a.text}`} />
                      </span>
                      <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[10px] tracking-wider text-ink-300 uppercase">
                        {p.status}
                      </span>
                    </div>
                    <p className={`mt-6 text-xs font-semibold tracking-[0.2em] uppercase text-ink-400`}>{p.tag}</p>
                    <h3 className="mt-2 text-xl font-semibold text-white">{p.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-ink-300">{p.summary}</p>
                    <ul className="mt-6 space-y-2.5 border-t border-white/[0.06] pt-5">
                      {p.points.map((pt) => (
                        <li key={pt} className="flex gap-2.5 text-sm text-ink-300">
                          <span className={`mt-2 size-1 shrink-0 rounded-full ${a.text} bg-current`} />
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------------- How ---------------- */}
        <section id="how" className="bg-grid relative scroll-mt-20 border-y border-white/[0.06] py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHeading kicker="How it works" title="From raw tracks to decisions." />
            <ol className="relative mt-16 grid gap-10 md:grid-cols-4 md:gap-6">
              <div className="absolute top-5 right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-series-1/0 via-series-1/50 to-series-1/0 md:block" />
              {pipeline.map((p, i) => (
                <li key={p.step} data-reveal style={{ "--reveal-delay": `${i * 110}ms` } as React.CSSProperties} className="relative">
                  <span className="relative z-10 grid size-10 place-items-center rounded-full border border-series-1/50 bg-ink-950 font-mono text-xs text-series-1">
                    {p.step}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-300">{p.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------- Team ---------------- */}
        <section id="team" className="scroll-mt-20 py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHeading kicker="The crew" title="Small team. Big network." />
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {team.map((m, i) => (
                <div
                  key={m.name}
                  data-reveal
                  style={{ "--reveal-delay": `${i * 80}ms` } as React.CSSProperties}
                  className={`panel flex items-center gap-4 p-5 ${m.open ? "border-dashed" : ""}`}
                >
                  <span
                    className={`grid size-14 shrink-0 place-items-center rounded-2xl font-display text-lg font-bold ${
                      m.open ? "border border-dashed border-white/20 text-ink-400" : "bg-white text-black"
                    }`}
                  >
                    {m.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{m.name}</p>
                    <p className="text-sm text-ink-400">{m.role}</p>
                    {m.github && (
                      <a href={m.github} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-signal hover:underline">
                        <Github className="size-3" /> GitHub
                      </a>
                    )}
                    {m.open && (
                      <a href="#contact" className="mt-1 inline-flex items-center gap-1 text-xs text-signal hover:underline">
                        Get in touch <ArrowUpRight className="size-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- Contact ---------------- */}
        <section id="contact" className="relative scroll-mt-20 overflow-hidden border-t border-white/[0.06] py-24 sm:py-32">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_20%_80%,color-mix(in_oklab,var(--series-1)_13%,transparent),transparent_70%)]" />
          <div className="mx-auto grid max-w-6xl gap-12 px-5 lg:grid-cols-[1fr_1.2fr]">
            <div data-reveal>
              <p className="text-xs font-semibold tracking-[0.25em] text-ink-400 uppercase">Contact</p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">Let&apos;s move something.</h2>
              <p className="mt-4 max-w-md text-ink-300">
                Working on rail, transport data or optimisation? Want to join the team? Send us a note.
              </p>
              <ul className="mt-8 space-y-4 text-sm">
                <li>
                  <a href={`mailto:${site.email}`} className="flex items-center gap-3 text-ink-100 hover:text-signal">
                    <span className="grid size-9 place-items-center rounded-lg bg-white/5"><Mail className="size-4" /></span>
                    {site.email}
                  </a>
                </li>
                <li>
                  <a href={site.github} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-ink-100 hover:text-signal">
                    <span className="grid size-9 place-items-center rounded-lg bg-white/5"><Github className="size-4" /></span>
                    github.com/thamizhanenterprises
                  </a>
                </li>
                <li className="flex items-center gap-3 text-ink-300">
                  <span className="grid size-9 place-items-center rounded-lg bg-white/5"><MapPin className="size-4" /></span>
                  {site.location}
                </li>
              </ul>
            </div>
            <div data-reveal style={{ "--reveal-delay": "100ms" } as React.CSSProperties}>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-xs text-ink-400 sm:flex-row">
          <div className="flex items-center gap-2">
            <LogoMark className="h-5 w-auto opacity-80" />
            <span>© {site.name} · Built in Chennai</span>
          </div>
          <div className="flex gap-5">
            <a href="#work" className="hover:text-white">Work</a>
            <a href="#contact" className="hover:text-white">Contact</a>
            <Link href="/login" className="hover:text-white">Team sign in</Link>
          </div>
        </div>
      </footer>
    </>
  );
}

function SectionHeading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div data-reveal className="max-w-2xl">
      <p className="text-xs font-semibold tracking-[0.25em] text-ink-400 uppercase">{kicker}</p>
      <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
    </div>
  );
}

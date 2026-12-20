import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail, MapPin, Cpu, Route, Activity } from "lucide-react";
import { Github } from "@/components/ui/GithubIcon";
import { Navbar } from "@/components/site/Navbar";
import { StarField } from "@/components/site/StarField";
import { RailMap } from "@/components/site/RailMap";
import { RevealObserver } from "@/components/site/Reveal";
import { ContactForm } from "@/components/site/ContactForm";
import { LogoMark } from "@/components/ui/Logo";
import { HeroHeadline } from "@/components/fx/HeroHeadline";
import { NumberTicker } from "@/components/fx/NumberTicker";
import { DepartureBoard } from "@/components/fx/DepartureBoard";
import { SpotlightCard } from "@/components/fx/SpotlightCard";
import { PipelineSteps } from "@/components/fx/PipelineSteps";
import { PlannerVisual, PortalVisual, RouteVisual } from "@/components/fx/ProjectVisuals";
import { TeamAvatar } from "@/components/fx/TeamAvatar";
import { pipeline, projects, site, stats, team, type Project } from "@/content/site";

// Layout follows DESIGN.md (Vercel B&W duet + SpaceX uppercase display); colour = data only.

const projectStyle: Record<Project["visual"], { color: string; text: string; icon: typeof Cpu; span: string }> = {
  planner: { color: "var(--series-1)", text: "group-hover:text-series-1", icon: Cpu, span: "lg:col-span-2" },
  route: { color: "var(--series-3)", text: "group-hover:text-series-3", icon: Route, span: "" },
  portal: { color: "var(--series-2)", text: "group-hover:text-series-2", icon: Activity, span: "lg:col-span-3" },
};

const visuals = { planner: PlannerVisual, route: RouteVisual, portal: PortalVisual };

const pillPrimary =
  "group inline-flex h-12 items-center gap-2 rounded-full bg-signal px-6 text-sm font-semibold text-ink-950 btn-glow transition hover:bg-signal-soft";
const pillSecondary =
  "inline-flex h-12 items-center gap-2 rounded-full border border-white/15 px-6 text-sm font-semibold text-ink-100 transition hover:border-white/30 hover:bg-white/[0.05]";

export default function Home() {
  return (
    <>
      <noscript>
        <style>{`[data-reveal],[data-word]{opacity:1!important;transform:none!important;filter:none!important}`}</style>
      </noscript>
      <Navbar />
      <RevealObserver />

      <main>
        {/* ---------------- Hero ---------------- */}
        <section className="relative isolate overflow-hidden pt-28 pb-20 sm:pt-36 sm:pb-24">
          <StarField />
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_70%_30%,color-mix(in_oklab,var(--series-1)_13%,transparent),transparent_70%)]" />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-ink-950" />

          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-3 py-1 font-mono text-[11px] tracking-[0.18em] text-ink-300 uppercase">
                <span className="size-1.5 animate-pulse-dot rounded-full bg-go" />
                Control system online<span className="hidden sm:inline"> · {site.location}</span>
              </p>
              <HeroHeadline solid="Railway intelligence," outline="engineered in Tamil Nadu." />
              <p className="animate-rise mt-6 max-w-xl text-base leading-relaxed text-ink-300 sm:text-lg" style={{ animationDelay: "500ms" }}>
                {site.name} builds the data, routing and optimisation tools that help trains run on time — from
                mapping every station to planning maintenance around live traffic.
              </p>
              <div className="animate-rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: "600ms" }}>
                <a href="#work" className={pillPrimary}>
                  See our work
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </a>
                <Link href="/portal" className={pillSecondary}>
                  Enter team portal
                </Link>
              </div>
            </div>

            <div className="animate-rise relative" style={{ animationDelay: "250ms" }}>
              <div className="panel border-beam relative p-4 sm:p-6">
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

        {/* ---------------- Departures marquee ---------------- */}
        <DepartureBoard />

        {/* ---------------- Stats ---------------- */}
        <section aria-label="Highlights">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 px-5 lg:grid-cols-4">
            {stats.map((s, i) => (
              <div
                key={s.label}
                data-reveal
                style={{ "--reveal-delay": `${i * 70}ms` } as React.CSSProperties}
                className={`py-10 pr-4 ${i > 0 ? "lg:border-l lg:border-white/[0.07] lg:pl-8" : ""} ${i % 2 === 1 ? "border-l border-white/[0.07] pl-5 lg:pl-8" : ""}`}
              >
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-display text-3xl font-bold text-white sm:text-4xl">
                  <NumberTicker from={s.from} to={s.to} prefix={s.prefix} suffix={s.suffix} />
                </dd>
                <dd className="mt-2 text-xs leading-snug text-ink-400 sm:text-sm">{s.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ---------------- Work (bento) ---------------- */}
        <section id="work" className="scroll-mt-20 border-t border-white/[0.07] py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHeading kicker="What we build" title="Three systems, one railway brain." />
            <div className="mt-14 grid gap-5 lg:grid-cols-3">
              {projects.map((p, i) => {
                const st = projectStyle[p.visual];
                const Icon = st.icon;
                const Visual = visuals[p.visual];
                const wide = p.visual !== "route";
                return (
                  <SpotlightCard key={p.title} color={st.color} className={`panel ${st.span}`}>
                    <article
                      data-reveal
                      style={{ "--reveal-delay": `${i * 90}ms` } as React.CSSProperties}
                      className={`flex h-full flex-col p-6 sm:p-7 ${wide ? "lg:grid lg:grid-cols-[1fr_1.1fr] lg:gap-10" : ""}`}
                    >
                      <div className="flex flex-col">
                        <div className="flex items-center justify-between">
                          <span className="grid size-11 place-items-center rounded-lg border border-white/10 bg-white/[0.04]">
                            <Icon className={`size-5 text-white transition-colors ${st.text}`} />
                          </span>
                          <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[10px] tracking-wider text-ink-300 uppercase">
                            {p.status}
                          </span>
                        </div>
                        <p className="mt-6 font-mono text-[11px] tracking-[0.2em] text-ink-400 uppercase">{p.tag}</p>
                        <h3 className="mt-2 font-display text-xl font-bold text-white">{p.title}</h3>
                        <p className="mt-3 text-sm leading-relaxed text-ink-300">{p.summary}</p>
                        <ul className="mt-5 space-y-2">
                          {p.points.map((pt) => (
                            <li key={pt} className="flex gap-2.5 text-sm text-ink-300">
                              <span className="mt-2 size-1 shrink-0 rounded-full bg-ink-400" />
                              {pt}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className={wide ? "mt-2 lg:mt-0 lg:self-center" : "mt-auto pt-2"}>
                        <Visual />
                      </div>
                    </article>
                  </SpotlightCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------------- How it works: the page's one polarity-flipped dark band ---------------- */}
        <section id="how" className="dark bg-grid relative scroll-mt-20 border-y border-white/[0.07] bg-ink-950 py-24 text-ink-100 sm:py-32">
          <div className="absolute inset-0 -z-0 bg-[radial-gradient(40%_60%_at_15%_0%,color-mix(in_oklab,var(--series-1)_10%,transparent),transparent_70%)]" />
          <div className="relative mx-auto max-w-6xl px-5">
            <SectionHeading kicker="How it works" title="From raw tracks to decisions." />
            <PipelineSteps steps={pipeline} />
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
                  <TeamAvatar seed={m.open ? "open-seat-thamizhan" : m.name} muted={m.open} look={m.avatar} />
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{m.name}</p>
                    <p className="text-sm text-ink-400">{m.role}</p>
                    {m.github && (
                      <a href={m.github} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-ink-300 hover:text-white">
                        <Github className="size-3" /> GitHub
                      </a>
                    )}
                    {m.open && (
                      <a href="#contact" className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-ink-300 hover:text-white">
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
        <section id="contact" className="relative scroll-mt-20 overflow-hidden border-t border-white/[0.07] py-24 sm:py-32">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_20%_80%,color-mix(in_oklab,var(--series-1)_10%,transparent),transparent_70%)]" />
          <div className="mx-auto grid max-w-6xl gap-12 px-5 lg:grid-cols-[1fr_1.2fr]">
            <div data-reveal>
              <p className="font-mono text-[11px] tracking-[0.2em] text-ink-400 uppercase">Contact</p>
              <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Let&apos;s move something.</h2>
              <p className="mt-4 max-w-md text-ink-300">
                Working on rail, transport data or optimisation? Want to join the team? Send us a note.
              </p>
              <ul className="mt-8 space-y-4 text-sm">
                <li>
                  <a href={`mailto:${site.email}`} className="group flex items-center gap-3 text-ink-100">
                    <span className="grid size-9 place-items-center rounded-lg border border-white/10 transition group-hover:border-white/30"><Mail className="size-4" /></span>
                    <span className="underline-offset-4 group-hover:underline">{site.email}</span>
                  </a>
                </li>
                <li>
                  <a href={site.github} target="_blank" rel="noreferrer" className="group flex items-center gap-3 text-ink-100">
                    <span className="grid size-9 place-items-center rounded-lg border border-white/10 transition group-hover:border-white/30"><Github className="size-4" /></span>
                    <span className="underline-offset-4 group-hover:underline">github.com/thamizhanenterprises</span>
                  </a>
                </li>
                <li className="flex items-center gap-3 text-ink-300">
                  <span className="grid size-9 place-items-center rounded-lg border border-white/10"><MapPin className="size-4" /></span>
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

      <footer className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-xs text-ink-400 sm:flex-row">
          <div className="flex items-center gap-2">
            <LogoMark className="h-5 w-auto opacity-80" />
            <span>© {site.name} · Built in Chennai</span>
          </div>
          <div className="flex gap-5 font-mono text-[11px] uppercase tracking-wider">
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
      <p className="font-mono text-[11px] tracking-[0.2em] text-ink-400 uppercase">{kicker}</p>
      <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">{title}</h2>
    </div>
  );
}

import Link from "next/link";
import { site, socials, tools } from "@/lib/site";
import { ArrowIcon, socialIcons } from "@/components/icons";

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="bg-grid pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-accent/15 blur-3xl" />

        <div className="relative mx-auto max-w-5xl px-4 pt-20 pb-16 sm:px-6 sm:pt-28 sm:pb-24">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface/60 px-3 py-1 font-mono text-xs text-muted">
            <span className="size-1.5 rounded-full bg-accent" />
            Open source · Web &amp; Mobile
          </p>

          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
            Hi, I&apos;m {site.name.split(" ")[0]}.
          </h1>

          <p className="mt-4 flex flex-wrap gap-x-2 gap-y-1 font-mono text-[clamp(0.65rem,3vw,0.875rem)] text-muted sm:gap-x-3 sm:text-base">
            {site.roles.map((role, i) => (
              <span
                key={role}
                className="flex items-center gap-2 whitespace-nowrap sm:gap-3"
              >
                {i > 0 && <span className="text-line">/</span>}
                {role}
              </span>
            ))}
          </p>

          <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
            I build free, open source applications for the web and mobile. This
            site is my small corner of the internet, with a few handy tools
            along the way.
          </p>

          <div className="mt-8 flex flex-wrap gap-2 sm:gap-3">
            <a
              href="#tools"
              className="inline-flex h-10 items-center whitespace-nowrap rounded-lg bg-accent px-3 text-[13px] sm:px-4 sm:text-sm font-medium text-background transition-opacity hover:opacity-90"
            >
              Explore tools
            </a>
            {socials.slice(0, 2).map((social) => {
              const Icon = socialIcons[social.icon];
              return (
                <a
                  key={social.href}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-surface/60 px-3 text-[13px] transition-colors sm:gap-2 sm:px-4 sm:text-sm hover:border-muted/60"
                >
                  <Icon className="size-4" />
                  {social.label}
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <section id="tools" className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <SectionTitle eyebrow="01" title="Tools" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <article
              key={tool.slug}
              className="group relative flex flex-col rounded-xl border border-line bg-surface/60 p-5 transition-colors hover:border-muted/50"
            >
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-medium">
                  {tool.status === "live" ? (
                    <Link
                      href={`/tools/${tool.slug}`}
                      className="after:absolute after:inset-0 after:rounded-xl"
                    >
                      {tool.title}
                    </Link>
                  ) : (
                    tool.title
                  )}
                </h3>
                {tool.status === "soon" ? (
                  <span className="shrink-0 rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                    Soon
                  </span>
                ) : (
                  <ArrowIcon className="size-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
                )}
              </div>
              <p className="mt-2 text-sm leading-6 text-muted">
                {tool.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section id="about" className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <SectionTitle eyebrow="02" title="About" />
        <div className="mt-8 grid gap-6 text-muted sm:grid-cols-[2fr_1fr] sm:gap-10">
          <div className="space-y-4 leading-7">
            <p>
              Software engineer and graduate of Maltepe University, Software
              Engineering. I enjoy creating free, open source applications for
              web and mobile platforms.
            </p>
            <p>
              I work mostly with Java, Android, JavaScript and SQL / PL/SQL, and
              keep learning new things along the way.
            </p>
          </div>
          <ul className="space-y-2 font-mono text-sm">
            {["Java", "Android", "TypeScript", "React / Next.js", "SQL · PL/SQL"].map(
              (skill) => (
                <li key={skill} className="flex items-center gap-2">
                  <span className="size-1 rounded-full bg-accent" />
                  {skill}
                </li>
              ),
            )}
          </ul>
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-5xl px-4 pt-16 pb-24 sm:px-6">
        <SectionTitle eyebrow="03" title="Contact" />
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {socials.map((social) => {
            const Icon = socialIcons[social.icon];
            return (
              <a
                key={social.href}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-1 items-center justify-between rounded-xl border border-line bg-surface/60 p-4 transition-colors hover:border-muted/50"
              >
                <span className="flex items-center gap-3">
                  <Icon className="size-5 text-muted group-hover:text-accent" />
                  {social.label}
                </span>
                <ArrowIcon className="size-4 text-muted" />
              </a>
            );
          })}
        </div>
      </section>
    </>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="font-mono text-xs text-accent">{eyebrow}</span>
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
    </div>
  );
}

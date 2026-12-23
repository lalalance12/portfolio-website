import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import Capabilities from "@/components/Capabilities";
import Stats from "@/components/Stats";
import { site } from "@/data/site";
import { experience } from "@/data/experience";

function SubLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-2 mt-20 text-eyebrow font-medium uppercase tracking-widest text-muted">
      {children}
    </h3>
  );
}

export default function About() {
  return (
    <section id="about" className="scroll-mt-16 border-t border-hairline py-24 md:py-32">
      <SectionHeading index="01" label="About" />

      <Reveal selector="[data-reveal]" stagger={0.12}>
        <div className="grid gap-10 md:grid-cols-12 md:gap-16">
          <div data-reveal className="md:col-span-5">
            <p className="font-display text-title text-ink md:sticky md:top-28">
              {site.about.kicker}
            </p>
          </div>
          <div className="space-y-6 text-muted md:col-span-7">
            {site.about.paragraphs.map((paragraph) => (
              <p
                key={paragraph.slice(0, 32)}
                data-reveal
                className="leading-relaxed"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </Reveal>

      <Reveal>
        <Stats stats={site.stats} />
      </Reveal>

      <Reveal>
        <SubLabel>Capabilities</SubLabel>
        <Capabilities />
      </Reveal>

      <Reveal selector="[data-reveal]" stagger={0.1}>
        <SubLabel>Experience</SubLabel>
        <ol className="border-t border-hairline">
          {experience.map((entry) => (
            <li
              key={`${entry.org}-${entry.period}`}
              data-reveal
              className="grid gap-3 border-b border-hairline py-8 sm:grid-cols-12 sm:gap-8"
            >
              <div className="sm:col-span-4">
                <p
                  className={`flex items-center gap-2.5 text-sm tabular-nums ${
                    entry.current ? "font-medium text-ink" : "text-muted"
                  }`}
                >
                  {entry.current && (
                    <span
                      aria-hidden
                      className="size-2 shrink-0 rounded-full bg-accent-base"
                    />
                  )}
                  {entry.period}
                </p>
                {entry.orgNote && (
                  <p className="mt-1 text-sm text-muted">{entry.orgNote}</p>
                )}
              </div>
              <div className="sm:col-span-8">
                <h4 className="font-display text-title">
                  {entry.href ? (
                    <a
                      href={entry.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-accent"
                    >
                      {entry.org}{" "}
                      <span aria-hidden className="text-base text-muted">
                        ↗
                      </span>
                    </a>
                  ) : (
                    entry.org
                  )}
                </h4>
                <p className="mt-1 text-sm font-medium">{entry.role}</p>
                <p className="mt-3 leading-relaxed text-muted">{entry.summary}</p>
                {entry.highlights && entry.highlights.length > 0 && (
                  <ul className="mt-4 space-y-2 text-muted">
                    {entry.highlights.map((item) => (
                      <li key={item} className="flex gap-3 leading-relaxed">
                        <span
                          aria-hidden
                          className="mt-[0.8em] h-px w-3 shrink-0 bg-accent-base"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-4 text-sm text-muted">
                  {entry.stack.join(" · ")}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Reveal>
    </section>
  );
}

import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import Capabilities from "@/components/Capabilities";
import ExperienceTimeline from "@/components/ExperienceTimeline";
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
        <ExperienceTimeline entries={experience} />
      </Reveal>
    </section>
  );
}

"use client";

import { ScrollTrigger } from "@/lib/gsap";
import type { ExperienceEntry } from "@/data/experience";

// The newest jobs show in full. Older ones show only the role, company and
// dates until opened.
const FULL_ENTRIES = 4;

function Details({ entry }: { entry: ExperienceEntry }) {
  return (
    <>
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
      <p className="mt-4 text-sm text-muted">{entry.stack.join(" · ")}</p>
    </>
  );
}

function Period({ entry }: { entry: ExperienceEntry }) {
  return (
    <div className="sm:col-span-4">
      <p
        className={`text-sm leading-6 tabular-nums ${
          entry.current ? "font-medium text-ink" : "text-muted"
        }`}
      >
        {entry.period}
      </p>
      {entry.orgNote && <p className="mt-1 text-sm text-muted">{entry.orgNote}</p>}
    </div>
  );
}

function FullEntry({ entry }: { entry: ExperienceEntry }) {
  return (
    <div data-reveal className="grid gap-3 sm:grid-cols-12 sm:gap-8">
      <Period entry={entry} />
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
        <Details entry={entry} />
      </div>
    </div>
  );
}

function CollapsedEntry({ entry }: { entry: ExperienceEntry }) {
  return (
    // Opening an entry moves everything below it, so scroll animations need
    // their positions measured again.
    <details data-reveal className="group" onToggle={() => ScrollTrigger.refresh()}>
      <summary className="grid cursor-pointer list-none gap-3 sm:grid-cols-12 sm:gap-8 [&::-webkit-details-marker]:hidden">
        <Period entry={entry} />
        <div className="flex items-start justify-between gap-6 sm:col-span-8">
          <div>
            <h4 className="font-display text-title transition-colors group-hover:text-accent">
              {entry.org}
            </h4>
            <p className="mt-1 text-sm font-medium">{entry.role}</p>
          </div>
          <svg
            aria-hidden
            viewBox="0 0 16 16"
            className="mt-2 size-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m3.5 6 4.5 4.5L12.5 6" />
          </svg>
        </div>
      </summary>
      <div className="grid sm:grid-cols-12 sm:gap-8">
        <div className="sm:col-span-8 sm:col-start-5">
          <Details entry={entry} />
        </div>
      </div>
    </details>
  );
}

export default function ExperienceTimeline({
  entries,
}: {
  entries: ReadonlyArray<ExperienceEntry>;
}) {
  return (
    <ol className="mt-8">
      {entries.map((entry, index) => (
        <li
          key={`${entry.org}-${entry.period}`}
          className="group/item relative pb-12 pl-8 last:pb-0 sm:pl-10"
        >
          {/* Runs from this dot to the next one */}
          <span
            aria-hidden
            className="absolute bottom-[-0.75rem] left-[5px] top-3 w-px bg-muted/40 group-last/item:hidden"
          />
          <span
            aria-hidden
            className={`absolute left-0 top-[6.5px] size-[11px] rounded-full border-2 ${
              entry.current
                ? "border-accent-base bg-accent-base"
                : "border-muted bg-paper"
            }`}
          />
          {index < FULL_ENTRIES ? (
            <FullEntry entry={entry} />
          ) : (
            <CollapsedEntry entry={entry} />
          )}
        </li>
      ))}
    </ol>
  );
}

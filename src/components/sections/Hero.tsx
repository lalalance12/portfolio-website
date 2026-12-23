"use client";

import { useRef, useState } from "react";
import { FiArrowDown, FiMail, FiPause, FiPlay } from "react-icons/fi";
import AsciiKoi from "@/components/AsciiKoi";
import { site } from "@/data/site";
import { gsap, useGSAP } from "@/lib/gsap";

const opening = site.hero.headline.slice(0, -1);
const closing = site.hero.headline[site.hero.headline.length - 1];

// Clips a headline line for the load-in, with room left for descenders
const LINE_MASK = "-mb-[0.22em] block overflow-hidden px-[0.04em] pb-[0.22em]";

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const pondRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  useGSAP(
    () => {
      // Load-in: staggered line masks. The copy below only moves, it is never
      // hidden, so it counts as painted from the first frame.
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-hero-line]", {
        yPercent: 130, // clears the mask, including its room for descenders
        duration: 0.9,
        stagger: 0.12,
        delay: 0.1,
      }).from(
        "[data-hero-rise]",
        { y: 14, duration: 0.8, stagger: 0.08 },
        0
      );

      // The exit animates ONLY the two layers, never the same nodes as the
      // load timeline, so scrolling back to the top always restores them.
      // Pinning is desktop-only: on phones the hero can be taller than the
      // viewport, and pinning there feels stuck.
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "+=65%",
              pin: true,
              scrub: 0.5,
            },
          })
          .to(
            textRef.current,
            { yPercent: -10, opacity: 0, ease: "power1.in", duration: 0.65 },
            0
          )
          .to(pondRef.current, { opacity: 0, ease: "power1.in", duration: 1 }, 0);
      });
      mm.add("(max-width: 1023px)", () => {
        gsap.to(textRef.current, {
          opacity: 0,
          yPercent: -8,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "bottom 65%",
            end: "bottom 15%",
            scrub: true,
          },
        });
      });
    },
    { scope: sectionRef }
  );

  return (
    // 65px is the sticky header with its border
    <section
      ref={sectionRef}
      id="top"
      className="relative isolate flex min-h-[calc(100svh-65px)] touch-pan-y flex-col overflow-hidden"
    >
      <div ref={pondRef} className="absolute inset-0 -z-10">
        <AsciiKoi paused={paused} />
      </div>

      <div
        ref={textRef}
        data-koi-layer
        className="relative flex flex-1 flex-col items-center justify-center px-6 py-24 text-center md:px-8"
      >
        <h1
          data-koi-avoid
          className="font-display text-[clamp(2.3rem,12.2vw,3.5rem)] font-medium leading-[0.98] tracking-[-0.02em] md:text-[clamp(3.25rem,7vw,5.5rem)]"
        >
          <span className="flex flex-col items-center md:flex-row md:justify-center md:gap-[0.1em]">
            {opening.map((text) => (
              <span key={text} className={LINE_MASK}>
                <span data-hero-line className="block">
                  {text}{" "}
                </span>
              </span>
            ))}
          </span>
          <span className={LINE_MASK}>
            {/* Light mode uses a deeper gradient: the pale end is too faint to
                read on white */}
            <span
              data-hero-line
              className="text-fire block italic [--fire-from:#f04e00] [--fire-mid:#e84400] dark:[--fire-from:#ffc58a] dark:[--fire-mid:#ff5c00]"
            >
              {closing}
            </span>
          </span>
        </h1>

        <p
          data-koi-avoid
          data-hero-rise
          className="mt-8 max-w-xl text-balance text-[1.0625rem] leading-relaxed text-ink/80 md:mt-9 md:text-lg"
        >
          {site.hero.intro}
        </p>

        <div
          data-koi-avoid
          data-hero-rise
          className="mt-9 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 md:mt-10"
        >
          <a
            href="#work"
            className="group inline-flex h-13 items-center gap-3 rounded-full bg-ink pl-5 pr-2 sm:gap-3.5 sm:pl-6 text-sm font-semibold text-paper transition-[background-color,transform] duration-200 ease-out hover:bg-ink/88 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent"
          >
            View work
            <span className="grid size-9 place-items-center rounded-full bg-accent-base text-on-accent">
              <FiArrowDown
                aria-hidden
                className="size-4 stroke-[2.5] transition-transform duration-200 ease-out group-hover:translate-y-0.5"
              />
            </span>
          </a>
          <a
            href="#contact"
            className="group inline-flex h-13 items-center gap-2.5 rounded-full border border-ink/20 bg-paper px-4.5 text-sm sm:px-5.5 font-semibold text-ink transition-[border-color,background-color,transform] duration-200 ease-out hover:border-ink/55 hover:bg-paper-raised active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent"
          >
            <FiMail
              aria-hidden
              className="size-4 text-muted transition-[color,transform] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:text-ink"
            />
            Get in touch
          </a>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play koi animation" : "Pause koi animation"}
          className="group absolute bottom-3 right-3 grid size-11 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-accent md:bottom-5 md:right-5"
        >
          <span className="grid size-8 place-items-center rounded-full border border-hairline bg-paper text-muted transition-colors duration-200 group-hover:border-ink/40 group-hover:text-ink">
            {paused ? (
              <FiPlay aria-hidden className="size-3.5 translate-x-px" />
            ) : (
              <FiPause aria-hidden className="size-3.5" />
            )}
          </span>
        </button>
      </div>
    </section>
  );
}

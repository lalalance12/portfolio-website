"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { techIcons } from "@/components/techIcons";
import { skillGroups, type Tool } from "@/data/skills";

const tabId = (id: string) => `capabilities-tab-${id}`;
const panelId = (id: string) => `capabilities-panel-${id}`;

const TURN_OUT = 0.24;
const TURN_IN = 0.42;
/** Seconds between one diagonal of the grid and the next */
const WAVE = 0.035;

const tilesOf = (list: Element) => Array.from(list.children) as HTMLElement[];
const angleOf = (tile: HTMLElement) =>
  Number(gsap.getProperty(tile, "rotationY"));

function ToolTile({ tool }: { tool: Tool }) {
  const { Icon, color = "currentColor", darkColor = color } =
    techIcons[tool.name];
  return (
    <li className="group/tile relative flex flex-col justify-between rounded-2xl border border-hairline bg-paper-raised p-2.5 sm:p-3.5">
      <span
        aria-hidden
        className="block size-7 text-(--tool) transition-transform duration-300 ease-out group-hover/tile:-translate-y-0.5 group-hover/tile:scale-110 dark:text-(--tool-dark) sm:size-8"
        style={{ "--tool": color, "--tool-dark": darkColor } as CSSProperties}
      >
        <Icon size="100%" />
      </span>
      <span className="block">
        <span className="block text-xs font-medium leading-tight sm:text-sm">
          {tool.name}
        </span>
        {tool.detail && (
          <span className="mt-0.5 block text-[0.6875rem] leading-tight text-muted sm:text-xs">
            {tool.detail}
          </span>
        )}
      </span>
      {/* Light on the borders near the pointer: a gradient masked down to a
          one-pixel ring */}
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-px rounded-2xl p-px [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)] bg-[radial-gradient(11rem_circle_at_calc(var(--mx)-var(--tx))_calc(var(--my)-var(--ty)),var(--accent-base),transparent)] opacity-0 transition-opacity duration-300 group-hover/grid:opacity-100"
      />
    </li>
  );
}

export default function Capabilities() {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState(skillGroups[0].id);
  const activeIndex = skillGroups.findIndex((group) => group.id === activeId);

  /** Height of the grid just before a switch, even halfway through another */
  const heightBefore = useRef<number | null>(null);
  const shownIndex = useRef(0);
  const running = useRef<gsap.core.Timeline | null>(null);

  // Every spot in the grid turns over like a card: the old tool turns to its
  // edge, then the new one turns in from the other side. Spots that only one
  // group has shrink away or grow in. The lists lie on top of each other, so
  // the same index is the same spot.
  useGSAP(
    () => {
      const fromHeight = heightBefore.current;
      heightBefore.current = null;
      const viewport = viewportRef.current;
      if (fromHeight === null || !viewport) return;

      // Stopped where it is; every tile below starts from its current state
      running.current?.kill();

      const lists = Array.from(viewport.querySelectorAll("ul"));
      const next = lists[activeIndex];
      const others = lists.filter((list) => list !== next);
      const wasMoving = (list: HTMLElement) => list.dataset.moving === "true";
      // On screen until now: the previous group, and any group that a quick
      // second click caught halfway
      const leaving = others.filter(
        (list) => wasMoving(list) || lists.indexOf(list) === shownIndex.current
      );
      const columns =
        getComputedStyle(next).gridTemplateColumns.split(" ").length;
      const wave = (index: number) =>
        (Math.floor(index / columns) + (index % columns)) * WAVE;

      const nextTiles = tilesOf(next);
      const nextWasMoving = wasMoving(next);
      const taken = new Set<number>();

      gsap.set([next, ...leaving], { visibility: "visible" });
      [next, ...leaving].forEach((list) => (list.dataset.moving = "true"));

      const timeline = gsap.timeline({
        onComplete: () => {
          [next, ...leaving].forEach((list) => {
            delete list.dataset.moving;
            gsap.set(list, { clearProps: "visibility" });
            gsap.set(tilesOf(list), { clearProps: "transform,opacity" });
          });
          // The page is a different length now. `true` waits for the visitor
          // to stop scrolling.
          ScrollTrigger.refresh(true);
        },
      });

      leaving.forEach((list) =>
        tilesOf(list).forEach((tile, index) => {
          const visible =
            Math.abs(angleOf(tile)) < 89 &&
            Number(gsap.getProperty(tile, "opacity")) > 0;
          gsap.killTweensOf(tile);
          if (!visible) {
            gsap.set(tile, { opacity: 0 });
            return;
          }
          if (index < nextTiles.length) {
            taken.add(index);
            timeline.to(
              tile,
              {
                rotationY: 90,
                transformPerspective: 900,
                duration: TURN_OUT,
                ease: "power2.in",
              },
              wave(index)
            );
          } else {
            timeline.to(
              tile,
              { scale: 0.8, opacity: 0, duration: TURN_OUT, ease: "power2.in" },
              wave(index) / 2
            );
          }
        })
      );

      nextTiles.forEach((tile, index) => {
        gsap.killTweensOf(tile);
        const turns = taken.has(index);
        // A tile caught on its way out comes back from where it is
        const halfway =
          nextWasMoving &&
          Math.abs(angleOf(tile)) < 89 &&
          Number(gsap.getProperty(tile, "opacity")) > 0;
        if (!halfway) {
          gsap.set(
            tile,
            turns
              ? { rotationY: -90, scale: 1, opacity: 1, transformPerspective: 900 }
              : { rotationY: 0, scale: 0.8, opacity: 0 }
          );
        }
        timeline.to(
          tile,
          {
            rotationY: 0,
            scale: 1,
            opacity: 1,
            duration: TURN_IN,
            ease: "power3.out",
          },
          halfway ? 0 : wave(index) + TURN_OUT
        );
      });

      shownIndex.current = activeIndex;

      const toHeight = next.offsetHeight;
      timeline.fromTo(
        viewport,
        { height: fromHeight },
        {
          height: toHeight,
          duration: 0.55,
          ease: "power3.inOut",
          clearProps: "height",
        },
        // When shrinking, the bottom tiles leave first
        toHeight < fromHeight ? 0.15 : 0
      );

      running.current = timeline;
    },
    { scope: rootRef, dependencies: [activeId] }
  );

  function choose(id: string) {
    if (id === activeId || !viewportRef.current) return;
    heightBefore.current = viewportRef.current.offsetHeight;
    setActiveId(id);
  }

  // Each tile shifts one shared gradient by its own offset, so moving the
  // pointer only writes two variables.
  function placeLight(event: PointerEvent<HTMLUListElement>) {
    const tiles = tilesOf(event.currentTarget);
    // All reads first, then all writes: one layout instead of one per tile
    const spots = tiles.map((tile) => [tile.offsetLeft, tile.offsetTop]);
    tiles.forEach((tile, index) => {
      tile.style.setProperty("--tx", `${spots[index][0]}px`);
      tile.style.setProperty("--ty", `${spots[index][1]}px`);
    });
  }

  function moveLight(event: PointerEvent<HTMLUListElement>) {
    if (event.pointerType !== "mouse") return;
    const grid = event.currentTarget;
    const box = grid.getBoundingClientRect();
    grid.style.setProperty("--mx", `${event.clientX - box.left}px`);
    grid.style.setProperty("--my", `${event.clientY - box.top}px`);
  }

  function onTabKey(event: KeyboardEvent) {
    const last = skillGroups.length - 1;
    const target = {
      ArrowRight: activeIndex === last ? 0 : activeIndex + 1,
      ArrowLeft: activeIndex === 0 ? last : activeIndex - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const { id } = skillGroups[target];
    choose(id);
    document.getElementById(tabId(id))?.focus();
  }

  return (
    <div ref={rootRef} className="mt-6">
      <div
        role="tablist"
        aria-label="Tools by area"
        onKeyDown={onTabKey}
        className="relative grid grid-cols-3 rounded-2xl border border-hairline bg-paper-raised p-1"
      >
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-xl bg-ink transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
          style={{ transform: `translateX(${activeIndex * 100}%)` }}
        />
        {skillGroups.map((group) => {
          const selected = group.id === activeId;
          return (
            <button
              key={group.id}
              type="button"
              role="tab"
              id={tabId(group.id)}
              aria-selected={selected}
              aria-controls={panelId(group.id)}
              tabIndex={selected ? 0 : -1}
              onClick={() => choose(group.id)}
              className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-2 text-center text-[0.8125rem] font-medium leading-tight transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-12 sm:flex-row sm:gap-2 sm:text-sm ${
                selected ? "text-paper" : "text-muted hover:text-ink"
              }`}
            >
              {group.title}
              <span
                className={`text-xs font-normal tabular-nums ${
                  selected ? "text-paper/70" : "text-muted"
                }`}
              >
                {group.tools.length}
                <span className="sr-only"> tools</span>
              </span>
            </button>
          );
        })}
      </div>

      <div ref={viewportRef} className="relative mt-4">
        {skillGroups.map((group) => {
          const selected = group.id === activeId;
          return (
            <div
              key={group.id}
              role="tabpanel"
              id={panelId(group.id)}
              aria-labelledby={tabId(group.id)}
              className={
                selected ? "relative" : "invisible absolute inset-x-0 top-0"
              }
            >
              <ul
                onPointerEnter={placeLight}
                onPointerMove={moveLight}
                className="group/grid relative grid auto-rows-[6.5rem] grid-cols-3 gap-2 sm:auto-rows-[7.5rem] sm:grid-cols-5 sm:gap-3 lg:auto-rows-[8.5rem]"
              >
                {group.tools.map((tool) => (
                  <ToolTile key={tool.name} tool={tool} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

type ParallaxImageProps = {
  children: React.ReactNode;
  className?: string;
  /** How far the content drifts each way, in pixels */
  strength?: number;
};

// Drifts its content gently against the scroll. The whole frame moves, so
// the image inside is never zoomed or cropped.
export default function ParallaxImage({
  children,
  className,
  strength = 12,
}: ParallaxImageProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.fromTo(
        innerRef.current,
        { y: strength },
        {
          y: -strength,
          ease: "none",
          scrollTrigger: {
            trigger: frameRef.current,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        }
      );
    },
    { scope: frameRef }
  );

  return (
    <div ref={frameRef} className={className}>
      <div ref={innerRef} className="will-change-transform">
        {children}
      </div>
    </div>
  );
}

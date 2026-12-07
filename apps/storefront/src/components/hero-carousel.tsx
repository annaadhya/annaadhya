"use client";
/**
 * HeroCarousel — the image rotator inside the home page's arch frame (2026-12-07).
 *
 * Scope discipline: the frame itself (arch shape, layered tile, badges, gradient
 * wash) is untouched — this component only swaps the image that shows inside it.
 *  - Up to 5 owner-configured images (Admin → Homepage), rendered stacked with
 *    opacity cross-fades so every slide is preloaded and swaps are instant.
 *  - Auto-advances every 5 seconds; the timer restarts on any change, so a dot
 *    click always buys a full 5 seconds. Pauses while the pointer is over the
 *    frame (standard carousel courtesy, no arrows anywhere by owner request).
 *  - Dot navigation at the bottom center: the active dot stretches into a pill
 *    so position is readable at a glance. White-on-image sits over the frame's
 *    existing bottom gradient, matching the approved design language.
 *
 * One image renders as a plain slide with no dots — the parent falls back to
 * the single-image markup in that case, so the carousel only mounts for 2+.
 */
import { useEffect, useState } from "react";
import Image from "next/image";

const INTERVAL_MS = 5000;

export function HeroCarousel({ images }: { images: string[] }) {
  const count = images.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || count < 2) return;
    // Deps include `active` on purpose: every change (auto or dot click)
    // restarts the interval, so each slide always gets a full 5 seconds.
    const timer = setInterval(() => setActive((i) => (i + 1) % count), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [active, paused, count]);

  return (
    <div
      className="relative h-[320px] w-full sm:h-[400px] lg:h-[480px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label={`Featured selections, ${count} images`}
    >
      {images.map((src, i) => {
        const isActive = i === active;
        return (
          <div
            key={src}
            className={`absolute inset-0 transition-opacity duration-700 ${isActive ? "opacity-100" : "pointer-events-none opacity-0"}`}
            aria-hidden={!isActive}
          >
            {!src.startsWith("/") ? (
              // Owner-configured external hero URL renders as-is (unoptimized);
              // self-hosted paths go through the next/image optimizer.
              <img
                src={src}
                alt="Featured selection from the Annaadhya pantry"
                className={`h-full w-full object-cover object-center transition-transform duration-700 ${isActive ? "hover:scale-105" : ""}`}
                loading={i === 0 ? "eager" : "lazy"}
              />
            ) : (
              <Image
                src={src}
                alt="Featured selection from the Annaadhya pantry"
                fill
                priority={i === 0}
                sizes="(max-width: 1024px) 90vw, 44vw"
                className={`object-cover object-center transition-transform duration-700 ${isActive ? "hover:scale-105" : ""}`}
              />
            )}
          </div>
        );
      })}

      {/* Dot navigation — no arrows by owner request (2026-12-07) */}
      <div className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-1.5 px-4">
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => setActive(i)}
            aria-label={`Show image ${i + 1} of ${count}`}
            aria-current={i === active ? "true" : undefined}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === active ? "w-5 bg-white shadow-md" : "w-2 bg-white/60 shadow-sm hover:bg-white/90"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

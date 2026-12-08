// client/src/components/HeroSlider.jsx
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { num } from "../lib/format";

const SWIPE_DISTANCE = 50; // pixels

// Full width image slider. Moves to the next slide every `interval` ms,
// pauses on hover / touch, supports arrows, dots and swipe.
export default function HeroSlider({ slides, interval = 3000 }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);
  const count = slides.length;

  // A timer is an external system: state changes only inside its callback.
  // Restarts after every slide change, so a manual click gets the full interval.
  useEffect(() => {
    if (paused || count < 2) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return undefined;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), interval);
    return () => clearTimeout(timer);
  }, [index, paused, count, interval]);

  if (count === 0) return null;

  const goTo = (i) => setIndex((i + count) % count);

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    setPaused(true);
  };

  const onTouchEnd = (e) => {
    const start = touchStartX.current;
    touchStartX.current = null;
    setPaused(false);
    if (start === null) return;
    const diff = e.changedTouches[0].clientX - start;
    if (Math.abs(diff) > SWIPE_DISTANCE) goTo(index + (diff < 0 ? 1 : -1));
  };

  const arrowClass =
    "absolute top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-ink shadow transition hover:bg-white md:flex";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("home.featured")}
      className="relative overflow-hidden bg-gray-100"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div
        className="flex transition-transform duration-700 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {slides.map((slide, i) => (
          <Link
            key={slide.id}
            to={slide.link || "/shop"}
            tabIndex={i === index ? 0 : -1}
            aria-hidden={i !== index}
            className="block aspect-4/5 w-full shrink-0 md:aspect-12/5"
          >
            <picture className="block h-full w-full">
              {slide.mobile && (
                <source media="(max-width: 767px)" srcSet={slide.mobile} />
              )}
              <img
                src={slide.desktop}
                alt={slide.alt}
                loading={i === 0 ? "eager" : "lazy"}
                draggable={false}
                className="h-full w-full object-cover"
              />
            </picture>
          </Link>
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label={t("home.prevSlide")}
            className={`${arrowClass} left-4`}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label={t("home.nextSlide")}
            className={`${arrowClass} right-4`}
          >
            <ChevronRight size={20} />
          </button>

          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={t("home.goToSlide", { n: num(i + 1) })}
                aria-current={i === index}
                className={`h-2 rounded-full shadow transition-all ${i === index ? "w-6 bg-white" : "w-2 bg-white/60"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

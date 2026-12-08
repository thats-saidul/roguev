// client/src/components/Carousel.jsx
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";

const ITEM_SIZES = {
  // Mobile: 2 cards plus a peek of the next one. Then 3 / 4 / 5 per row.
  product:
    "w-[44%] sm:w-[calc(33.333%-0.667rem)] lg:w-[calc(25%-0.75rem)] xl:w-[calc(20%-0.8rem)]",
  // Bigger tiles. Mobile: 1 tile plus a peek. Desktop: 4 per row.
  tile: "w-[62%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)]",
};

export function CarouselItem({ size = "product", children }) {
  return (
    <div className={`shrink-0 snap-start ${ITEM_SIZES[size]}`}>{children}</div>
  );
}

// Horizontal row that scrolls with touch, mouse wheel or the arrow buttons.
// On mobile it runs edge to edge (-mx-4 cancels the page padding).
export default function Carousel({ label, children }) {
  const { t } = useTranslation();
  const trackRef = useRef(null);

  const scroll = (direction) => {
    const el = trackRef.current;
    if (el)
      el.scrollBy({
        left: direction * el.clientWidth * 0.8,
        behavior: "smooth",
      });
  };

  const arrowClass =
    "absolute top-1/3 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-ink shadow transition hover:bg-gray-50 sm:flex";

  return (
    <div className="relative">
      <div
        ref={trackRef}
        aria-label={label}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 scrollbar-none sm:mx-0 sm:scroll-px-0 sm:gap-4 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <button
        type="button"
        onClick={() => scroll(-1)}
        aria-label={t("home.scrollLeft")}
        className={`${arrowClass} -left-3`}
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        onClick={() => scroll(1)}
        aria-label={t("home.scrollRight")}
        className={`${arrowClass} -right-3`}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

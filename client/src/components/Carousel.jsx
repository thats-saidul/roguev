// client/src/components/Carousel.jsx
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";

// gap-2 = 0.5rem between cards, so widths subtract their share of the gaps
const ITEM_SIZES = {
  // mobile 2, tablet 3, laptop 4, large laptop 5
  product:
    "w-[calc(50%-0.25rem)] md:w-[calc(33.333%-0.334rem)] lg:w-[calc(25%-0.375rem)] xl:w-[calc(20%-0.4rem)]",
  // mobile 2, tablet 3, laptop 4
  tile: "w-[calc(50%-0.25rem)] md:w-[calc(33.333%-0.334rem)] lg:w-[calc(25%-0.375rem)]",
};

export function CarouselItem({ size = "product", children }) {
  return (
    <div className={`shrink-0 snap-start ${ITEM_SIZES[size]}`}>{children}</div>
  );
}

// Horizontal row with small square arrow buttons on top of the images.
// arrowTop: 'image' (middle of the product photo) or 'center' (middle of the row)
export default function Carousel({ label, arrowTop = "image", children }) {
  const { t } = useTranslation();
  const trackRef = useRef(null);

  const scroll = (direction) => {
    const el = trackRef.current;
    if (el)
      el.scrollBy({
        left: direction * el.clientWidth * 0.9,
        behavior: "smooth",
      });
  };

  const top = arrowTop === "center" ? "top-1/2" : "top-[40%]";
  const arrowClass = `absolute ${top} z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center border border-gray-300 bg-white/90 text-gray-700 shadow-sm transition hover:bg-white`;

  return (
    <div className="relative">
      <div
        ref={trackRef}
        aria-label={label}
        className="flex snap-x snap-mandatory gap-2 overflow-x-auto scrollbar-none [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <button
        type="button"
        onClick={() => scroll(-1)}
        aria-label={t("home.scrollLeft")}
        className={`${arrowClass} left-2`}
      >
        <ChevronLeft size={16} />
      </button>
      <button
        type="button"
        onClick={() => scroll(1)}
        aria-label={t("home.scrollRight")}
        className={`${arrowClass} right-2`}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

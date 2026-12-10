// client/src/components/ProductGallery.jsx
// Product photos: big photo + small photos to choose from.
// Laptop: move the mouse over the photo to zoom in. Phone: swipe to change photo.
// Click / tap opens the full-screen viewer.
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { cld, cldSrcSet } from "../lib/cloudinary";
import Lightbox from "./Lightbox";

const HOVER_ZOOM = "220%";

export default function ProductGallery({ photos, name }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [hoverZoom, setHoverZoom] = useState(null); // { x, y } while the mouse is over the photo
  const [viewerOpen, setViewerOpen] = useState(false);
  const touchStart = useRef(null);
  const count = photos.length;
  const closeViewer = useCallback(() => setViewerOpen(false), []);

  if (count === 0) {
    return <div className="aspect-4/5 bg-gray-100" />;
  }

  const photo = photos[index];
  const go = (step) => setIndex((i) => (i + step + count) % count);

  const onMouseMove = (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    setHoverZoom({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {/* Small photos: a row under the photo on phones, a column on the left on bigger screens */}
      {count > 1 && (
        <div className="flex gap-2 overflow-x-auto md:max-h-160 md:w-20 md:flex-col md:overflow-y-auto md:overflow-x-hidden">
          {photos.map((p, i) => (
            <button
              key={p.url}
              type="button"
              onClick={() => setIndex(i)}
              className={`aspect-4/5 w-16 shrink-0 overflow-hidden border-2 bg-gray-100 md:w-full ${
                i === index
                  ? "border-ink"
                  : "border-transparent opacity-70 hover:opacity-100"
              }`}
              aria-label={`${name} ${i + 1}`}
            >
              <img
                src={cld(p.url, { width: 160 })}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Big photo */}
      <div
        className="group relative aspect-4/5 flex-1 cursor-zoom-in overflow-hidden bg-gray-100"
        onPointerMove={onMouseMove}
        onPointerLeave={() => setHoverZoom(null)}
        onClick={() => setViewerOpen(true)}
        onTouchStart={(e) => {
          touchStart.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStart.current === null || count < 2) return;
          const dx = e.changedTouches[0].clientX - touchStart.current;
          touchStart.current = null;
          if (Math.abs(dx) > 50) {
            e.preventDefault(); // a swipe is not a tap: do not open the viewer
            go(dx < 0 ? 1 : -1);
          }
        }}
      >
        <img
          src={cld(photo.url, { width: 1200 })}
          srcSet={cldSrcSet(photo.url, [600, 900, 1200, 1600])}
          sizes="(min-width: 768px) 50vw, 100vw"
          alt={name}
          className="h-full w-full object-cover"
        />

        {/* Laptop hover zoom: a sharper, bigger copy that follows the mouse */}
        {hoverZoom && (
          <div
            aria-hidden="true"
            className="absolute inset-0 hidden bg-white bg-no-repeat md:block"
            style={{
              backgroundImage: `url("${cld(photo.url, { width: 2000, quality: "auto:best" })}")`,
              backgroundSize: HOVER_ZOOM,
              backgroundPosition: `${hoverZoom.x}% ${hoverZoom.y}%`,
            }}
          />
        )}

        <span className="pointer-events-none absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow">
          <Expand size={16} />
        </span>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
              className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-white/90 shadow transition md:opacity-0 md:group-hover:opacity-100"
              aria-label={t("home.prevSlide")}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-white/90 shadow transition md:opacity-0 md:group-hover:opacity-100"
              aria-label={t("home.nextSlide")}
            >
              <ChevronRight size={20} />
            </button>
            <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white md:hidden">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>

      {viewerOpen && (
        <Lightbox
          photos={photos}
          startIndex={index}
          name={name}
          onClose={closeViewer}
        />
      )}
    </div>
  );
}

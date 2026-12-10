// client/src/components/Lightbox.jsx
// Full-screen photo viewer: arrows / swipe to change photo, tap or click to zoom, Esc to close.
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { cld } from "../lib/cloudinary";

const ZOOM = 2.5;

export default function Lightbox({ photos, startIndex = 0, name, onClose }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const touchStart = useRef(null);
  const count = photos.length;

  const go = (step) => {
    setZoomed(false);
    setIndex((i) => (i + step + count) % count);
  };

  // Keyboard: Esc closes, arrows change photo. Page behind does not scroll.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (count > 1 && e.key === "ArrowRight") {
        setZoomed(false);
        setIndex((i) => (i + 1) % count);
      }
      if (count > 1 && e.key === "ArrowLeft") {
        setZoomed(false);
        setIndex((i) => (i - 1 + count) % count);
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [count, onClose]);

  // Where the pointer is, in % of the photo: the zoom follows it
  const pointAt = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(
        100,
        Math.max(0, ((e.clientX - rect.left) / rect.width) * 100),
      ),
      y: Math.min(
        100,
        Math.max(0, ((e.clientY - rect.top) / rect.height) * 100),
      ),
    };
  };

  const photo = photos[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={name}
      className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white"
    >
      <div className="flex items-center justify-between px-4 py-3 text-sm">
        <span>
          {index + 1} / {count}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"
            aria-label={zoomed ? t("product.zoomOut") : t("product.zoomIn")}
          >
            {zoomed ? <ZoomOut size={22} /> : <ZoomIn size={22} />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"
            aria-label={t("product.closePhoto")}
          >
            <X size={24} />
          </button>
        </div>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden"
        onTouchStart={(e) => {
          touchStart.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (zoomed || touchStart.current === null || count < 2) return;
          const dx = e.changedTouches[0].clientX - touchStart.current;
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          touchStart.current = null;
        }}
      >
        <img
          key={photo.url}
          src={cld(photo.url, { width: 2000, quality: "auto:best" })}
          alt={`${name} ${index + 1}`}
          onClick={(e) => {
            setOrigin(pointAt(e));
            setZoomed((z) => !z);
          }}
          onPointerMove={(e) => zoomed && setOrigin(pointAt(e))}
          style={{
            transform: zoomed ? `scale(${ZOOM})` : "scale(1)",
            transformOrigin: `${origin.x}% ${origin.y}%`,
            touchAction: zoomed ? "none" : "pan-y",
          }}
          className={`max-h-full max-w-full select-none object-contain transition-transform duration-200 ${
            zoomed ? "cursor-zoom-out" : "cursor-zoom-in"
          }`}
          draggable={false}
        />

        {count > 1 && !zoomed && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:left-4"
              aria-label={t("home.prevSlide")}
            >
              <ChevronLeft size={28} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:right-4"
              aria-label={t("home.nextSlide")}
            >
              <ChevronRight size={28} />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="flex justify-center gap-2 overflow-x-auto px-4 py-3">
          {photos.map((p, i) => (
            <button
              key={p.url}
              type="button"
              onClick={() => {
                setZoomed(false);
                setIndex(i);
              }}
              className={`h-16 w-13 shrink-0 overflow-hidden rounded border-2 ${
                i === index
                  ? "border-white"
                  : "border-transparent opacity-60 hover:opacity-100"
              }`}
              aria-label={`${name} ${i + 1}`}
            >
              <img
                src={cld(p.url, { width: 160 })}
                alt=""
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

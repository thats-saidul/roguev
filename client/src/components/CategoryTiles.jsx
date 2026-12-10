// client/src/components/CategoryTiles.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import Carousel, { CarouselItem } from "./Carousel";
import { cld, cldSrcSet } from "../lib/cloudinary";

// One tile per category, using the newest product image of that category
function buildTiles(products) {
  const map = new Map();
  for (const p of products) {
    if (!p.category) continue;
    const tile = map.get(p.category) || { name: p.category, image: null };
    if (!tile.image && p.image_url) tile.image = p.image_url;
    map.set(p.category, tile);
  }
  return [...map.values()];
}

export default function CategoryTiles({ products }) {
  const { t } = useTranslation();
  const tiles = buildTiles(products);
  if (tiles.length === 0) return null;

  return (
    <section className="space-y-4">
      <h2 className="text-center text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
        {t("home.trendingCategories")}
      </h2>
      <Carousel label={t("home.trendingCategories")} arrowTop="center">
        {tiles.map((tile) => (
          <CarouselItem key={tile.name} size="tile">
            <Link
              to={`/shop?category=${encodeURIComponent(tile.name)}`}
              className="group relative block aspect-4/5 overflow-hidden bg-gray-200"
            >
              {tile.image && (
                <img
                  src={cld(tile.image, { width: 600 })}
                  srcSet={cldSrcSet(tile.image, [300, 450, 600, 900])}
                  sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                  alt={tile.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              )}

              {/* White label button. On hover: text turns red and moves left, an arrow slides in. */}
              <span className="absolute inset-x-[5%] bottom-3 flex items-center bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-ink shadow-sm sm:bottom-5 sm:px-6 sm:py-3 sm:text-sm lg:text-base">
                <span className="flex-1 text-center transition-colors duration-300 group-hover:text-left group-hover:text-accent">
                  {tile.name}
                </span>
                <ArrowRight
                  size={20}
                  className="absolute right-4 -translate-x-2 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100 sm:right-6"
                />
              </span>
            </Link>
          </CarouselItem>
        ))}
      </Carousel>
    </section>
  );
}

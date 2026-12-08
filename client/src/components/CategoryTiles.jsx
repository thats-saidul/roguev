// client/src/components/CategoryTiles.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Carousel, { CarouselItem } from "./Carousel";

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
    <section className="space-y-4 sm:space-y-5">
      <h2 className="text-center text-xl font-extrabold tracking-tight sm:text-3xl">
        {t("home.trendingCategories")}
      </h2>
      <Carousel label={t("home.trendingCategories")}>
        {tiles.map((tile) => (
          <CarouselItem key={tile.name} size="tile">
            <Link
              to={`/shop?category=${encodeURIComponent(tile.name)}`}
              className="group relative block aspect-4/5 overflow-hidden rounded-lg bg-gray-200"
            >
              {tile.image && (
                <img
                  src={tile.image}
                  alt={tile.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              )}
              <span className="absolute inset-x-3 bottom-3 rounded bg-white py-2 text-center text-xs font-bold uppercase tracking-wide text-ink shadow transition group-hover:bg-ink group-hover:text-white sm:inset-x-6 sm:bottom-5 sm:py-2.5 sm:text-sm">
                {tile.name}
              </span>
            </Link>
          </CarouselItem>
        ))}
      </Carousel>
    </section>
  );
}

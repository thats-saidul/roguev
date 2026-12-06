// client/src/components/CategoryTiles.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { money } from "../lib/format";

// Builds one tile per category: first available image and the lowest price
function buildTiles(products) {
  const map = new Map();
  for (const p of products) {
    if (!p.category) continue;
    const tile = map.get(p.category) || {
      name: p.category,
      image: null,
      minPrice: Infinity,
    };
    if (!tile.image && p.image_url) tile.image = p.image_url;
    tile.minPrice = Math.min(
      tile.minPrice,
      Number(p.min_price ?? p.base_price),
    );
    map.set(p.category, tile);
  }
  return [...map.values()];
}

export default function CategoryTiles({ products }) {
  const { t } = useTranslation();
  const tiles = buildTiles(products);
  if (tiles.length === 0) return null;

  return (
    <section className="space-y-5">
      <h2 className="text-2xl font-extrabold uppercase tracking-tight">
        {t("home.shopByCategory")}
      </h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {tiles.map((tile) => (
          <Link
            key={tile.name}
            to={`/shop?category=${encodeURIComponent(tile.name)}`}
            className="group relative block aspect-square overflow-hidden rounded-xl bg-gray-200"
          >
            {tile.image && (
              <img
                src={tile.image}
                alt={tile.name}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            )}
            <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white">
              <p className="text-lg font-extrabold uppercase tracking-wide">
                {tile.name}
              </p>
              <p className="text-xs text-gray-200">
                {t("home.startingAt", { price: money(tile.minPrice) })}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

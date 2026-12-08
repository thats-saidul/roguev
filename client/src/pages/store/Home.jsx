// client/src/pages/store/Home.jsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFetch } from "../../lib/useFetch";
import {
  HERO_INTERVAL_MS,
  HERO_SLIDES,
  PROMO_BANNERS,
} from "../../lib/banners";
import HeroSlider from "../../components/HeroSlider";
import CategoryTiles from "../../components/CategoryTiles";
import ProductRail from "../../components/ProductRail";
import PromoBanners from "../../components/PromoBanners";
import { ErrorBox, Spinner } from "../../components/ui";

const RAIL_SIZE = 10;

export default function Home() {
  const { t } = useTranslation();
  const { data, error } = useFetch("/products"); // newest first
  const [tab, setTab] = useState("");

  const products = data?.products || [];
  const tabs = [...new Set(products.map((p) => p.category).filter(Boolean))];

  const newArrivals = products
    .filter((p) => !tab || p.category === tab)
    .slice(0, RAIL_SIZE);
  // Copy before sorting so the original list is not changed
  const popular = [...products]
    .sort((a, b) => b.sold_count - a.sold_count)
    .slice(0, RAIL_SIZE);

  const tabClass = (active) =>
    `rounded-full border px-3 py-1 text-[11px] font-semibold uppercase transition sm:px-4 sm:text-xs lg:px-5 lg:py-1.5 lg:text-sm ${
      active
        ? "border-accent bg-accent text-white"
        : "border-gray-400 bg-white text-gray-700 hover:border-ink"
    }`;

  return (
    <div className="space-y-8 pb-10 lg:space-y-12 lg:pb-16">
      <HeroSlider slides={HERO_SLIDES} interval={HERO_INTERVAL_MS} />

      {/* Nearly full width with small side margins, like the reference design */}
      <div className="mx-auto max-w-[1600px] space-y-8 px-2 sm:px-3 lg:space-y-12">
        {error ? (
          <ErrorBox text={error} />
        ) : !data ? (
          <Spinner />
        ) : (
          <>
            <CategoryTiles products={products} />

            <ProductRail
              title={t("home.newArrivals")}
              products={newArrivals}
              seeAllHref={
                tab ? `/shop?category=${encodeURIComponent(tab)}` : "/shop"
              }
            >
              <div className="flex flex-wrap justify-center gap-2">
                {["", ...tabs].map((c) => (
                  <button
                    key={c || "all"}
                    type="button"
                    onClick={() => setTab(c)}
                    className={tabClass(tab === c)}
                  >
                    {c || t("home.all")}
                  </button>
                ))}
              </div>
            </ProductRail>

            <ProductRail title={t("home.popularProducts")} products={popular} />

            <PromoBanners banners={PROMO_BANNERS} />
          </>
        )}
      </div>
    </div>
  );
}

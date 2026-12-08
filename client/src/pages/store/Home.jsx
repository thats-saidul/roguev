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
    `shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold uppercase transition sm:px-5 sm:text-sm ${
      active
        ? "border-accent bg-accent text-white"
        : "border-gray-300 bg-white text-gray-700 hover:border-ink"
    }`;

  return (
    <div className="space-y-10 pb-12 sm:space-y-14 sm:pb-16">
      <HeroSlider slides={HERO_SLIDES} interval={HERO_INTERVAL_MS} />

      <div className="mx-auto max-w-7xl space-y-10 px-4 sm:space-y-14">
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
              {/* One line of tabs: centered when they fit, swipe sideways when they do not */}
              <div className="-mx-4 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
                <div className="mx-auto flex w-max gap-2">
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

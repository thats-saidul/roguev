// client/src/pages/store/Home.jsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFetch } from "../../lib/useFetch";
import { DEPARTMENTS } from "../../lib/format";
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
  const [picked, setPicked] = useState("");

  const products = data?.products || [];

  // Show only departments that have products. The first one is selected by default.
  const departments = DEPARTMENTS.filter((d) =>
    products.some((p) => p.department === d),
  );
  const activeDept = departments.includes(picked)
    ? picked
    : departments[0] || "";

  const newArrivals = products
    .filter((p) => !activeDept || p.department === activeDept)
    .slice(0, RAIL_SIZE);
  // Copy before sorting so the original list is not changed
  const popular = [...products]
    .sort((a, b) => b.sold_count - a.sold_count)
    .slice(0, RAIL_SIZE);

  const tabClass = (active) =>
    `rounded-full border px-4 py-1 text-xs font-semibold uppercase transition sm:px-5 sm:py-1.5 sm:text-sm lg:px-7 lg:py-2 lg:text-base ${
      active
        ? "border-accent bg-accent text-white"
        : "border-gray-500 bg-white text-gray-800 hover:border-accent hover:text-accent"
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
                activeDept ? `/shop?department=${activeDept}` : "/shop"
              }
            >
              {departments.length > 0 && (
                <div className="flex flex-wrap justify-center gap-2 lg:gap-6">
                  {departments.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setPicked(d)}
                      className={tabClass(activeDept === d)}
                    >
                      {t(`dept.${d}`)}
                    </button>
                  ))}
                </div>
              )}
            </ProductRail>

            <ProductRail title={t("home.popularProducts")} products={popular} />

            <PromoBanners banners={PROMO_BANNERS} />
          </>
        )}
      </div>
    </div>
  );
}

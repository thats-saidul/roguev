// client/src/pages/store/Home.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useFetch } from "../../lib/useFetch";
import { TRENDING_SEARCHES } from "../../lib/config";
import ProductCard from "../../components/ProductCard";
import CategoryTiles from "../../components/CategoryTiles";
import TrustStrip from "../../components/TrustStrip";
import { Empty, ErrorBox, Spinner } from "../../components/ui";

const NEW_ARRIVALS_COUNT = 8;

function Hero() {
  const { t } = useTranslation();
  return (
    <section className="overflow-hidden rounded-2xl bg-ink px-6 py-14 text-white sm:px-12 sm:py-20">
      <p className="text-sm font-semibold uppercase tracking-[0.3em] text-gray-400">
        {t("home.heroTag")}
      </p>
      <h1 className="mt-3 max-w-xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
        {t("home.heroStart")}{" "}
        <span className="text-accent">{t("home.heroAccent")}</span>{" "}
        {t("home.heroEnd")}
      </h1>
      <p className="mt-4 max-w-md text-gray-300">{t("home.heroText")}</p>
      <Link
        to="/shop"
        className="mt-8 inline-block rounded-full bg-accent px-6 py-3 text-sm font-bold uppercase tracking-wide hover:opacity-90"
      >
        {t("home.heroCta")}
      </Link>
    </section>
  );
}

function TrendingSearches() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold text-gray-500">{t("home.trending")}</span>
      {TRENDING_SEARCHES.map((term) => (
        <Link
          key={term}
          to={`/shop?search=${encodeURIComponent(term)}`}
          className="rounded-full border border-gray-300 bg-white px-3 py-1 capitalize hover:border-ink"
        >
          {term}
        </Link>
      ))}
    </div>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const { data, loading, error } = useFetch("/products");
  const products = data?.products || [];
  const newArrivals = products.slice(0, NEW_ARRIVALS_COUNT); // API returns newest first

  return (
    <div className="space-y-12">
      <div className="space-y-4">
        <Hero />
        <TrendingSearches />
      </div>

      <TrustStrip />

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorBox text={error} />
      ) : (
        <>
          <CategoryTiles products={products} />

          <section className="space-y-5">
            <div className="flex items-end justify-between gap-2">
              <h2 className="text-2xl font-extrabold uppercase tracking-tight">
                {t("home.newArrivals")}
              </h2>
              <Link
                to="/shop"
                className="text-sm font-semibold text-accent hover:underline"
              >
                {t("home.shopAll")}
              </Link>
            </div>

            {newArrivals.length === 0 ? (
              <Empty text={t("shop.empty")} />
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                {newArrivals.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}

            <div className="pt-2 text-center">
              <Link
                to="/shop"
                className="inline-block rounded-full border-2 border-ink px-8 py-3 text-sm font-bold uppercase tracking-wide hover:bg-ink hover:text-white"
              >
                {t("home.shopAll")}
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

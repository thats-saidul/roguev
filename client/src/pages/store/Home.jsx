// client/src/pages/store/Home.jsx
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useFetch } from "../../lib/useFetch";
import { num } from "../../lib/format";
import ProductCard from "../../components/ProductCard";
import { Empty, ErrorBox, Spinner } from "../../components/ui";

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
      <a
        href="#products"
        className="mt-8 inline-block rounded-full bg-accent px-6 py-3 text-sm font-bold uppercase tracking-wide hover:opacity-90"
      >
        {t("home.heroCta")}
      </a>
    </section>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const search = params.get("search") || "";
  const category = params.get("category") || "";
  const isFiltered = Boolean(search || category);

  const query = new URLSearchParams();
  if (search) query.set("search", search);
  if (category) query.set("category", category);

  const { data, loading, error } = useFetch(`/products?${query}`);
  const products = data?.products || [];

  let title = t("nav.all");
  if (category) title = category;
  if (search) title = t("home.resultsFor", { query: search });

  return (
    <div className="space-y-10">
      {!isFiltered && <Hero />}

      <section id="products" className="scroll-mt-40 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-extrabold uppercase tracking-tight">
              {title}
            </h2>
            {!loading && !error && (
              <p className="text-sm text-gray-500">
                {t("home.productCount", {
                  count: products.length,
                  n: num(products.length),
                })}
              </p>
            )}
          </div>
          {isFiltered && (
            <Link
              to="/"
              className="text-sm font-semibold text-accent hover:underline"
            >
              {t("home.clear")}
            </Link>
          )}
        </div>

        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorBox text={error} />
        ) : products.length === 0 ? (
          <Empty text={t("home.empty")} />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

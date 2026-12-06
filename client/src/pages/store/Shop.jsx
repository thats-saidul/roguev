// client/src/pages/store/Shop.jsx
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useFetch } from "../../lib/useFetch";
import { num } from "../../lib/format";
import ProductCard from "../../components/ProductCard";
import { Empty, ErrorBox, Spinner } from "../../components/ui";

export default function Shop() {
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
  if (search) title = t("shop.resultsFor", { query: search });

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-gray-200 pb-4">
        <div>
          <h1 className="text-3xl font-extrabold uppercase tracking-tight">
            {title}
          </h1>
          {!loading && !error && (
            <p className="text-sm text-gray-500">
              {t("shop.productCount", {
                count: products.length,
                n: num(products.length),
              })}
            </p>
          )}
        </div>
        {isFiltered && (
          <Link
            to="/shop"
            className="text-sm font-semibold text-accent hover:underline"
          >
            {t("shop.clear")}
          </Link>
        )}
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorBox text={error} />
      ) : products.length === 0 ? (
        <Empty text={t("shop.empty")} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}

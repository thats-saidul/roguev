// client/src/components/ProductCard.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { NEW_PRODUCT_DAYS } from "../lib/config";
import { isNewProduct, money } from "../lib/format";

export default function ProductCard({ product }) {
  const { t } = useTranslation();
  const soldOut = Number(product.total_stock) <= 0;
  const isNew = !soldOut && isNewProduct(product.created_at, NEW_PRODUCT_DAYS);

  return (
    <Link to={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-4/5 overflow-hidden rounded-lg bg-gray-100">
        {product.image_url && (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        )}
        {soldOut && (
          <span className="absolute left-2 top-2 rounded bg-ink px-2 py-1 text-[10px] font-bold uppercase text-white sm:text-xs">
            {t("product.soldOut")}
          </span>
        )}
        {isNew && (
          <span className="absolute left-2 top-2 rounded bg-accent px-2 py-1 text-[10px] font-bold uppercase text-white sm:text-xs">
            {t("product.new")}
          </span>
        )}
      </div>
      <div className="mt-2 space-y-0.5 sm:mt-3">
        <p className="text-[11px] uppercase tracking-wide text-gray-500 sm:text-xs">
          {product.category}
        </p>
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-accent sm:text-base">
          {product.name}
        </h3>
        <p className="text-sm font-bold">
          {money(product.min_price ?? product.base_price)}
        </p>
      </div>
    </Link>
  );
}

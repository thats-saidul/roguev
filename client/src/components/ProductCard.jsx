// client/src/components/ProductCard.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { NEW_PRODUCT_DAYS } from "../lib/config";
import { isNewProduct, money } from "../lib/format";
import { cld, cldSrcSet } from "../lib/cloudinary";

// Simple card: tall photo, small grey name, price below
export default function ProductCard({ product }) {
  const { t } = useTranslation();
  const soldOut = Number(product.total_stock) <= 0;
  const isNew = !soldOut && isNewProduct(product.created_at, NEW_PRODUCT_DAYS);

  return (
    <Link to={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-4/5 overflow-hidden bg-gray-100">
        {product.image_url && (
          <img
            src={cld(product.image_url, { width: 600 })}
            srcSet={cldSrcSet(product.image_url, [300, 450, 600, 900])}
            sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        )}
        {soldOut && (
          <span className="absolute left-2 top-2 bg-ink px-2 py-1 text-[10px] font-bold uppercase text-white sm:text-xs">
            {t("product.soldOut")}
          </span>
        )}
        {isNew && (
          <span className="absolute left-2 top-2 bg-accent px-2 py-1 text-[10px] font-bold uppercase text-white sm:text-xs">
            {t("product.new")}
          </span>
        )}
      </div>
      <div className="mt-2 space-y-1">
        <h3 className="line-clamp-1 text-xs text-gray-500 group-hover:text-ink sm:text-sm">
          {product.name}
        </h3>
        <p className="text-xs font-medium text-gray-900 sm:text-sm">
          {money(product.min_price ?? product.base_price)}
        </p>
      </div>
    </Link>
  );
}

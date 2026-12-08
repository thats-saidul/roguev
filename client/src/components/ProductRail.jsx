// client/src/components/ProductRail.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import Carousel, { CarouselItem } from "./Carousel";
import ProductCard from "./ProductCard";
import { Empty } from "./ui";

export default function ProductRail({
  title,
  products,
  seeAllHref = "/shop",
  children,
}) {
  const { t } = useTranslation();

  return (
    <section className="space-y-4">
      {/* Title centered. "See all" on the right on laptop, as a button below on mobile/tablet. */}
      <div className="relative">
        <h2 className="text-center text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
          {title}
        </h2>
        <Link
          to={seeAllHref}
          className="absolute right-0 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 text-sm font-semibold text-gray-700 hover:text-accent lg:flex"
        >
          {t("home.seeAll")} <ChevronRight size={16} />
        </Link>
      </div>

      {children}

      {products.length === 0 ? (
        <Empty text={t("shop.empty")} />
      ) : (
        <Carousel label={title}>
          {products.map((p) => (
            <CarouselItem key={p.id}>
              <ProductCard product={p} />
            </CarouselItem>
          ))}
        </Carousel>
      )}

      <div className="text-center lg:hidden">
        <Link
          to={seeAllHref}
          className="inline-block rounded-full border border-gray-500 px-6 py-1.5 text-xs font-semibold text-gray-800 sm:text-sm"
        >
          {t("home.seeAll")}
        </Link>
      </div>
    </section>
  );
}

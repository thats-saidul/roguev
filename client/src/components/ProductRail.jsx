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
    <section className="space-y-4 sm:space-y-5">
      {/* Title always centered. "See all" sits on the right on bigger screens. */}
      <div className="relative">
        <h2 className="text-center text-xl font-extrabold tracking-tight sm:text-3xl">
          {title}
        </h2>
        <Link
          to={seeAllHref}
          className="absolute right-0 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 text-sm font-semibold text-gray-600 hover:text-accent sm:flex"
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

      {/* On mobile "See all" becomes a button under the row */}
      <div className="text-center sm:hidden">
        <Link
          to={seeAllHref}
          className="inline-flex items-center gap-1 rounded-full border border-ink px-6 py-2 text-sm font-semibold"
        >
          {t("home.seeAll")} <ChevronRight size={16} />
        </Link>
      </div>
    </section>
  );
}

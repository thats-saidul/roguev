// client/src/pages/store/ProductDetail.jsx
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { useFetch } from "../../lib/useFetch";
import { useCart } from "../../context/CartContext";
import { money, num } from "../../lib/format";
import { Button, ErrorBox, Spinner } from "../../components/ui";
import ProductGallery from "../../components/ProductGallery";

export default function ProductDetail() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const { data, loading, error } = useFetch(`/products/${slug}`);
  const { add } = useCart();
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox text={error} />;

  const p = data.product;
  // All photos in order. Older products may only have the single cover link.
  const photos =
    p.images?.length > 0
      ? p.images
      : p.image_url
        ? [{ id: 0, url: p.image_url }]
        : [];
  const colors = [...new Set(p.variants.map((v) => v.color))];
  const activeColor = color || colors[0];
  const sizeOptions = p.variants.filter((v) => v.color === activeColor);
  const variant = sizeOptions.find((v) => v.size === size);
  const price = variant?.price ?? sizeOptions[0]?.price ?? p.base_price;

  const chooseColor = (c) => {
    setColor(c);
    setSize("");
    setQty(1);
  };

  const chooseSize = (s) => {
    setSize(s);
    setQty(1);
  };

  const addToCart = () => {
    if (!variant) return toast.error(t("product.selectSize"));
    add(
      {
        variantId: variant.id,
        slug: p.slug,
        name: p.name,
        size: variant.size,
        color: variant.color,
        price: variant.price,
        imageUrl: photos[0]?.url || null,
        stock: variant.stock,
      },
      qty,
    );
    toast.success(t("product.added"));
  };

  const optionClass = (selected) =>
    `min-w-12 rounded-lg border px-4 py-2 text-sm font-medium transition ${
      selected
        ? "border-ink bg-ink text-white"
        : "border-gray-300 hover:border-ink"
    }`;

  return (
    <div className="space-y-6">
      <Link
        to="/shop"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-ink"
      >
        <ArrowLeft size={16} /> {t("product.back")}
      </Link>

      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        {/* key: start from the first photo when another product opens */}
        <ProductGallery key={p.id} photos={photos} name={p.name} />

        <div className="space-y-6">
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">
              {p.category}
            </p>
            <h1 className="text-3xl font-black tracking-tight">{p.name}</h1>
            <p className="mt-2 text-2xl font-bold">{money(price)}</p>
          </div>

          {colors.length === 0 ? (
            <p className="rounded-lg bg-gray-100 p-4 text-sm text-gray-600">
              {t("product.unavailable")}
            </p>
          ) : (
            <>
              <div>
                <p className="mb-2 text-sm font-semibold">
                  {t("product.color")}: {activeColor}
                </p>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => chooseColor(c)}
                      className={optionClass(c === activeColor)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">
                  {t("product.size")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {sizeOptions.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      disabled={v.stock <= 0}
                      onClick={() => chooseSize(v.size)}
                      className={`${optionClass(v.size === size)} disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-300 disabled:line-through`}
                    >
                      {v.size}
                    </button>
                  ))}
                </div>
                {variant && (
                  <p
                    className={`mt-2 text-sm ${variant.stock <= 3 ? "font-semibold text-accent" : "text-gray-500"}`}
                  >
                    {variant.stock <= 3
                      ? t("product.onlyLeft", { n: num(variant.stock) })
                      : t("product.inStock")}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div
                  className="flex items-center rounded-lg border border-gray-300"
                  aria-label={t("product.quantity")}
                >
                  <button
                    type="button"
                    className="p-3"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-8 text-center font-semibold">
                    {num(qty)}
                  </span>
                  <button
                    type="button"
                    className="p-3"
                    onClick={() =>
                      setQty((q) => Math.min(variant?.stock || 1, q + 1))
                    }
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <Button
                  variant="accent"
                  className="flex-1 py-3 uppercase tracking-wide"
                  onClick={addToCart}
                >
                  {t("product.addToCart")}
                </Button>
              </div>
            </>
          )}

          {p.description && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-gray-600">
              {p.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

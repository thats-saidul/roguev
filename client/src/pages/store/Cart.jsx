// client/src/pages/store/Cart.jsx
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { money, num } from "../../lib/format";
import { Button, Card, Empty } from "../../components/ui";
import { cld } from "../../lib/cloudinary";

export default function Cart() {
  const { t } = useTranslation();
  const { items, update, remove, subtotal } = useCart();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="text-center">
        <Empty text={t("cart.empty")} />
        <Link to="/" className="font-semibold text-accent hover:underline">
          {t("cart.continue")}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <h1 className="text-2xl font-extrabold">{t("cart.title")}</h1>

        {items.map((i) => (
          <Card key={i.variantId} className="flex gap-4">
            {i.imageUrl ? (
              <img
                src={cld(i.imageUrl, { width: 200 })}
                alt={i.name}
                className="h-28 w-22 shrink-0 rounded-lg bg-gray-100 object-cover"
              />
            ) : (
              <div className="h-28 w-22 shrink-0 rounded-lg bg-gray-100" />
            )}

            <div className="flex flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <Link
                  to={`/product/${i.slug}`}
                  className="font-semibold hover:text-accent"
                >
                  {i.name}
                </Link>
                <p className="text-sm text-gray-500">
                  {i.color} / {i.size}
                </p>
                <p className="text-sm font-bold">{money(i.price)}</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-lg border border-gray-300">
                  <button
                    type="button"
                    className="p-2"
                    onClick={() => update(i.variantId, i.quantity - 1)}
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold">
                    {num(i.quantity)}
                  </span>
                  <button
                    type="button"
                    className="p-2"
                    onClick={() => update(i.variantId, i.quantity + 1)}
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => remove(i.variantId)}
                  className="flex items-center gap-1 text-sm text-red-600 hover:underline"
                >
                  <Trash2 size={14} /> {t("cart.remove")}
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="h-fit space-y-4">
        <h2 className="text-lg font-bold">{t("cart.summary")}</h2>
        <div className="flex justify-between text-sm">
          <span>{t("cart.subtotal")}</span>
          <span className="font-semibold">{money(subtotal)}</span>
        </div>
        <p className="text-xs text-gray-500">{t("cart.deliveryNote")}</p>
        <Button
          className="w-full py-3 uppercase tracking-wide"
          onClick={() => navigate("/checkout")}
        >
          {t("cart.checkout")}
        </Button>
      </Card>
    </div>
  );
}

// client/src/pages/store/Checkout.jsx
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { api, errorMessage } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { money, num, PHONE_REGEX } from "../../lib/format";
import { Button, Card, Field, Input, Textarea } from "../../components/ui";

// Display only. Must match DELIVERY_INSIDE_DHAKA / DELIVERY_OUTSIDE_DHAKA in server/.env
const DELIVERY = { inside_dhaka: 70, outside_dhaka: 130 };
const ZONES = [
  { value: "inside_dhaka", labelKey: "checkout.insideDhaka" },
  { value: "outside_dhaka", labelKey: "checkout.outsideDhaka" },
];

export default function Checkout() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    shippingName: user?.name || "",
    shippingPhone: user?.phone || "",
    shippingAddress: "",
    deliveryZone: "inside_dhaka",
    note: "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  if (items.length === 0) return <Navigate to="/cart" replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const delivery = DELIVERY[form.deliveryZone];

  const validateForm = () => {
    const e = {};
    if (form.shippingName.trim().length < 2)
      e.shippingName = t("checkout.errName");
    if (!PHONE_REGEX.test(form.shippingPhone.trim()))
      e.shippingPhone = t("checkout.errPhone");
    if (form.shippingAddress.trim().length < 10)
      e.shippingAddress = t("checkout.errAddress");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSaving(true);
    try {
      const { data } = await api.post("/orders", {
        ...form,
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      });
      toast.success(t("checkout.placed", { orderNo: data.order.orderNo }));
      navigate("/my-orders");
      clear();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={placeOrder} className="grid gap-8 lg:grid-cols-3">
      <Card className="space-y-4 lg:col-span-2">
        <h1 className="text-2xl font-extrabold">{t("checkout.title")}</h1>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("checkout.name")} error={errors.shippingName}>
            <Input value={form.shippingName} onChange={set("shippingName")} />
          </Field>
          <Field label={t("checkout.phone")} error={errors.shippingPhone}>
            <Input
              value={form.shippingPhone}
              onChange={set("shippingPhone")}
              placeholder="01XXXXXXXXX"
              inputMode="tel"
            />
          </Field>
        </div>

        <Field label={t("checkout.address")} error={errors.shippingAddress}>
          <Textarea
            value={form.shippingAddress}
            onChange={set("shippingAddress")}
          />
        </Field>

        <div>
          <p className="mb-2 text-sm font-medium text-gray-700">
            {t("checkout.area")}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {ZONES.map((z) => (
              <label
                key={z.value}
                className={`flex cursor-pointer items-center justify-between rounded-lg border p-3 text-sm ${
                  form.deliveryZone === z.value
                    ? "border-ink ring-2 ring-ink/10"
                    : "border-gray-300"
                }`}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="zone"
                    value={z.value}
                    checked={form.deliveryZone === z.value}
                    onChange={set("deliveryZone")}
                  />
                  {t(z.labelKey)}
                </span>
                <span className="font-semibold">
                  {money(DELIVERY[z.value])}
                </span>
              </label>
            ))}
          </div>
        </div>

        <Field label={t("checkout.note")}>
          <Textarea value={form.note} onChange={set("note")} />
        </Field>
      </Card>

      <Card className="h-fit space-y-3">
        <h2 className="text-lg font-bold">{t("checkout.yourOrder")}</h2>
        {items.map((i) => (
          <div key={i.variantId} className="flex justify-between gap-2 text-sm">
            <span>
              {i.name} ({i.color}/{i.size}) x {num(i.quantity)}
            </span>
            <span>{money(i.price * i.quantity)}</span>
          </div>
        ))}
        <hr className="border-gray-200" />
        <div className="flex justify-between text-sm">
          <span>{t("cart.subtotal")}</span>
          <span>{money(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>{t("checkout.delivery")}</span>
          <span>{money(delivery)}</span>
        </div>
        <div className="flex justify-between text-lg font-bold">
          <span>{t("checkout.total")}</span>
          <span>{money(subtotal + delivery)}</span>
        </div>
        <p className="rounded-lg bg-gray-100 p-2 text-xs text-gray-600">
          {t("checkout.cod")}
        </p>
        <Button
          type="submit"
          variant="accent"
          className="w-full py-3 uppercase tracking-wide"
          disabled={saving}
        >
          {saving ? t("checkout.placing") : t("checkout.place")}
        </Button>
      </Card>
    </form>
  );
}

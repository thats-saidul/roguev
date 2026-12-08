// client/src/pages/admin/NewOrder.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Search, X } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import { DELIVERY } from "../../lib/config";
import {
  isValidPhone,
  money,
  normalizePhone,
  num,
  PAYMENT_METHODS,
} from "../../lib/format";
import {
  Button,
  Card,
  Field,
  Input,
  PageHeader,
  Select,
  Textarea,
} from "../../components/ui";

const MANUAL_SOURCES = ["facebook", "instagram", "phone", "other"];

export default function NewOrder() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    source: "facebook",
    customerName: "",
    customerPhone: "",
    shippingAddress: "",
    deliveryCharge: DELIVERY.inside_dhaka,
    discount: 0,
    paidAmount: 0,
    paymentMethod: "cod",
    note: "",
    confirmNow: true,
  });
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) =>
    setForm({
      ...form,
      [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    });

  // When the phone is typed, fill in name and address of a returning customer
  const lookupCustomer = async () => {
    const phone = normalizePhone(form.customerPhone);
    if (!isValidPhone(phone)) return;
    try {
      const { data } = await api.get(`/admin/customers?search=${phone}`);
      const c = data.customers.find((x) => x.phone === phone);
      if (!c) return;
      setForm((f) => ({
        ...f,
        customerName: f.customerName || c.name,
        shippingAddress: f.shippingAddress || c.address || "",
      }));
      toast(
        t("newOrder.returning", {
          orders: num(c.order_count),
          returns: num(c.return_count),
        }),
        {
          icon: c.return_count > 0 ? "!" : "i",
        },
      );
    } catch {
      /* lookup is optional */
    }
  };

  const findProducts = async () => {
    try {
      const { data } = await api.get(
        `/admin/variants?search=${encodeURIComponent(search)}`,
      );
      setResults(data.variants);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const addItem = (v) => {
    if (v.stock <= 0) return toast.error(t("newOrder.outOfStock"));
    if (items.some((i) => i.variantId === v.id))
      return toast(t("newOrder.alreadyAdded"));
    setItems([
      ...items,
      {
        variantId: v.id,
        label: `${v.product_name} - ${v.color}/${v.size}`,
        price: v.price,
        stock: v.stock,
        quantity: 1,
      },
    ]);
  };

  const setQty = (variantId, quantity) =>
    setItems(
      items.map((i) =>
        i.variantId === variantId
          ? { ...i, quantity: Math.max(1, Math.min(i.stock, quantity || 1)) }
          : i,
      ),
    );

  const removeItem = (variantId) =>
    setItems(items.filter((i) => i.variantId !== variantId));

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const total =
    subtotal + Number(form.deliveryCharge || 0) - Number(form.discount || 0);
  const due = total - Number(form.paidAmount || 0);

  const submit = async (e) => {
    e.preventDefault();
    if (items.length === 0) return toast.error(t("newOrder.errItems"));
    if (!isValidPhone(form.customerPhone))
      return toast.error(t("newOrder.errPhone"));

    setSaving(true);
    try {
      const { data } = await api.post("/admin/orders", {
        ...form,
        customerPhone: normalizePhone(form.customerPhone),
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      });
      toast.success(t("newOrder.created", { orderNo: data.order.orderNo }));
      navigate(`/admin/orders/${data.order.id}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <PageHeader title={t("newOrder.title")} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Customer */}
          <Card className="space-y-4">
            <h2 className="font-bold">{t("newOrder.customer")}</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={t("newOrder.source")}>
                <Select value={form.source} onChange={set("source")}>
                  {MANUAL_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {t(`source.${s}`)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("newOrder.phone")}>
                <Input
                  value={form.customerPhone}
                  onChange={set("customerPhone")}
                  onBlur={lookupCustomer}
                  placeholder="01XXXXXXXXX"
                  inputMode="tel"
                />
              </Field>
              <Field label={t("newOrder.name")}>
                <Input
                  value={form.customerName}
                  onChange={set("customerName")}
                />
              </Field>
            </div>
            <Field label={t("newOrder.address")}>
              <Textarea
                value={form.shippingAddress}
                onChange={set("shippingAddress")}
              />
            </Field>
          </Card>

          {/* Products */}
          <Card className="space-y-4">
            <h2 className="font-bold">{t("newOrder.products")}</h2>
            <div className="flex gap-2">
              <Input
                placeholder={t("newOrder.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault(); // do not submit the whole order form
                    findProducts();
                  }
                }}
              />
              <Button type="button" variant="outline" onClick={findProducts}>
                <Search size={16} /> {t("newOrder.find")}
              </Button>
            </div>

            {results && results.length === 0 && (
              <p className="text-sm text-gray-500">{t("newOrder.noResults")}</p>
            )}
            {results && results.length > 0 && (
              <ul className="max-h-60 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200 text-sm">
                {results.map((v) => (
                  <li key={v.id}>
                    <button
                      type="button"
                      onClick={() => addItem(v)}
                      className="flex w-full flex-wrap justify-between gap-2 px-3 py-2 text-left hover:bg-gray-50"
                    >
                      <span>
                        {v.product_name} - {v.color}/{v.size}
                        <span className="ml-2 text-xs text-gray-400">
                          {v.sku}
                        </span>
                      </span>
                      <span
                        className={
                          v.stock <= 0 ? "text-red-600" : "text-gray-600"
                        }
                      >
                        {money(v.price)} -{" "}
                        {v.stock <= 0
                          ? t("newOrder.outOfStock")
                          : t("newOrder.inStock", { n: num(v.stock) })}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {items.length > 0 && (
              <table className="w-full text-sm">
                <tbody className="divide-y divide-gray-100">
                  {items.map((i) => (
                    <tr key={i.variantId}>
                      <td className="py-2 pr-2">{i.label}</td>
                      <td className="w-24 py-2">
                        <Input
                          type="number"
                          min="1"
                          max={i.stock}
                          value={i.quantity}
                          onChange={(e) =>
                            setQty(i.variantId, Number(e.target.value))
                          }
                        />
                      </td>
                      <td className="py-2 text-right">
                        {money(i.price * i.quantity)}
                      </td>
                      <td className="py-2 pl-2 text-right">
                        <button
                          type="button"
                          className="text-red-600"
                          onClick={() => removeItem(i.variantId)}
                        >
                          <X size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>

        {/* Payment */}
        <Card className="h-fit space-y-4">
          <h2 className="font-bold">{t("newOrder.payment")}</h2>

          <div className="flex flex-wrap gap-2 text-xs">
            {[
              ["checkout.insideDhaka", DELIVERY.inside_dhaka],
              ["checkout.outsideDhaka", DELIVERY.outside_dhaka],
            ].map(([labelKey, amount]) => (
              <button
                key={labelKey}
                type="button"
                onClick={() => setForm({ ...form, deliveryCharge: amount })}
                className={`rounded-full border px-3 py-1 ${
                  Number(form.deliveryCharge) === amount
                    ? "border-ink bg-ink text-white"
                    : "border-gray-300"
                }`}
              >
                {t(labelKey)} {money(amount)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label={t("newOrder.deliveryCharge")}>
              <Input
                type="number"
                min="0"
                value={form.deliveryCharge}
                onChange={set("deliveryCharge")}
              />
            </Field>
            <Field label={t("newOrder.discount")}>
              <Input
                type="number"
                min="0"
                value={form.discount}
                onChange={set("discount")}
              />
            </Field>
            <Field label={t("newOrder.advance")}>
              <Input
                type="number"
                min="0"
                value={form.paidAmount}
                onChange={set("paidAmount")}
              />
            </Field>
            <Field label={t("newOrder.method")}>
              <Select
                value={form.paymentMethod}
                onChange={set("paymentMethod")}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {t(`payMethod.${m}`)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label={t("newOrder.note")}>
            <Textarea value={form.note} onChange={set("note")} />
          </Field>

          <div className="space-y-1 border-t border-gray-100 pt-3 text-sm">
            <div className="flex justify-between">
              <span>{t("newOrder.subtotal")}</span>
              <span>{money(subtotal)}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span>{t("newOrder.total")}</span>
              <span>{money(total)}</span>
            </div>
            <div className="flex justify-between font-bold text-accent">
              <span>{t("newOrder.codDue")}</span>
              <span>{money(due)}</span>
            </div>
          </div>

          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={form.confirmNow}
              onChange={set("confirmNow")}
            />
            {t("newOrder.confirmNow")}
          </label>

          <Button type="submit" className="w-full py-3" disabled={saving}>
            {saving ? t("newOrder.creating") : t("newOrder.create")}
          </Button>
        </Card>
      </div>
    </form>
  );
}

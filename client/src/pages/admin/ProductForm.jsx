// client/src/pages/admin/ProductForm.jsx
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { ArrowLeft, Plus } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import { useFetch } from "../../lib/useFetch";
import { DEPARTMENTS, money, num } from "../../lib/format";
import {
  Button,
  Card,
  ErrorBox,
  Field,
  Input,
  PageHeader,
  Select,
  Spinner,
  Textarea,
} from "../../components/ui";

const emptyVariant = {
  size: "",
  color: "",
  sku: "",
  price: "",
  stock: 0,
  lowStockThreshold: 5,
};
const emptyProduct = {
  name: "",
  description: "",
  category: "",
  department: "",
  basePrice: "",
  imageUrl: "",
  isActive: true,
};

const toForm = (p) => ({
  name: p.name,
  description: p.description || "",
  category: p.category || "",
  department: p.department || "",
  basePrice: p.base_price,
  imageUrl: p.image_url || "",
  isActive: Boolean(p.is_active),
});

// Shared fields for both "add" and "edit"
function ProductFields({ form, setForm }) {
  const { t } = useTranslation();
  const set = (key) => (e) =>
    setForm({
      ...form,
      [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    });

  return (
    <Card className="grid gap-4 sm:grid-cols-2">
      <Field label={t("productForm.name")}>
        <Input required value={form.name} onChange={set("name")} />
      </Field>
      <Field label={t("productForm.category")}>
        <Input
          value={form.category}
          onChange={set("category")}
          placeholder={t("productForm.categoryHint")}
        />
      </Field>
      <Field label={t("dept.label")}>
        <Select value={form.department} onChange={set("department")}>
          <option value="">{t("dept.none")}</option>
          {DEPARTMENTS.map((d) => (
            <option key={d} value={d}>
              {t(`dept.${d}`)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t("productForm.basePrice")}>
        <Input
          type="number"
          min="1"
          required
          value={form.basePrice}
          onChange={set("basePrice")}
        />
      </Field>
      <Field label={t("productForm.imageUrl")}>
        <Input
          value={form.imageUrl}
          onChange={set("imageUrl")}
          placeholder="https://..."
        />
        <span className="block text-xs text-gray-500">
          {t("productForm.imageNote")}
        </span>
      </Field>
      <div className="sm:col-span-2">
        <Field label={t("productForm.description")}>
          <Textarea value={form.description} onChange={set("description")} />
        </Field>
      </div>
      <div className="flex items-center justify-between gap-4 sm:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={set("isActive")}
          />
          {t("productForm.active")}
        </label>
        {form.imageUrl && (
          <img
            src={form.imageUrl}
            alt=""
            className="h-20 w-16 rounded object-cover"
          />
        )}
      </div>
    </Card>
  );
}

// ---------- Add a new product ----------
function NewProduct() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyProduct);
  const [variants, setVariants] = useState([{ ...emptyVariant }]);
  const [saving, setSaving] = useState(false);

  const setVariant = (index, key, value) =>
    setVariants(
      variants.map((v, i) => (i === index ? { ...v, [key]: value } : v)),
    );

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const filled = variants.filter((v) => v.size.trim() && v.color.trim());
      const { data } = await api.post("/admin/products", {
        ...form,
        variants: filled,
      });
      toast.success(t("productForm.created"));
      navigate(`/admin/products/${data.product.id}`, { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <ProductFields form={form} setForm={setForm} />

      <Card className="space-y-3">
        <h2 className="font-bold">{t("productForm.variants")}</h2>
        {variants.map((v, i) => (
          <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-6">
            <Input
              placeholder={t("productForm.size")}
              value={v.size}
              onChange={(e) => setVariant(i, "size", e.target.value)}
            />
            <Input
              placeholder={t("productForm.color")}
              value={v.color}
              onChange={(e) => setVariant(i, "color", e.target.value)}
            />
            <Input
              type="number"
              placeholder={t("productForm.priceOptional")}
              value={v.price}
              onChange={(e) => setVariant(i, "price", e.target.value)}
            />
            <Input
              type="number"
              min="0"
              placeholder={t("productForm.stock")}
              value={v.stock}
              onChange={(e) => setVariant(i, "stock", e.target.value)}
            />
            <Input
              placeholder={t("productForm.sku")}
              value={v.sku}
              onChange={(e) => setVariant(i, "sku", e.target.value)}
            />
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                setVariants(variants.filter((_, idx) => idx !== i))
              }
            >
              {t("productForm.remove")}
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() => setVariants([...variants, { ...emptyVariant }])}
        >
          <Plus size={16} /> {t("productForm.addRow")}
        </Button>
      </Card>

      <Button type="submit" disabled={saving}>
        {saving ? t("productForm.saving") : t("productForm.create")}
      </Button>
    </form>
  );
}

// ---------- Edit an existing product ----------
function EditProduct({ id }) {
  const { data, error, reload } = useFetch(`/admin/products/${id}`);

  if (error) return <ErrorBox text={error} />;
  if (!data) return <Spinner />;

  const p = data.product;
  return (
    <div className="space-y-6">
      {/* Re-created only when the product itself is saved, not when stock changes */}
      <ProductDetailsForm key={p.updated_at} product={p} />
      <VariantManager product={p} reload={reload} />
    </div>
  );
}

function ProductDetailsForm({ product }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(() => toForm(product));
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/admin/products/${product.id}`, form);
      toast.success(t("productForm.saved"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <ProductFields form={form} setForm={setForm} />
      <Button type="submit" disabled={saving}>
        {saving ? t("productForm.saving") : t("productForm.saveChanges")}
      </Button>
    </form>
  );
}

function VariantManager({ product, reload }) {
  const { t } = useTranslation();
  const [adjust, setAdjust] = useState({}); // { [variantId]: "10" }
  const [extra, setExtra] = useState({ ...emptyVariant });

  const call = async (request, successMessage) => {
    try {
      await request();
      toast.success(successMessage);
      reload();
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    }
  };

  const applyStock = async (variantId) => {
    const change = Number(adjust[variantId]);
    if (!change) return toast.error(t("productForm.adjustHint"));
    const ok = await call(
      () =>
        api.post(`/admin/variants/${variantId}/stock`, {
          change,
          type: change > 0 ? "restock" : "adjustment",
        }),
      t("productForm.stockUpdated"),
    );
    if (ok) setAdjust({ ...adjust, [variantId]: "" });
  };

  const toggleVariant = (v) =>
    call(
      () =>
        api.put(`/admin/variants/${v.id}`, {
          size: v.size,
          color: v.color,
          sku: v.sku,
          price: v.price,
          lowStockThreshold: v.low_stock_threshold,
          isActive: !v.is_active,
        }),
      t("productForm.saved"),
    );

  const addVariant = async () => {
    const ok = await call(
      () => api.post(`/admin/products/${product.id}/variants`, extra),
      t("productForm.variantAdded"),
    );
    if (ok) setExtra({ ...emptyVariant });
  };

  return (
    <Card className="space-y-4 overflow-x-auto">
      <h2 className="font-bold">{t("productForm.variantsStock")}</h2>

      <table className="w-full min-w-175 text-left text-sm">
        <thead className="text-xs uppercase text-gray-500">
          <tr>
            <th className="py-2">{t("productForm.colVariant")}</th>
            <th className="py-2">{t("productForm.colSku")}</th>
            <th className="py-2">{t("productForm.colPrice")}</th>
            <th className="py-2">{t("productForm.colStock")}</th>
            <th className="py-2">{t("productForm.colAdjust")}</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {product.variants.map((v) => (
            <tr key={v.id} className={v.is_active ? "" : "opacity-50"}>
              <td className="py-2 font-semibold">
                {v.color} / {v.size}
              </td>
              <td className="py-2 text-xs">{v.sku}</td>
              <td className="py-2">{money(v.price ?? product.base_price)}</td>
              <td
                className={`py-2 font-bold ${v.stock <= v.low_stock_threshold ? "text-red-600" : ""}`}
              >
                {num(v.stock)}
              </td>
              <td className="py-2">
                <div className="flex gap-2">
                  <div className="w-24">
                    <Input
                      type="number"
                      placeholder={t("productForm.adjustPlaceholder")}
                      value={adjust[v.id] ?? ""}
                      onChange={(e) =>
                        setAdjust({ ...adjust, [v.id]: e.target.value })
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => applyStock(v.id)}
                  >
                    {t("productForm.apply")}
                  </Button>
                </div>
              </td>
              <td className="py-2 text-right">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => toggleVariant(v)}
                >
                  {v.is_active ? t("productForm.hide") : t("productForm.show")}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="grid grid-cols-2 gap-2 border-t border-gray-100 pt-4 sm:grid-cols-5">
        <Input
          placeholder={t("productForm.size")}
          value={extra.size}
          onChange={(e) => setExtra({ ...extra, size: e.target.value })}
        />
        <Input
          placeholder={t("productForm.color")}
          value={extra.color}
          onChange={(e) => setExtra({ ...extra, color: e.target.value })}
        />
        <Input
          type="number"
          placeholder={t("productForm.priceOptional")}
          value={extra.price}
          onChange={(e) => setExtra({ ...extra, price: e.target.value })}
        />
        <Input
          type="number"
          min="0"
          placeholder={t("productForm.stock")}
          value={extra.stock}
          onChange={(e) => setExtra({ ...extra, stock: e.target.value })}
        />
        <Button type="button" onClick={addVariant}>
          <Plus size={16} /> {t("productForm.addVariant")}
        </Button>
      </div>
    </Card>
  );
}

export default function ProductForm() {
  const { t } = useTranslation();
  const { id } = useParams();

  return (
    <div className="space-y-6">
      <Link
        to="/admin/products"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-ink"
      >
        <ArrowLeft size={16} /> {t("productForm.back")}
      </Link>
      <PageHeader
        title={id ? t("productForm.editTitle") : t("productForm.addTitle")}
      />
      {id ? <EditProduct id={id} /> : <NewProduct />}
    </div>
  );
}

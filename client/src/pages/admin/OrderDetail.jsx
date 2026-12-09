// client/src/pages/admin/OrderDetail.jsx
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { ArrowLeft, PackageCheck } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import { useFetch } from "../../lib/useFetch";
import { useAuth } from "../../context/AuthContext";
import {
  COURIERS,
  dateTime,
  money,
  NEXT_STATUS,
  num,
  PAYMENT_METHODS,
} from "../../lib/format";
import {
  Button,
  Card,
  ErrorBox,
  Field,
  Input,
  Select,
  Spinner,
  StatusBadge,
} from "../../components/ui";

const ACTION_STYLE = {
  confirmed: "primary",
  shipped: "primary",
  delivered: "primary",
  returned: "outline",
  cancelled: "danger",
};

function Row({ label, value, bold = false }) {
  return (
    <div className={`flex justify-between ${bold ? "font-bold" : ""}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

// Loads the order. OrderView is re-created (key changes) whenever the order changes,
// so its form fields always start from the latest saved values.
export default function OrderDetail() {
  const { id } = useParams();
  const { data, error, reload } = useFetch(`/admin/orders/${id}`);

  if (error) return <ErrorBox text={error} />;
  if (!data || String(data.order.id) !== id) return <Spinner />;

  const o = data.order;
  return (
    <OrderView
      key={`${o.updated_at}-${o.history.length}`}
      data={data}
      reload={reload}
    />
  );
}

function OrderView({ data, reload }) {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();
  const { order: o, customerStats: stats } = data;

  const [courier, setCourier] = useState({
    courierName: o.courier_name || "",
    trackingId: o.tracking_id || "",
  });
  const [pay, setPay] = useState({
    deliveryCharge: o.delivery_charge,
    discount: o.discount,
    paidAmount: o.paid_amount,
    paymentMethod: o.payment_method,
  });
  const [busy, setBusy] = useState(false);

  const run = async (request, successMessage) => {
    setBusy(true);
    try {
      await request();
      toast.success(successMessage);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = (status) => {
    const body = { status };
    if (status === "cancelled" && !window.confirm(t("order.confirmCancel")))
      return;
    if (status === "shipped") {
      if (!courier.courierName.trim())
        return toast.error(t("order.writeCourierFirst"));
      Object.assign(body, courier);
    }
    if (status === "returned")
      body.returnReceived = window.confirm(t("order.confirmReturn"));
    run(
      () => api.patch(`/admin/orders/${o.id}/status`, body),
      t("order.statusUpdated"),
    );
  };

  const previewTotal =
    o.subtotal + Number(pay.deliveryCharge || 0) - Number(pay.discount || 0);
  const previewDue = previewTotal - Number(pay.paidAmount || 0);

  return (
    <div className="space-y-6">
      {/* Header with status actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-ink"
          >
            <ArrowLeft size={16} /> {t("order.back")}
          </Link>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-extrabold">
            {o.order_no} <StatusBadge status={o.status} />
          </h1>
          <p className="text-sm text-gray-500">
            {dateTime(o.created_at)} - {t("order.source")}:{" "}
            {t(`source.${o.source}`)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {NEXT_STATUS[o.status].map((s) => (
            <Button
              key={s}
              variant={ACTION_STYLE[s]}
              disabled={busy}
              onClick={() => changeStatus(s)}
            >
              {t(`order.action.${s}`)}
            </Button>
          ))}
          {o.status === "returned" && !o.return_received && (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() =>
                run(
                  () => api.patch(`/admin/orders/${o.id}/return-received`),
                  t("order.stockBack"),
                )
              }
            >
              <PackageCheck size={16} /> {t("order.returnReceived")}
            </Button>
          )}
        </div>
      </div>

      {o.status === "returned" && !o.return_received && (
        <p className="rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-800">
          {t("order.returnPending")}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Items and totals */}
          <Card>
            <h2 className="mb-3 font-bold">{t("order.items")}</h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gray-100">
                {o.items.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2">
                      {i.product_name}
                      <span className="block text-xs text-gray-500">
                        {i.color} / {i.size}
                      </span>
                    </td>
                    <td className="py-2 text-center">
                      {money(i.unit_price)} x {num(i.quantity)}
                    </td>
                    <td className="py-2 text-right font-semibold">
                      {money(i.line_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm">
              <Row label={t("order.subtotal")} value={money(o.subtotal)} />
              <Row
                label={t("order.delivery")}
                value={money(o.delivery_charge)}
              />
              <Row
                label={t("order.discount")}
                value={`- ${money(o.discount)}`}
              />
              <Row label={t("order.total")} value={money(o.total)} bold />
              <Row label={t("order.paid")} value={money(o.paid_amount)} />
              <Row label={t("order.due")} value={money(o.due_amount)} bold />
            </div>
          </Card>

          {/* Courier */}
          <Card>
            <h2 className="mb-3 font-bold">{t("order.courier")}</h2>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Field label={t("order.courierName")}>
                <Input
                  list="couriers"
                  value={courier.courierName}
                  onChange={(e) =>
                    setCourier({ ...courier, courierName: e.target.value })
                  }
                />
                <datalist id="couriers">
                  {COURIERS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
              <Field label={t("order.trackingId")}>
                <Input
                  value={courier.trackingId}
                  onChange={(e) =>
                    setCourier({ ...courier, trackingId: e.target.value })
                  }
                />
              </Field>
              <Button
                variant="outline"
                disabled={busy || !courier.courierName.trim()}
                onClick={() =>
                  run(
                    () => api.patch(`/admin/orders/${o.id}/shipping`, courier),
                    t("order.courierSaved"),
                  )
                }
              >
                {t("common.save")}
              </Button>
            </div>
          </Card>

          {/* Payment */}
          <Card>
            <h2 className="mb-3 font-bold">{t("order.payment")}</h2>
            <div className="grid gap-3 sm:grid-cols-4">
              <Field label={t("order.deliveryCharge")}>
                <Input
                  type="number"
                  min="0"
                  value={pay.deliveryCharge}
                  onChange={(e) =>
                    setPay({ ...pay, deliveryCharge: e.target.value })
                  }
                />
              </Field>
              <Field label={t("order.discount")}>
                <Input
                  type="number"
                  min="0"
                  value={pay.discount}
                  onChange={(e) => setPay({ ...pay, discount: e.target.value })}
                />
              </Field>
              <Field label={t("order.advance")}>
                <Input
                  type="number"
                  min="0"
                  value={pay.paidAmount}
                  onChange={(e) =>
                    setPay({ ...pay, paidAmount: e.target.value })
                  }
                />
              </Field>
              <Field label={t("order.method")}>
                <Select
                  value={pay.paymentMethod}
                  onChange={(e) =>
                    setPay({ ...pay, paymentMethod: e.target.value })
                  }
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {t(`payMethod.${m}`)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <p>
                {t("order.newTotal")}: <b>{money(previewTotal)}</b> -{" "}
                {t("order.due")}: <b>{money(previewDue)}</b>
              </p>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  run(
                    () => api.patch(`/admin/orders/${o.id}/payment`, pay),
                    t("order.paymentUpdated"),
                  )
                }
              >
                {t("order.updatePayment")}
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Customer */}
          <Card className="space-y-1 text-sm">
            <h2 className="mb-2 font-bold">{t("order.customer")}</h2>
            {/* The customer page is admin only */}
            {isAdmin ? (
              <Link
                to={`/admin/customers/${o.customer_id}`}
                className="font-semibold hover:text-accent"
              >
                {o.shipping_name}
              </Link>
            ) : (
              <p className="font-semibold">{o.shipping_name}</p>
            )}
            <p>
              <a
                href={`tel:${o.shipping_phone}`}
                className="text-blue-600 hover:underline"
              >
                {o.shipping_phone}
              </a>
            </p>
            <p className="text-gray-600">{o.shipping_address}</p>
            {o.note && (
              <p className="mt-2 rounded bg-yellow-50 p-2 text-gray-700">
                {o.note}
              </p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3 text-xs">
              <p>
                {t("order.totalOrders")}: <b>{num(stats.total_orders)}</b>
              </p>
              <p>
                {t("order.delivered")}: <b>{num(stats.delivered)}</b>
              </p>
              <p
                className={
                  stats.returned > 0 ? "font-semibold text-orange-600" : ""
                }
              >
                {t("order.returned")}: <b>{num(stats.returned)}</b>
              </p>
              <p>
                {t("order.cancelled")}: <b>{num(stats.cancelled)}</b>
              </p>
            </div>
          </Card>

          {/* History */}
          <Card>
            <h2 className="mb-3 font-bold">{t("order.history")}</h2>
            <ol className="space-y-3 border-l-2 border-gray-200 pl-4 text-sm">
              {o.history.map((h) => (
                <li key={h.id}>
                  <p className="font-semibold">
                    {h.from_status && h.from_status !== h.to_status
                      ? `${t(`status.${h.from_status}`)} -> ${t(`status.${h.to_status}`)}`
                      : t(`status.${h.to_status}`)}
                  </p>
                  {h.note && <p className="text-gray-600">{h.note}</p>}
                  <p className="text-xs text-gray-500">
                    {dateTime(h.created_at)}
                    {h.changed_by_name && ` - ${h.changed_by_name}`}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}

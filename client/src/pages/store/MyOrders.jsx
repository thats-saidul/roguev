// client/src/pages/store/MyOrders.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { api, errorMessage } from "../../lib/api";
import { useFetch } from "../../lib/useFetch";
import { dateTime, money, num } from "../../lib/format";
import {
  Button,
  Card,
  Empty,
  ErrorBox,
  Spinner,
  StatusBadge,
} from "../../components/ui";

const STEPS = ["new", "confirmed", "shipped", "delivered"];

export default function MyOrders() {
  const { t } = useTranslation();
  const { data, loading, error, reload } = useFetch("/orders");

  const cancel = async (id) => {
    if (!window.confirm(t("myOrders.cancelConfirm"))) return;
    try {
      await api.patch(`/orders/${id}/cancel`);
      toast.success(t("myOrders.cancelled"));
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorBox text={error} />;

  if (data.orders.length === 0) {
    return (
      <div className="text-center">
        <Empty text={t("myOrders.empty")} />
        <Link to="/" className="font-semibold text-accent hover:underline">
          {t("myOrders.startShopping")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">{t("myOrders.title")}</h1>

      {data.orders.map((o) => {
        const stepIndex = STEPS.indexOf(o.status);
        return (
          <Card key={o.id} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold">{o.order_no}</p>
                <p className="text-xs text-gray-500">
                  {dateTime(o.created_at)}
                </p>
              </div>
              <StatusBadge status={o.status} />
            </div>

            {/* Progress bar, hidden for cancelled and returned orders */}
            {stepIndex >= 0 && (
              <div className="grid grid-cols-4 gap-1">
                {STEPS.map((s, i) => (
                  <div key={s}>
                    <div
                      className={`h-1.5 rounded-full ${i <= stepIndex ? "bg-ink" : "bg-gray-200"}`}
                    />
                    <p className="mt-1 text-center text-[11px] text-gray-500">
                      {t(`status.${s}`)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <ul className="space-y-1 text-sm">
              {o.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-2">
                  <span>
                    {i.product_name} ({i.color}/{i.size}) x {num(i.quantity)}
                  </span>
                  <span>{money(i.line_total)}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-sm">
              <div>
                <p>
                  {t("myOrders.total")}: <b>{money(o.total)}</b> &middot;{" "}
                  {t("myOrders.due")}: <b>{money(o.due_amount)}</b>
                </p>
                {o.courier_name && (
                  <p className="text-gray-500">
                    {t("myOrders.courier")}: {o.courier_name}
                    {o.tracking_id &&
                      ` · ${t("myOrders.tracking")}: ${o.tracking_id}`}
                  </p>
                )}
              </div>
              {o.status === "new" && (
                <Button variant="outline" onClick={() => cancel(o.id)}>
                  {t("myOrders.cancel")}
                </Button>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

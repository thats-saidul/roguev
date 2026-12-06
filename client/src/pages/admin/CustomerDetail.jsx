// client/src/pages/admin/CustomerDetail.jsx
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { useFetch } from "../../lib/useFetch";
import { dateTime, money, num } from "../../lib/format";
import {
  Card,
  Empty,
  ErrorBox,
  Spinner,
  StatusBadge,
} from "../../components/ui";

export default function CustomerDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { data, error } = useFetch(`/admin/customers/${id}`);

  if (error) return <ErrorBox text={error} />;
  if (!data) return <Spinner />;

  const { customer: c, orders } = data;
  const returns = orders.filter((o) => o.status === "returned").length;
  const spent = orders
    .filter((o) => o.status === "delivered")
    .reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-6">
      <Link
        to="/admin/customers"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-ink"
      >
        <ArrowLeft size={16} /> {t("customers.back")}
      </Link>

      <Card className="flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">{c.name}</h1>
          <a href={`tel:${c.phone}`} className="text-blue-600 hover:underline">
            {c.phone}
          </a>
          {c.address && <p className="text-sm text-gray-600">{c.address}</p>}
        </div>
        <div className="grid grid-cols-3 gap-6 text-center">
          <div>
            <p className="text-2xl font-bold">{num(orders.length)}</p>
            <p className="text-xs text-gray-500">{t("customers.orders")}</p>
          </div>
          <div>
            <p
              className={`text-2xl font-bold ${returns > 0 ? "text-orange-600" : ""}`}
            >
              {num(returns)}
            </p>
            <p className="text-xs text-gray-500">{t("customers.returns")}</p>
          </div>
          <div>
            <p className="text-2xl font-bold">{money(spent)}</p>
            <p className="text-xs text-gray-500">{t("customers.spent")}</p>
          </div>
        </div>
      </Card>

      <h2 className="text-lg font-bold">{t("customers.history")}</h2>
      {orders.length === 0 ? (
        <Empty text={t("customers.noOrders")} />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Card key={o.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  to={`/admin/orders/${o.id}`}
                  className="font-bold hover:text-accent"
                >
                  {o.order_no}
                </Link>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-gray-500">
                    {t(`source.${o.source}`)}
                  </span>
                  <StatusBadge status={o.status} />
                  <b>{money(o.total)}</b>
                </div>
              </div>
              <p className="text-xs text-gray-500">{dateTime(o.created_at)}</p>
              <p className="text-sm text-gray-700">
                {o.items
                  .map(
                    (i) =>
                      `${i.product_name} (${i.color}/${i.size}) x${i.quantity}`,
                  )
                  .join(", ")}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

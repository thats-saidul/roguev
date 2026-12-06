// client/src/pages/admin/Dashboard.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PlusCircle } from "lucide-react";
import { useFetch } from "../../lib/useFetch";
import {
  dateTime,
  money,
  num,
  ORDER_STATUSES,
  shortDate,
} from "../../lib/format";
import {
  Card,
  ErrorBox,
  PageHeader,
  Spinner,
  StatusBadge,
} from "../../components/ui";

const TONES = {
  default: "border-gray-200 bg-white",
  warn: "border-amber-300 bg-amber-50",
  alert: "border-red-300 bg-red-50",
};

function StatCard({ label, value, to, tone = "default" }) {
  const cls = `rounded-xl border p-4 shadow-sm ${TONES[tone]}`;
  const body = (
    <>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
    </>
  );
  return to ? (
    <Link to={to} className={`${cls} block transition hover:border-ink`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export default function Dashboard() {
  const { t } = useTranslation();
  const { data, error } = useFetch("/admin/dashboard");

  if (error) return <ErrorBox text={error} />;
  if (!data) return <Spinner />;

  const { summary, statusCounts, last7Days, lowStock, recentOrders } = data;
  const maxSales = Math.max(1, ...last7Days.map((d) => d.sales));

  const cards = [
    { label: t("dash.todayOrders"), value: num(summary.today_orders) },
    { label: t("dash.todaySales"), value: money(summary.today_sales) },
    {
      label: t("dash.monthDelivered"),
      value: money(summary.month_delivered_sales),
    },
    {
      label: t("dash.pending"),
      value: num(summary.pending_orders),
      to: "/admin/orders?status=new",
      tone: summary.pending_orders > 0 ? "warn" : "default",
    },
    {
      label: t("dash.inTransit"),
      value: num(summary.in_transit),
      to: "/admin/orders?status=shipped",
    },
    {
      label: t("dash.monthReturns"),
      value: num(summary.month_returns),
      to: "/admin/orders?status=returned",
    },
    { label: t("dash.codToCollect"), value: money(summary.cod_to_collect) },
    {
      label: t("dash.lowStockCount"),
      value: num(lowStock.length),
      tone: lowStock.length > 0 ? "alert" : "default",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={t("dash.title")}>
        <Link
          to="/admin/orders/new"
          className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white"
        >
          <PlusCircle size={16} /> {t("admin.nav.newOrder")}
        </Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <StatCard key={c.label} {...c} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 font-bold">{t("dash.salesChart")}</h2>
          <div className="flex h-44 items-end gap-2">
            {last7Days.map((d) => (
              <div
                key={d.day}
                className="flex h-full flex-1 flex-col justify-end"
                title={`${t("dash.ordersCount", { n: num(d.orders) })} - ${money(d.sales)}`}
              >
                <div
                  className="rounded-t-md bg-ink"
                  style={{
                    height: `${Math.max(2, (d.sales / maxSales) * 100)}%`,
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            {last7Days.map((d) => (
              <div
                key={d.day}
                className="flex-1 text-center text-[11px] leading-tight text-gray-500"
              >
                <p>{shortDate(d.day)}</p>
                <p className="font-semibold text-gray-700">{money(d.sales)}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 font-bold">{t("dash.ordersByStatus")}</h2>
          <ul className="space-y-2">
            {ORDER_STATUSES.map((s) => (
              <li key={s}>
                <Link
                  to={`/admin/orders?status=${s}`}
                  className="flex items-center justify-between rounded px-1 hover:bg-gray-50"
                >
                  <StatusBadge status={s} />
                  <span className="font-semibold">
                    {num(statusCounts[s] || 0)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-bold">{t("dash.lowStock")}</h2>
          {lowStock.length === 0 ? (
            <p className="text-sm text-gray-500">{t("dash.allGood")}</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {lowStock.map((v) => (
                <li key={v.id} className="flex justify-between gap-2 py-2">
                  <Link
                    to={`/admin/products/${v.product_id}`}
                    className="hover:text-accent"
                  >
                    {v.product_name} - {v.color}/{v.size}
                  </Link>
                  <span
                    className={`shrink-0 font-bold ${v.stock === 0 ? "text-red-600" : "text-amber-600"}`}
                  >
                    {t("dash.left", { n: num(v.stock) })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 font-bold">{t("dash.recentOrders")}</h2>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-gray-500">{t("dash.noOrders")}</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {recentOrders.map((o) => (
                <li
                  key={o.id}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <Link
                    to={`/admin/orders/${o.id}`}
                    className="hover:text-accent"
                  >
                    <b>{o.order_no}</b> - {o.shipping_name}
                    <span className="block text-xs text-gray-500">
                      {dateTime(o.created_at)} - {t(`source.${o.source}`)}
                    </span>
                  </Link>
                  <div className="shrink-0 text-right">
                    <StatusBadge status={o.status} />
                    <p className="font-semibold">{money(o.total)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

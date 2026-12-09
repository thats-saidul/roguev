// client/src/pages/admin/StaffDashboard.jsx
// Employee dashboard: today's work. No sales, profit or customer list.
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PackagePlus, PlusCircle } from "lucide-react";
import { useFetch } from "../../lib/useFetch";
import { useAuth } from "../../context/AuthContext";
import { dateTime, money, num } from "../../lib/format";
import { Card, ErrorBox, PageHeader, Spinner } from "../../components/ui";

function WorkCard({ label, value, to, highlight }) {
  return (
    <Link
      to={to}
      className={`block rounded-xl border p-4 shadow-sm transition hover:border-ink ${
        highlight ? "border-amber-300 bg-amber-50" : "border-gray-200 bg-white"
      }`}
    >
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{num(value)}</p>
    </Link>
  );
}

export default function StaffDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data, error } = useFetch("/admin/work-summary");

  if (error) return <ErrorBox text={error} />;
  if (!data) return <Spinner />;

  const { counts, mine, waiting, lowStock } = data;

  return (
    <div className="space-y-6">
      <PageHeader title={t("work.hello", { name: user?.name || "" })}>
        <Link
          to="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold"
        >
          <PackagePlus size={16} /> {t("work.addProduct")}
        </Link>
        <Link
          to="/admin/orders/new"
          className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white"
        >
          <PlusCircle size={16} /> {t("work.newOrder")}
        </Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <WorkCard
          label={t("work.toConfirm")}
          value={counts.to_confirm}
          to="/admin/orders?status=new"
          highlight={counts.to_confirm > 0}
        />
        <WorkCard
          label={t("work.toShip")}
          value={counts.to_ship}
          to="/admin/orders?status=confirmed"
        />
        <WorkCard
          label={t("work.inTransit")}
          value={counts.in_transit}
          to="/admin/orders?status=shipped"
        />
        <WorkCard
          label={t("work.returns")}
          value={counts.returns_to_receive}
          to="/admin/orders?status=returned"
        />
      </div>

      <Card className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
        <h2 className="font-bold">{t("work.myToday")}</h2>
        <span>{t("work.statusUpdates", { n: num(mine.status_updates) })}</span>
        <span>{t("work.ordersCreated", { n: num(mine.orders_created) })}</span>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-bold">{t("work.waiting")}</h2>
          {waiting.length === 0 ? (
            <p className="text-sm text-gray-500">{t("work.noWaiting")}</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {waiting.map((o) => (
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
                      {dateTime(o.created_at)} - {t(`source.${o.source}`)} -{" "}
                      {o.shipping_phone}
                    </span>
                  </Link>
                  <span className="shrink-0 font-semibold">
                    {money(o.total)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 font-bold">{t("work.lowStock")}</h2>
          {lowStock.length === 0 ? (
            <p className="text-sm text-gray-500">{t("work.allGood")}</p>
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
                    {t("work.left", { n: num(v.stock) })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

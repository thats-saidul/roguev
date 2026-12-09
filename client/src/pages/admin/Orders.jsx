// client/src/pages/admin/Orders.jsx
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Download, PlusCircle } from "lucide-react";
import { useFetch } from "../../lib/useFetch";
import { useAuth } from "../../context/AuthContext";
import { downloadFile, errorMessage } from "../../lib/api";
import {
  dateTime,
  money,
  num,
  ORDER_STATUSES,
  SOURCES,
} from "../../lib/format";
import {
  Button,
  Card,
  Empty,
  ErrorBox,
  PageHeader,
  Select,
  Spinner,
  StatusBadge,
} from "../../components/ui";
import SearchForm from "../../components/SearchForm";

export default function Orders() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAdmin } = useAuth(); // CSV export is for the admin only
  const [params, setParams] = useSearchParams();

  // All filters live in the URL, e.g. /admin/orders?status=shipped&page=2
  const status = params.get("status") || "";
  const source = params.get("source") || "";
  const search = params.get("search") || "";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const filters = new URLSearchParams();
  if (status) filters.set("status", status);
  if (source) filters.set("source", source);
  if (search) filters.set("search", search);

  const { data, loading, error } = useFetch(
    `/admin/orders?${filters}&page=${page}`,
  );

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, String(value));
    else next.delete(key);
    if (key !== "page") next.delete("page"); // new filter -> back to page 1
    setParams(next);
  };

  const exportCsv = () =>
    downloadFile(
      `/admin/export/orders.csv?${filters}`,
      "roguev-orders.csv",
    ).catch((err) => toast.error(errorMessage(err)));

  return (
    <div>
      <PageHeader title={t("orders.title")}>
        {isAdmin && (
          <Button variant="outline" onClick={exportCsv}>
            <Download size={16} /> {t("orders.export")}
          </Button>
        )}
        <Link
          to="/admin/orders/new"
          className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white"
        >
          <PlusCircle size={16} /> {t("admin.nav.newOrder")}
        </Link>
      </PageHeader>

      {/* Status tabs */}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {["", ...ORDER_STATUSES].map((s) => (
          <button
            key={s || "all"}
            type="button"
            onClick={() => setFilter("status", s)}
            className={`whitespace-nowrap rounded-full border px-3 py-1 text-sm ${
              status === s
                ? "border-ink bg-ink text-white"
                : "border-gray-300 bg-white hover:border-ink"
            }`}
          >
            {s ? t(`status.${s}`) : t("orders.all")}
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="sm:w-48">
          <Select
            value={source}
            onChange={(e) => setFilter("source", e.target.value)}
          >
            <option value="">{t("orders.allSources")}</option>
            {SOURCES.map((s) => (
              <option key={s} value={s}>
                {t(`source.${s}`)}
              </option>
            ))}
          </Select>
        </div>
        <SearchForm
          key={search}
          initial={search}
          placeholder={t("orders.searchPlaceholder")}
          onSearch={(value) => setFilter("search", value)}
        />
      </div>

      {error ? (
        <ErrorBox text={error} />
      ) : !data ? (
        <Spinner />
      ) : data.orders.length === 0 ? (
        <Empty text={t("orders.empty")} />
      ) : (
        <Card
          className={`overflow-x-auto p-0 transition ${loading ? "opacity-60" : ""}`}
        >
          <table className="w-full min-w-195 text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">{t("orders.colOrder")}</th>
                <th className="px-4 py-3">{t("orders.colCustomer")}</th>
                <th className="px-4 py-3">{t("orders.colSource")}</th>
                <th className="px-4 py-3">{t("orders.colStatus")}</th>
                <th className="px-4 py-3 text-right">{t("orders.colTotal")}</th>
                <th className="px-4 py-3 text-right">{t("orders.colDue")}</th>
                <th className="px-4 py-3">{t("orders.colCourier")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.orders.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => navigate(`/admin/orders/${o.id}`)}
                  className="cursor-pointer hover:bg-gray-50"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold">{o.order_no}</p>
                    <p className="text-xs text-gray-500">
                      {dateTime(o.created_at)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{o.shipping_name}</p>
                    <p className="text-xs text-gray-500">{o.shipping_phone}</p>
                  </td>
                  <td className="px-4 py-3">{t(`source.${o.source}`)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {money(o.total)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {money(o.due_amount)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {o.courier_name || "-"}
                    {o.tracking_id && (
                      <p className="text-gray-500">{o.tracking_id}</p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {data && data.pagination.pages > 1 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => setFilter("page", page - 1)}
          >
            {t("orders.prev")}
          </Button>
          <span>
            {t("orders.pageInfo", {
              page: num(data.pagination.page),
              pages: num(data.pagination.pages),
              total: num(data.pagination.total),
            })}
          </span>
          <Button
            variant="outline"
            disabled={page >= data.pagination.pages}
            onClick={() => setFilter("page", page + 1)}
          >
            {t("orders.next")}
          </Button>
        </div>
      )}
    </div>
  );
}

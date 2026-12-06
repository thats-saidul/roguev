// client/src/pages/admin/Customers.jsx
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useFetch } from "../../lib/useFetch";
import { dateTime, money, num } from "../../lib/format";
import {
  Card,
  Empty,
  ErrorBox,
  PageHeader,
  Spinner,
} from "../../components/ui";
import SearchForm from "../../components/SearchForm";

export default function Customers() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const search = params.get("search") || "";
  const { data, loading, error } = useFetch(
    `/admin/customers?search=${encodeURIComponent(search)}`,
  );

  const onSearch = (value) => setParams(value ? { search: value } : {});

  return (
    <div>
      <PageHeader title={t("customers.title")} />
      <div className="mb-4 flex">
        <SearchForm
          key={search}
          initial={search}
          placeholder={t("customers.searchPlaceholder")}
          onSearch={onSearch}
        />
      </div>

      {error ? (
        <ErrorBox text={error} />
      ) : !data ? (
        <Spinner />
      ) : data.customers.length === 0 ? (
        <Empty text={t("customers.empty")} />
      ) : (
        <Card
          className={`overflow-x-auto p-0 transition ${loading ? "opacity-60" : ""}`}
        >
          <table className="w-full min-w-160 text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">{t("customers.colCustomer")}</th>
                <th className="px-4 py-3">{t("customers.colOrders")}</th>
                <th className="px-4 py-3">{t("customers.colReturns")}</th>
                <th className="px-4 py-3">{t("customers.colSpent")}</th>
                <th className="px-4 py-3">{t("customers.colLast")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.customers.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link
                      to={`/admin/customers/${c.id}`}
                      className="font-semibold hover:text-accent"
                    >
                      {c.name}
                    </Link>
                    <p className="text-xs text-gray-500">
                      {c.phone}
                      {c.has_account ? ` - ${t("customers.hasAccount")}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3">{num(c.order_count)}</td>
                  <td
                    className={`px-4 py-3 ${c.return_count > 0 ? "font-semibold text-orange-600" : ""}`}
                  >
                    {num(c.return_count)}
                  </td>
                  <td className="px-4 py-3">{money(c.total_spent)}</td>
                  <td className="px-4 py-3 text-xs">
                    {dateTime(c.last_order_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

// client/src/pages/admin/Products.jsx
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Download, PlusCircle } from "lucide-react";
import { useFetch } from "../../lib/useFetch";
import { useAuth } from "../../context/AuthContext";
import { downloadFile, errorMessage } from "../../lib/api";
import { money, num } from "../../lib/format";
import { cld } from "../../lib/cloudinary";
import {
  Button,
  Card,
  Empty,
  ErrorBox,
  PageHeader,
  Spinner,
} from "../../components/ui";

export default function Products() {
  const { t } = useTranslation();
  const { data, error } = useFetch("/admin/products");
  const { isAdmin } = useAuth(); // stock CSV export is for the admin only

  const exportStock = () =>
    downloadFile("/admin/export/stock.csv", "roguev-stock.csv").catch((err) =>
      toast.error(errorMessage(err)),
    );

  return (
    <div>
      <PageHeader title={t("products.title")}>
        {isAdmin && (
          <Button variant="outline" onClick={exportStock}>
            <Download size={16} /> {t("products.exportStock")}
          </Button>
        )}
        <Link
          to="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white"
        >
          <PlusCircle size={16} /> {t("products.add")}
        </Link>
      </PageHeader>

      {error ? (
        <ErrorBox text={error} />
      ) : !data ? (
        <Spinner />
      ) : data.products.length === 0 ? (
        <Empty text={t("products.empty")} />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-160 text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">{t("products.colProduct")}</th>
                <th className="px-4 py-3">{t("products.colPrice")}</th>
                <th className="px-4 py-3">{t("products.colVariants")}</th>
                <th className="px-4 py-3">{t("products.colStock")}</th>
                <th className="px-4 py-3">{t("products.colStatus")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.products.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link
                      to={`/admin/products/${p.id}`}
                      className="flex items-center gap-3 font-semibold hover:text-accent"
                    >
                      {p.image_url ? (
                        <img
                          src={cld(p.image_url, { width: 120 })}
                          alt=""
                          className="h-12 w-10 rounded object-cover"
                        />
                      ) : (
                        <span className="h-12 w-10 rounded bg-gray-100" />
                      )}
                      <span>
                        {p.name}
                        <span className="block text-xs font-normal text-gray-500">
                          {p.category}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3">{money(p.base_price)}</td>
                  <td className="px-4 py-3">{num(p.variant_count)}</td>
                  <td className="px-4 py-3">
                    {num(p.total_stock)}
                    {p.low_stock_variants > 0 && (
                      <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-700">
                        {t("products.low", { n: num(p.low_stock_variants) })}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {p.is_active ? (
                      <span className="text-green-700">
                        {t("products.active")}
                      </span>
                    ) : (
                      <span className="text-gray-400">
                        {t("products.hidden")}
                      </span>
                    )}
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

// client/src/pages/admin/MyAccount.jsx
// Admin: can change name, email and password. Employee: name and password (email is set by the admin).
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import { PageHeader } from "../../components/ui";
import AccountSettings from "../../components/AccountSettings";

export default function MyAccount() {
  const { t } = useTranslation();
  const { user, isAdmin } = useAuth();

  return (
    <div>
      <PageHeader title={t("account.title")}>
        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
          {t(`account.roles.${user.role}`)}
        </span>
      </PageHeader>
      <AccountSettings canEditEmail={isAdmin} />
    </div>
  );
}

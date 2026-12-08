// client/src/pages/store/Login.jsx
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { errorMessage } from "../../lib/api";
import { Button, Card, Field, Input } from "../../components/ui";
import { DEMO_ADMIN, SHOW_DEMO } from "../../lib/config";

const DEMO_ACCOUNTS = [
  {
    labelKey: "auth.demoCustomer",
    email: "customer@roguev.com",
    password: "Customer@123",
  },
  {
    labelKey: "auth.demoAdmin",
    email: DEMO_ADMIN.email,
    password: DEMO_ADMIN.password,
  },
].filter((d) => d.email && d.password);

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(t("auth.welcome", { name: user.name }));
      const fallback = user.role === "customer" ? "/" : "/admin";
      navigate(location.state?.from || fallback, { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-4">
      <Card className="space-y-4 p-6">
        <h1 className="text-2xl font-extrabold">{t("auth.loginTitle")}</h1>
        <form onSubmit={submit} className="space-y-4">
          <Field label={t("auth.email")}>
            <Input
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
          <Field label={t("auth.password")}>
            <Input
              type="password"
              required
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>
          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? t("auth.loggingIn") : t("auth.loginBtn")}
          </Button>
        </form>
        <p className="text-center text-sm text-gray-500">
          {t("auth.newHere")}{" "}
          <Link
            to="/register"
            state={location.state}
            className="font-semibold text-accent hover:underline"
          >
            {t("auth.createAccount")}
          </Link>
        </p>
      </Card>

      {SHOW_DEMO && (
        <Card className="space-y-2 border-dashed bg-gray-50 text-sm">
          <p className="font-semibold">{t("auth.demoTitle")}</p>
          {DEMO_ACCOUNTS.map((d) => (
            <div
              key={d.email}
              className="flex items-center justify-between gap-2"
            >
              <span>
                <b>{t(d.labelKey)}:</b> {d.email} / {d.password}
              </span>
              <button
                type="button"
                onClick={() =>
                  setForm({ email: d.email, password: d.password })
                }
                className="shrink-0 font-semibold text-accent hover:underline"
              >
                {t("auth.useThis")}
              </button>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

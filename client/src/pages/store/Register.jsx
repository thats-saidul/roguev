// client/src/pages/store/Register.jsx
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { errorMessage } from "../../lib/api";
import { isValidPhone, normalizePhone } from "../../lib/format";
import { Button, Card, Field, Input } from "../../components/ui";

export default function Register() {
  const { t } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!isValidPhone(form.phone)) return toast.error(t("auth.errPhone"));
    if (form.password.length < 6) return toast.error(t("auth.errPassword"));

    setSaving(true);
    try {
      await register({ ...form, phone: normalizePhone(form.phone) });
      toast.success(t("auth.created"));
      navigate(location.state?.from || "/", { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-2xl font-extrabold">{t("auth.registerTitle")}</h1>
      <form onSubmit={submit} className="space-y-4">
        <Field label={t("auth.fullName")}>
          <Input
            required
            autoComplete="name"
            value={form.name}
            onChange={set("name")}
          />
        </Field>
        <Field label={t("auth.email")}>
          <Input
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={set("email")}
          />
        </Field>
        <Field label={t("auth.phone")}>
          <Input
            required
            inputMode="tel"
            placeholder="01XXXXXXXXX"
            value={form.phone}
            onChange={set("phone")}
          />
        </Field>
        <Field label={t("auth.password")}>
          <Input
            type="password"
            required
            autoComplete="new-password"
            value={form.password}
            onChange={set("password")}
          />
        </Field>
        <Button type="submit" className="w-full" disabled={saving}>
          {saving ? t("auth.creating") : t("auth.registerBtn")}
        </Button>
      </form>
      <p className="text-center text-sm text-gray-500">
        {t("auth.haveAccount")}{" "}
        <Link
          to="/login"
          state={location.state}
          className="font-semibold text-accent hover:underline"
        >
          {t("auth.loginBtn")}
        </Link>
      </p>
    </Card>
  );
}

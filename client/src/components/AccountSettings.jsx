// client/src/components/AccountSettings.jsx
// Profile + change password. Used by customers (/account) and by the admin panel (/admin/account).
import { useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { BadgeCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../lib/api";
import { isPasswordValid, isValidEmail } from "../lib/password";
import { Button, Card, Field, Input } from "./ui";
import { PasswordInput, PasswordStrength } from "./PasswordField";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10 sm:text-sm";

function ProfileForm({ user, canEditEmail }) {
  const { t } = useTranslation();
  const { updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user.name || "",
    email: user.email || "",
    currentPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const emailChanged =
    form.email.trim().toLowerCase() !== (user.email || "").toLowerCase();

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = t("account.errName");
    if (!isValidEmail(form.email)) errs.email = t("auth.errEmail");
    if (emailChanged && !form.currentPassword)
      errs.currentPassword = t("account.errCurrent");
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        currentPassword: form.currentPassword,
      });
      setForm((f) => ({ ...f, currentPassword: "" }));
      toast.success(t("account.profileSaved"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-4">
      <h2 className="text-lg font-bold">{t("account.profile")}</h2>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t("account.name")} error={errors.name}>
          <Input
            value={form.name}
            autoComplete="name"
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </Field>

        <Field label={t("account.email")} error={errors.email}>
          <Input
            type="email"
            value={form.email}
            autoComplete="email"
            disabled={!canEditEmail}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        {!canEditEmail && (
          <p className="-mt-2 text-xs text-gray-500">
            {t("account.emailByAdmin")}
          </p>
        )}

        {canEditEmail && emailChanged && (
          <Field
            label={t("account.currentPassword")}
            error={errors.currentPassword}
          >
            <PasswordInput
              autoComplete="current-password"
              value={form.currentPassword}
              onChange={(e) =>
                setForm({ ...form, currentPassword: e.target.value })
              }
              className={inputClass}
            />
          </Field>
        )}

        {user.phone && (
          <div className="space-y-1">
            <span className="text-sm font-medium text-gray-700">
              {t("account.phone")}
            </span>
            <p className="flex items-center gap-2 text-sm">
              {user.phone}
              {user.phoneVerified && (
                <span className="inline-flex items-center gap-1 text-green-700">
                  <BadgeCheck size={16} /> {t("account.verified")}
                </span>
              )}
            </p>
          </div>
        )}

        <Button type="submit" disabled={busy}>
          {busy ? t("auth.saving") : t("account.saveProfile")}
        </Button>
      </form>
    </Card>
  );
}

function PasswordForm() {
  const { t } = useTranslation();
  const { changePassword } = useAuth();
  const empty = { current: "", next: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.current) errs.current = t("account.errCurrent");
    if (!isPasswordValid(form.next)) errs.next = t("auth.errPassword");
    if (form.next !== form.confirm) errs.confirm = t("auth.errConfirm");
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    try {
      await changePassword(form.current, form.next);
      setForm(empty);
      toast.success(t("account.passwordChanged"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-4">
      <h2 className="text-lg font-bold">{t("account.passwordTitle")}</h2>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t("account.currentPassword")} error={errors.current}>
          <PasswordInput
            autoComplete="current-password"
            value={form.current}
            onChange={set("current")}
            className={inputClass}
          />
        </Field>
        <div>
          <Field label={t("account.newPassword")} error={errors.next}>
            <PasswordInput
              autoComplete="new-password"
              value={form.next}
              onChange={set("next")}
              className={inputClass}
            />
          </Field>
          <PasswordStrength password={form.next} />
        </div>
        <Field label={t("account.confirmPassword")} error={errors.confirm}>
          <PasswordInput
            autoComplete="new-password"
            value={form.confirm}
            onChange={set("confirm")}
            className={inputClass}
          />
        </Field>
        <Button type="submit" disabled={busy}>
          {busy ? t("auth.saving") : t("account.changePassword")}
        </Button>
      </form>
    </Card>
  );
}

export default function AccountSettings({ canEditEmail = true }) {
  const { user } = useAuth();
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* key: reset the form when the saved profile changes */}
      <ProfileForm
        key={`${user.name}-${user.email}`}
        user={user}
        canEditEmail={canEditEmail}
      />
      <PasswordForm />
    </div>
  );
}

// client/src/pages/admin/Employees.jsx
// Admin only: create employee accounts, edit them, turn access off/on, reset forgotten passwords.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { KeyRound, Pencil, Power, UserPlus } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import { useFetch } from "../../lib/useFetch";
import { dateTime, isValidPhone, normalizePhone } from "../../lib/format";
import {
  generatePassword,
  isPasswordValid,
  isValidEmail,
} from "../../lib/password";
import {
  Button,
  Card,
  Empty,
  ErrorBox,
  Field,
  Input,
  PageHeader,
  Spinner,
} from "../../components/ui";
import Modal from "../../components/Modal";
import { PasswordStrength } from "../../components/PasswordField";

// Checks name / email / phone (and password when given). Returns an errors object.
function useEmployeeValidation() {
  const { t } = useTranslation();
  return (form, { withPassword }) => {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = t("account.errName");
    if (!isValidEmail(form.email)) errs.email = t("auth.errEmail");
    if (form.phone.trim() && !isValidPhone(form.phone))
      errs.phone = t("auth.errPhone");
    if (withPassword && !isPasswordValid(form.password))
      errs.password = t("auth.errPassword");
    return errs;
  };
}

// Password box for the admin: visible text + "Generate" button, so it can be shared with the employee
function NewPasswordField({ value, onChange, error }) {
  const { t } = useTranslation();
  return (
    <div>
      <Field label={t("employees.password")} error={error}>
        <div className="flex gap-2">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            autoComplete="off"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => onChange(generatePassword())}
          >
            {t("employees.generate")}
          </Button>
        </div>
      </Field>
      <PasswordStrength password={value} />
    </div>
  );
}

function CreateForm({ onCreated, onCancel }) {
  const { t } = useTranslation();
  const validate = useEmployeeValidation();
  const [form, setForm] = useState(() => ({
    name: "",
    email: "",
    phone: "",
    password: generatePassword(),
  }));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(form, { withPassword: true });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    try {
      await api.post("/admin/employees", {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() ? normalizePhone(form.phone) : "",
        password: form.password,
      });
      toast.success(t("employees.created"), { duration: 6000 });
      onCreated();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mb-6">
      <h2 className="mb-4 text-lg font-bold">{t("employees.add")}</h2>
      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2" noValidate>
        <Field label={t("employees.name")} error={errors.name}>
          <Input value={form.name} onChange={set("name")} />
        </Field>
        <Field label={t("employees.email")} error={errors.email}>
          <Input
            type="email"
            value={form.email}
            onChange={set("email")}
            autoComplete="off"
          />
        </Field>
        <Field label={t("employees.phone")} error={errors.phone}>
          <Input
            value={form.phone}
            onChange={set("phone")}
            inputMode="tel"
            placeholder="01XXXXXXXXX"
          />
        </Field>
        <NewPasswordField
          value={form.password}
          onChange={(password) => setForm({ ...form, password })}
          error={errors.password}
        />
        <p className="text-sm text-gray-500 md:col-span-2">
          {t("employees.shareNote")}
        </p>
        <div className="flex gap-2 md:col-span-2">
          <Button type="submit" disabled={busy}>
            {busy ? t("employees.creating") : t("employees.create")}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel}>
            {t("employees.cancel")}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function EditDialog({ employee, onClose, onSaved }) {
  const { t } = useTranslation();
  const validate = useEmployeeValidation();
  const [form, setForm] = useState({
    name: employee.name,
    email: employee.email,
    phone: employee.phone || "",
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const save = async () => {
    const errs = validate(form, { withPassword: false });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setBusy(true);
    try {
      await api.patch(`/admin/employees/${employee.id}`, {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() ? normalizePhone(form.phone) : "",
      });
      toast.success(t("employees.saved"));
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={t("employees.editTitle")}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t("employees.cancel")}
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? t("auth.saving") : t("employees.save")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label={t("employees.name")} error={errors.name}>
          <Input value={form.name} onChange={set("name")} />
        </Field>
        <Field label={t("employees.email")} error={errors.email}>
          <Input type="email" value={form.email} onChange={set("email")} />
        </Field>
        <Field label={t("employees.phone")} error={errors.phone}>
          <Input
            value={form.phone}
            onChange={set("phone")}
            inputMode="tel"
            placeholder="01XXXXXXXXX"
          />
        </Field>
      </div>
    </Modal>
  );
}

function PasswordDialog({ employee, onClose }) {
  const { t } = useTranslation();
  const [password, setPassword] = useState(generatePassword);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!isPasswordValid(password)) {
      setError(t("auth.errPassword"));
      return;
    }
    setBusy(true);
    try {
      await api.post(`/admin/employees/${employee.id}/password`, { password });
      toast.success(t("employees.resetDone"), { duration: 6000 });
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={t("employees.resetTitle", { name: employee.name })}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t("employees.cancel")}
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? t("auth.saving") : t("employees.save")}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <NewPasswordField
          value={password}
          onChange={setPassword}
          error={error}
        />
        <p className="text-sm text-gray-500">{t("employees.resetHelp")}</p>
      </div>
    </Modal>
  );
}

export default function Employees() {
  const { t } = useTranslation();
  const { data, error, reload } = useFetch("/admin/employees");
  const [creating, setCreating] = useState(false);
  const [dialog, setDialog] = useState(null); // { type: "edit" | "password", employee }

  const toggleAccess = async (emp) => {
    const turningOff = Boolean(emp.is_active);
    if (
      turningOff &&
      !window.confirm(t("employees.disableConfirm", { name: emp.name }))
    )
      return;
    try {
      await api.patch(`/admin/employees/${emp.id}`, { isActive: !turningOff });
      toast.success(
        turningOff ? t("employees.disabledToast") : t("employees.enabledToast"),
      );
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title={t("employees.title")}>
        {!creating && (
          <Button onClick={() => setCreating(true)}>
            <UserPlus size={16} /> {t("employees.add")}
          </Button>
        )}
      </PageHeader>

      <p className="mb-6 max-w-3xl text-sm text-gray-600">
        {t("employees.intro")}
      </p>

      {creating && (
        <CreateForm
          onCancel={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            reload();
          }}
        />
      )}

      {error ? (
        <ErrorBox text={error} />
      ) : !data ? (
        <Spinner />
      ) : data.employees.length === 0 ? (
        <Card>
          <Empty text={t("employees.empty")} />
        </Card>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-180 text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">{t("employees.colEmployee")}</th>
                <th className="px-4 py-3">{t("employees.colStatus")}</th>
                <th className="px-4 py-3">{t("employees.colLastLogin")}</th>
                <th className="px-4 py-3 text-right">
                  {t("employees.colActions")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.employees.map((emp) => (
                <tr
                  key={emp.id}
                  className={emp.is_active ? "" : "bg-gray-50 text-gray-500"}
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{emp.name}</p>
                    <p className="text-xs">{emp.email}</p>
                    {emp.phone && <p className="text-xs">{emp.phone}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        emp.is_active
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {emp.is_active
                        ? t("employees.active")
                        : t("employees.disabled")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {emp.last_login_at
                      ? dateTime(emp.last_login_at)
                      : t("employees.never")}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        className="px-3"
                        title={t("employees.edit")}
                        onClick={() =>
                          setDialog({ type: "edit", employee: emp })
                        }
                      >
                        <Pencil size={14} />
                        <span className="hidden xl:inline">
                          {t("employees.edit")}
                        </span>
                      </Button>
                      <Button
                        variant="outline"
                        className="px-3"
                        title={t("employees.resetPassword")}
                        onClick={() =>
                          setDialog({ type: "password", employee: emp })
                        }
                      >
                        <KeyRound size={14} />
                        <span className="hidden xl:inline">
                          {t("employees.resetPassword")}
                        </span>
                      </Button>
                      <Button
                        variant={emp.is_active ? "danger" : "primary"}
                        className="px-3"
                        onClick={() => toggleAccess(emp)}
                      >
                        <Power size={14} />
                        {emp.is_active
                          ? t("employees.disable")
                          : t("employees.enable")}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {dialog?.type === "edit" && (
        <EditDialog
          employee={dialog.employee}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null);
            reload();
          }}
        />
      )}
      {dialog?.type === "password" && (
        <PasswordDialog
          employee={dialog.employee}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

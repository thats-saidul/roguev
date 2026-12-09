// client/src/pages/store/Login.jsx
// One page with two tabs: /login and /register (Sailor style). No footer on this page.
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { errorMessage, fieldErrors } from "../../lib/api";
import { isValidPhone, normalizePhone } from "../../lib/format";
import { isPasswordValid, isValidEmail } from "../../lib/password";
import { DEMO_ADMIN, DEMO_STAFF, SHOW_DEMO } from "../../lib/config";
import {
  PasswordInput,
  PasswordStrength,
} from "../../components/PasswordField";
import ForgotPasswordModal from "../../components/auth/ForgotPasswordModal";
import {
  authButton,
  authInput,
  cleanCode,
  codeInput,
  useCountdown,
} from "../../components/auth/authUi";
import FieldError from "../../components/auth/FieldError";

const DEMO_ACCOUNTS = [
  {
    labelKey: "auth.demoCustomer",
    email: "customer@roguev.com",
    password: "Customer@123",
  },
  { labelKey: "auth.demoStaff", ...DEMO_STAFF },
  { labelKey: "auth.demoAdmin", ...DEMO_ADMIN },
].filter((d) => d.email && d.password);

// After login: customers go back to where they were (e.g. checkout), staff and admin to the panel
function useAfterLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  return (user) => {
    const from = location.state?.from || "";
    const toPanel = from.startsWith("/admin");
    if (user.role === "customer")
      navigate(from && !toPanel ? from : "/", { replace: true });
    else navigate(toPanel ? from : "/admin", { replace: true });
  };
}

function Tab({ to, active, children }) {
  const location = useLocation();
  return (
    <Link
      to={to}
      replace
      state={location.state}
      className={`-mb-px border-b-2 py-4 text-center text-base font-semibold transition sm:text-lg ${
        active
          ? "border-accent text-accent"
          : "border-transparent text-ink hover:text-accent"
      }`}
    >
      {children}
    </Link>
  );
}

function LoginForm() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const afterLogin = useAfterLogin();
  const [form, setForm] = useState({
    identifier: "",
    password: "",
    remember: true,
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.identifier.trim().length < 3)
      errs.identifier = t("auth.errIdentifier");
    if (!form.password) errs.password = t("auth.errPasswordEmpty");
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    try {
      const user = await login(
        form.identifier.trim(),
        form.password,
        form.remember,
      );
      toast.success(
        user.name
          ? t("auth.welcome", { name: user.name })
          : t("auth.welcomeBack"),
      );
      afterLogin(user);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form onSubmit={submit} className="space-y-6" noValidate>
        <div>
          <input
            autoComplete="username"
            placeholder={t("auth.identifierPlaceholder")}
            value={form.identifier}
            onChange={(e) => setForm({ ...form, identifier: e.target.value })}
            className={authInput}
          />
          <FieldError text={errors.identifier} />
        </div>
        <div>
          <PasswordInput
            autoComplete="current-password"
            placeholder={t("auth.passwordPlaceholder")}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className={authInput}
          />
          <FieldError text={errors.password} />
        </div>
        <label className="flex cursor-pointer items-center gap-3 text-base">
          <input
            type="checkbox"
            checked={form.remember}
            onChange={(e) => setForm({ ...form, remember: e.target.checked })}
            className="h-4 w-4 accent-ink"
          />
          {t("auth.remember")}
        </label>
        <button type="submit" disabled={busy} className={authButton}>
          {busy ? t("auth.loggingIn") : t("auth.loginBtn")}
        </button>
      </form>

      <p className="mt-8 text-center">
        <button
          type="button"
          onClick={() => setForgotOpen(true)}
          className="text-sm text-gray-500 underline underline-offset-4 hover:text-ink"
        >
          {t("auth.forgot")}
        </button>
      </p>

      {SHOW_DEMO && DEMO_ACCOUNTS.length > 0 && (
        <div className="mt-8 space-y-2 rounded border border-dashed border-gray-300 bg-gray-50 p-4 text-sm">
          <p className="font-semibold">{t("auth.demoTitle")}</p>
          {DEMO_ACCOUNTS.map((d) => (
            <div
              key={d.email}
              className="flex items-center justify-between gap-2"
            >
              <span className="min-w-0 break-all">
                <b>{t(d.labelKey)}:</b> {d.email} / {d.password}
              </span>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    identifier: d.email,
                    password: d.password,
                  })
                }
                className="shrink-0 font-semibold text-accent hover:underline"
              >
                {t("auth.useThis")}
              </button>
            </div>
          ))}
        </div>
      )}

      {forgotOpen && (
        <ForgotPasswordModal
          initialIdentifier={form.identifier}
          onClose={() => setForgotOpen(false)}
          onDone={(user) => {
            setForgotOpen(false);
            afterLogin(user);
          }}
        />
      )}
    </>
  );
}

function RegisterForm() {
  const { t } = useTranslation();
  const { startRegister, verifyRegister } = useAuth();
  const afterLogin = useAfterLogin();
  const [step, setStep] = useState("form");
  const [form, setForm] = useState({
    phone: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(null); // { phone, devCode }
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [resendLeft, startCountdown] = useCountdown();

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const validateForm = () => {
    const errs = {};
    if (!isValidPhone(form.phone)) errs.phone = t("auth.errPhone");
    if (!isValidEmail(form.email)) errs.email = t("auth.errEmail");
    if (!isPasswordValid(form.password)) errs.password = t("auth.errPassword");
    if (form.password !== form.confirm) errs.confirm = t("auth.errConfirm");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Used by "Create account" and by "Send the code again"
  const sendCode = async () => {
    setBusy(true);
    try {
      const data = await startRegister({
        phone: normalizePhone(form.phone),
        email: form.email.trim(),
        password: form.password,
      });
      setSent({ phone: data.phone, devCode: data.devCode });
      startCountdown(data.resendIn || 60);
      setCode("");
      setErrors({});
      setStep("code");
      toast.success(t("auth.codeSent"));
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submitForm = (e) => {
    e.preventDefault();
    if (validateForm()) sendCode();
  };

  const submitCode = async (e) => {
    e.preventDefault();
    if (code.length !== 6) {
      setErrors({ code: t("auth.errCode") });
      return;
    }
    setBusy(true);
    try {
      const user = await verifyRegister(sent.phone, code);
      toast.success(t("auth.created"));
      afterLogin(user);
    } catch (err) {
      setErrors({ code: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  if (step === "code") {
    return (
      <form onSubmit={submitCode} className="space-y-6 text-center" noValidate>
        <div className="space-y-2">
          <h2 className="text-xl font-bold">{t("auth.verifyTitle")}</h2>
          <p className="text-gray-600">
            {t("auth.verifyText", { phone: sent.phone })}
          </p>
        </div>

        {sent.devCode ? (
          <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
            {t("auth.testCode", { code: sent.devCode })}
          </p>
        ) : (
          import.meta.env.DEV && (
            <p className="text-xs text-gray-500">{t("auth.testModeNote")}</p>
          )
        )}

        <div>
          <input
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder={t("auth.codePlaceholder")}
            value={code}
            onChange={(e) => setCode(cleanCode(e.target.value))}
            className={codeInput}
          />
          <FieldError text={errors.code} />
        </div>

        <button type="submit" disabled={busy} className={authButton}>
          {busy ? t("auth.verifying") : t("auth.verifyBtn")}
        </button>

        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => {
              setStep("form");
              setErrors({});
            }}
            className="text-gray-600 underline underline-offset-4 hover:text-ink"
          >
            {t("auth.changeNumber")}
          </button>
          <button
            type="button"
            onClick={sendCode}
            disabled={resendLeft > 0 || busy}
            className="font-medium text-accent hover:underline disabled:text-gray-400 disabled:no-underline"
          >
            {resendLeft > 0
              ? t("auth.resendIn", { s: resendLeft })
              : t("auth.resend")}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={submitForm} className="space-y-5" noValidate>
      <div>
        <div className="flex">
          <span className="flex h-14 w-24 shrink-0 items-center rounded-l border border-r-0 border-gray-300 bg-white px-5 text-base sm:w-32">
            {t("auth.country")}
          </span>
          <input
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="01XXXXXXXXX"
            value={form.phone}
            onChange={set("phone")}
            className={`${authInput} rounded-l-none`}
          />
        </div>
        <FieldError text={errors.phone} />
      </div>

      <div>
        <input
          type="email"
          autoComplete="email"
          placeholder={t("auth.emailPlaceholder")}
          value={form.email}
          onChange={set("email")}
          className={authInput}
        />
        <FieldError text={errors.email} />
      </div>

      <div>
        <PasswordInput
          autoComplete="new-password"
          placeholder={t("auth.newPasswordPlaceholder")}
          value={form.password}
          onChange={set("password")}
          className={authInput}
        />
        <FieldError text={errors.password} />
        <PasswordStrength password={form.password} />
      </div>

      <div>
        <PasswordInput
          autoComplete="new-password"
          placeholder={t("auth.confirmPlaceholder")}
          value={form.confirm}
          onChange={set("confirm")}
          className={authInput}
        />
        <FieldError text={errors.confirm} />
      </div>

      <button type="submit" disabled={busy} className={authButton}>
        {busy ? t("auth.sendingCode") : t("auth.registerBtn")}
      </button>

      <p className="text-xs leading-relaxed text-gray-500">{t("auth.terms")}</p>
    </form>
  );
}

export default function Login() {
  const { t } = useTranslation();
  const location = useLocation();
  const isRegister = location.pathname === "/register";

  return (
    <div className="pb-20 pt-6 sm:pt-10">
      <div className="border-b border-gray-200">
        <div className="mx-auto grid max-w-lg grid-cols-2 gap-6 px-4">
          <Tab to="/login" active={!isRegister}>
            {t("auth.loginTab")}
          </Tab>
          <Tab to="/register" active={isRegister}>
            {t("auth.registerTab")}
          </Tab>
        </div>
      </div>

      <div className="mx-auto max-w-lg px-4 pt-10">
        {isRegister ? <RegisterForm /> : <LoginForm />}
      </div>
    </div>
  );
}

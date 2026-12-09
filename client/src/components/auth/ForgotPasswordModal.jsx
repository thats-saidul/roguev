// client/src/components/auth/ForgotPasswordModal.jsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import Modal from "../Modal";
import { PasswordInput, PasswordStrength } from "../PasswordField";
import { useAuth } from "../../context/AuthContext";
import { errorMessage } from "../../lib/api";
import { isPasswordValid } from "../../lib/password";
import { authInput, cleanCode, codeInput, useCountdown } from "./authUi";
import FieldError from "./FieldError";

const outlineBtn =
  "h-11 rounded border px-5 text-base font-medium transition disabled:cursor-not-allowed disabled:opacity-50";

// Step 1: email or phone -> code is sent to the phone.
// Step 2: code + new password -> password changed and logged in.
export default function ForgotPasswordModal({
  initialIdentifier = "",
  onClose,
  onDone,
}) {
  const { t } = useTranslation();
  const { forgotPassword, resetPassword } = useAuth();
  const [stage, setStage] = useState("ask");
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [form, setForm] = useState({ code: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [resendLeft, startCountdown] = useCountdown();

  const sendCode = async () => {
    if (identifier.trim().length < 3) {
      setErrors({ identifier: t("auth.errIdentifier") });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const data = await forgotPassword(identifier.trim());
      startCountdown(data.resendIn || 60);
      setStage("reset");
      toast.success(t("auth.codeSent"));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    const e = {};
    if (form.code.length !== 6) e.code = t("auth.errCode");
    if (!isPasswordValid(form.password)) e.password = t("auth.errPassword");
    if (form.password !== form.confirm) e.confirm = t("auth.errConfirm");
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setBusy(true);
    try {
      const user = await resetPassword({
        identifier: identifier.trim(),
        code: form.code,
        password: form.password,
      });
      toast.success(t("auth.resetDone"));
      onDone(user);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const footer = (
    <>
      <button
        type="button"
        onClick={onClose}
        className={`${outlineBtn} border-accent text-accent hover:bg-accent/5`}
      >
        {t("auth.close")}
      </button>
      {stage === "ask" ? (
        <button
          type="button"
          onClick={sendCode}
          disabled={busy}
          className={`${outlineBtn} border-ink text-ink hover:bg-gray-50`}
        >
          {busy ? t("auth.sendingCode") : t("auth.sendCode")}
        </button>
      ) : (
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className={`${outlineBtn} border-ink bg-ink text-white hover:bg-black`}
        >
          {busy ? t("auth.saving") : t("auth.resetBtn")}
        </button>
      )}
    </>
  );

  return (
    <Modal
      title={stage === "ask" ? t("auth.forgotTitle") : t("auth.resetTitle")}
      onClose={onClose}
      footer={footer}
    >
      {stage === "ask" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendCode();
          }}
          className="space-y-3"
        >
          <label
            htmlFor="forgot-identifier"
            className="block text-base font-medium"
          >
            {t("auth.forgotLabel")}
          </label>
          <input
            id="forgot-identifier"
            autoFocus
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={t("auth.identifierPlaceholder")}
            className={authInput}
          />
          <FieldError text={errors.identifier} />
          <p className="pt-2 text-sm text-gray-700">{t("auth.forgotHelp")}</p>
          <p className="text-xs text-gray-500">{t("auth.staffNote")}</p>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className="space-y-4"
        >
          <p className="rounded bg-gray-50 p-3 text-sm text-gray-700">
            {t("auth.resetSent")}
          </p>

          <div>
            <input
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder={t("auth.codePlaceholder")}
              value={form.code}
              onChange={(e) =>
                setForm({ ...form, code: cleanCode(e.target.value) })
              }
              className={codeInput}
            />
            <FieldError text={errors.code} />
          </div>

          <div>
            <PasswordInput
              autoComplete="new-password"
              placeholder={t("auth.newPasswordPlaceholder")}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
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
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              className={authInput}
            />
            <FieldError text={errors.confirm} />
          </div>

          <div className="text-right text-sm">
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
          {/* Lets Enter submit the form */}
          <button type="submit" hidden />
        </form>
      )}
    </Modal>
  );
}

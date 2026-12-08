// client/src/components/ui.jsx
import { useTranslation } from "react-i18next";
import { STATUS_STYLES } from "../lib/format";

const buttonStyles = {
  primary: "bg-ink text-white hover:bg-black",
  accent: "bg-accent text-white hover:opacity-90",
  outline: "border border-gray-300 bg-white text-gray-800 hover:bg-gray-50",
  danger: "bg-red-600 text-white hover:bg-red-700",
  ghost: "text-gray-700 hover:bg-gray-100",
};

export function Button({ variant = "primary", className = "", ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${buttonStyles[variant]} ${className}`}
      {...props}
    />
  );
}

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10 sm:text-sm";
export const Input = (props) => <input className={inputClass} {...props} />;
export const Textarea = (props) => (
  <textarea className={inputClass} rows={3} {...props} />
);
export const Select = ({ children, ...props }) => (
  <select className={inputClass} {...props}>
    {children}
  </select>
);

export function Field({ label, error, children }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      {children}
      {error && <span className="block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export const Card = ({ className = "", ...props }) => (
  <div
    className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm ${className}`}
    {...props}
  />
);

export function StatusBadge({ status }) {
  const { t } = useTranslation();
  const cls = STATUS_STYLES[status] || "bg-gray-100 text-gray-700";
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {t(`status.${status}`)}
    </span>
  );
}

export const Spinner = () => (
  <div className="flex justify-center py-16">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-ink" />
  </div>
);

export const Empty = ({ text }) => (
  <p className="py-12 text-center text-sm text-gray-500">{text}</p>
);

export const ErrorBox = ({ text }) => (
  <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
    {text}
  </div>
);

export function PageHeader({ title, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

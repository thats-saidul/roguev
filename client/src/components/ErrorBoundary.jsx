// client/src/components/ErrorBoundary.jsx
import { Component } from "react";
import i18n from "../i18n";

// Catches crashes while rendering any page and shows a friendly screen
// instead of a blank white page. Must be a class component (React rule).
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("UI crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-5xl font-black tracking-tighter">
          ROGUE<span className="text-accent">V</span>
        </p>
        <h1 className="text-xl font-bold">{i18n.t("errors.crashTitle")}</h1>
        <p className="max-w-sm text-sm text-gray-500">
          {i18n.t("errors.crashText")}
        </p>
        <button
          type="button"
          onClick={() => window.location.assign("/")}
          className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white"
        >
          {i18n.t("errors.reload")}
        </button>
      </div>
    );
  }
}

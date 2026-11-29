import { Component, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import i18n from "@/lib/i18n";

/** If one screen hits an unexpected error, show a friendly message instead of a blank window. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto mt-16 flex max-w-sm flex-col items-center gap-3 text-center">
        <AlertTriangle className="h-8 w-8 text-[#f59e0b]" />
        <h2 className="font-display text-lg font-semibold text-ink">{String(i18n.t("errorBoundary.title"))}</h2>
        <p className="text-sm text-muted">{String(i18n.t("errorBoundary.text"))}</p>
        <button
          type="button"
          className="brand-gradient h-10 rounded-lg px-4 text-sm font-medium text-white"
          onClick={() => window.location.reload()}
        >
          {String(i18n.t("errorBoundary.reload"))}
        </button>
      </div>
    );
  }
}

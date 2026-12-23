import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { logClientError, logTelemetryEvent } from "@/lib/telemetry";

interface Props {
  name: string;
  children: ReactNode;
}
interface State {
  failed: boolean;
}

/**
 * Home sections are independently lazy-loaded. A rejected chunk (or a
 * rendering error confined to that section) must not replace the whole shop.
 * Do not retry with an unbounded reload: visitors can still browse the catalog.
 */
export default class HomeSectionErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(err: Error, info: ErrorInfo) {
    void logClientError({
      source: "react-boundary",
      message: err.message || "Home section render error",
      stack: err.stack,
      componentStack: info.componentStack || undefined,
    });
    logTelemetryEvent("ui_error_boundary", `home-section:${this.props.name}`, {
      scope: "home-section",
      section: this.props.name,
    });
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <section className="py-8 px-4 text-center" aria-label="Seção temporariamente indisponível">
        <p role="status" className="text-sm text-muted-foreground">
          Não foi possível carregar esta seção agora.
        </p>
        <Link
          to="/produtos"
          className="inline-flex items-center justify-center min-h-[44px] mt-3 px-5 rounded-full border border-border text-sm text-foreground hover:bg-muted"
        >
          Explorar o catálogo
        </Link>
      </section>
    );
  }
}

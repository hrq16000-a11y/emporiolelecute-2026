import { lazy, Suspense } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import HomeSectionErrorBoundary from "./HomeSectionErrorBoundary";
import { logClientError, logTelemetryEvent } from "@/lib/telemetry";

vi.mock("@/lib/telemetry", () => ({
  logClientError: vi.fn(async () => undefined),
  logTelemetryEvent: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("isolamento de falhas nas seções da home", () => {
  it("mantém as seções normais sem exibir fallback", () => {
    render(
      <MemoryRouter>
        <HomeSectionErrorBoundary name="FeaturedKits">
          <h2>Kits em destaque</h2>
        </HomeSectionErrorBoundary>
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "Kits em destaque" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Explorar o catálogo" })).toBeNull();
  });

  it("um import rejeitado não destrói a navegação nem outra seção", async () => {
    const Failure = lazy(async () => {
      throw new Error("Failed to fetch dynamically imported module: /assets/FeaturedKits-test.js");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <MemoryRouter>
        <header>Menu da loja</header>
        <HomeSectionErrorBoundary name="FeaturedKits">
          <Suspense fallback={<p>Carregando</p>}><Failure /></Suspense>
        </HomeSectionErrorBoundary>
        <HomeSectionErrorBoundary name="AboutAtelier">
          <h2>Sobre o ateliê</h2>
        </HomeSectionErrorBoundary>
        <footer>Rodapé da loja</footer>
      </MemoryRouter>,
    );

    const link = await screen.findByRole("link", { name: "Explorar o catálogo" });
    expect(link).toHaveAttribute("href", "/produtos");
    expect(screen.getByRole("status")).toHaveTextContent("Não foi possível carregar esta seção agora");
    expect(screen.getByText("Menu da loja")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sobre o ateliê" })).toBeInTheDocument();
    expect(screen.getByText("Rodapé da loja")).toBeInTheDocument();
    expect(screen.queryByText(/FeaturedKits-test.js/)).toBeNull();
    expect(logClientError).toHaveBeenCalled();
    expect(logTelemetryEvent).toHaveBeenCalledWith("ui_error_boundary", "home-section:FeaturedKits", {
      scope: "home-section", section: "FeaturedKits",
    });
  });
});

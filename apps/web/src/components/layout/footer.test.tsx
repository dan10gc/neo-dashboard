import { BrowserRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import { Footer } from "./footer";

// Mock PostHog
const mockPostHogCapture = vi.fn<(...args: unknown[]) => void>();
vi.mock("posthog-js", () => ({
  default: { capture: (...args: unknown[]) => mockPostHogCapture(...args) },
}));

// Mock useLocation from react-router
const mockUseLocation = vi.fn<() => unknown>();
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useLocation: () => mockUseLocation(),
  };
});

describe("Footer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockPostHogCapture.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const renderFooter = (pathname = "/nope") => {
    mockUseLocation.mockReturnValue({ pathname });
    return render(
      <BrowserRouter>
        <Footer />
      </BrowserRouter>
    );
  };

  describe("Basic Footer Content", () => {
    it("should render footer with copyright information", async () => {
      vi.setSystemTime(new Date("2024-10-10"));
      await renderFooter();

      await expect.element(page.getByText(/Built by/i)).toBeInTheDocument();
      await expect
        .element(page.getByText(/Daniel Gonzalez/i))
        .toBeInTheDocument();
      await expect.element(page.getByText(/© 2024/i)).toBeInTheDocument();
    });

    it("should render NASA data attribution", async () => {
      await renderFooter();

      await expect
        .element(
          page.getByText(/Data provided by NASA's Jet Propulsion Laboratory/i)
        )
        .toBeInTheDocument();
    });

    it("should render personal website link with correct href", async () => {
      await renderFooter();

      const websiteLink = page.getByRole("link", { name: /Daniel Gonzalez/i });
      await expect.element(websiteLink).toBeInTheDocument();
      await expect
        .element(websiteLink)
        .toHaveAttribute("href", "https://danielgc.design");
      await expect.element(websiteLink).toHaveAttribute("target", "_blank");
      await expect
        .element(websiteLink)
        .toHaveAttribute("rel", "noopener noreferrer");
    });

    it("should render GitHub link with correct href", async () => {
      await renderFooter();

      const githubLink = page.getByRole("link", { name: /View on GitHub/i });
      await expect.element(githubLink).toBeInTheDocument();
      await expect
        .element(githubLink)
        .toHaveAttribute("href", "https://github.com/dan10gc/neo-dashboard");
      await expect.element(githubLink).toHaveAttribute("target", "_blank");
      await expect
        .element(githubLink)
        .toHaveAttribute("rel", "noopener noreferrer");
    });

    it("should render GitHub icon", async () => {
      await renderFooter();

      const githubLink = page.getByRole("link", { name: /View on GitHub/i });
      const githubIcon = githubLink.element().querySelector("svg");
      expect(githubIcon).toBeInTheDocument();
    });

    it("should display dynamic year in copyright", async () => {
      vi.setSystemTime(new Date("2025-10-10"));
      await renderFooter();

      await expect.element(page.getByText(/© 2025/i)).toBeInTheDocument();
    });
  });

  describe("Navigation Links - Unknown Page", () => {
    it("should show 'Understanding Alerts' link on an unknown page", async () => {
      await renderFooter("/nope");

      const link = page.getByRole("link", { name: /Understanding Alerts/i });
      await expect.element(link).toBeInTheDocument();
      await expect
        .element(link)
        .toHaveAttribute("href", "/close-approach-info");
    });

    it("should render BookOpen icon on an unknown page", async () => {
      await renderFooter("/nope");

      const link = page.getByRole("link", { name: /Understanding Alerts/i });
      const icon = link.element().querySelector("svg");
      expect(icon).toBeInTheDocument();
    });

    it("should not show 'Back to this week' link on an unknown page", async () => {
      await renderFooter("/nope");

      await expect
        .element(page.getByRole("link", { name: /Back to this week/i }))
        .not.toBeInTheDocument();
    });

    it("should track PostHog event when 'Understanding Alerts' is clicked", async () => {
      await renderFooter("/nope");

      const link = page.getByRole("link", { name: /Understanding Alerts/i });
      await userEvent.click(link);

      expect(mockPostHogCapture).toHaveBeenCalledWith("understanding_alerts_clicked", {
        source: "footer",
        from_page: "not_found",
      });
    });
  });

  describe("Navigation Links - Info Page", () => {
    it("should show 'Back to this week' link when on info page", async () => {
      await renderFooter("/close-approach-info");

      const link = page.getByRole("link", { name: /Back to this week/i });
      await expect.element(link).toBeInTheDocument();
      await expect.element(link).toHaveAttribute("href", "/");
    });

    it("should render Home icon on info page", async () => {
      await renderFooter("/close-approach-info");

      const link = page.getByRole("link", { name: /Back to this week/i });
      const icon = link.element().querySelector("svg");
      expect(icon).toBeInTheDocument();
    });

    it("should not show 'Understanding Alerts' link when on info page", async () => {
      await renderFooter("/close-approach-info");

      await expect
        .element(page.getByRole("link", { name: /Understanding Alerts/i }))
        .not.toBeInTheDocument();
    });

    it("should track PostHog event when 'Back to this week' is clicked", async () => {
      await renderFooter("/close-approach-info");

      const link = page.getByRole("link", { name: /Back to this week/i });
      await userEvent.click(link);

      expect(mockPostHogCapture).toHaveBeenCalledWith("back_to_dashboard_clicked", {
        source: "footer",
        from_page: "close_approach_info",
      });
    });
  });

  describe("Responsive Layout", () => {
    it("should render navigation section with proper styling", async () => {
      await renderFooter("/nope");

      const navSection = page
        .getByRole("link", { name: /Understanding Alerts/i })
        .element().parentElement;
      expect(navSection).toHaveClass("border-b", "border-border");
    });

    it("should render footer info section", async () => {
      await renderFooter();

      expect(
        page.getByText(/Built by/i).element().parentElement
      ).toBeInTheDocument();
    });
  });
});

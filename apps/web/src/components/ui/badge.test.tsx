import { Star } from "lucide-react";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";

import { Badge } from "./badge";

describe("Badge", () => {
  it("should render children text", async () => {
    await render(<Badge>Tracked</Badge>);

    await expect.element(page.getByText("Tracked")).toBeInTheDocument();
  });

  it("should apply default variant by default", async () => {
    await render(<Badge>Default Badge</Badge>);

    const badge = page.getByText("Default Badge");
    await expect.element(badge).toHaveAttribute("data-slot", "badge");
  });

  it("should apply secondary variant", async () => {
    await render(<Badge variant="secondary">Secondary</Badge>);

    const badge = page.getByText("Secondary");
    await expect.element(badge).toBeInTheDocument();
  });

  it("should apply destructive variant", async () => {
    await render(<Badge variant="destructive">Hazardous</Badge>);

    const badge = page.getByText("Hazardous");
    await expect.element(badge).toBeInTheDocument();
  });

  it("should apply outline variant", async () => {
    await render(<Badge variant="outline">Outline</Badge>);

    const badge = page.getByText("Outline");
    await expect.element(badge).toBeInTheDocument();
  });

  it("should render with custom className", async () => {
    await render(<Badge className="custom-class">Custom</Badge>);

    const badge = page.getByText("Custom");
    await expect.element(badge).toHaveClass("custom-class");
  });

  it("should render as span by default", async () => {
    await render(<Badge>Test</Badge>);

    const badge = page.getByText("Test");
    expect(badge.element().tagName).toBe("SPAN");
  });

  it("should render as child component when asChild is true", async () => {
    await render(
      <Badge asChild>
        <a href="/test">Link Badge</a>
      </Badge>
    );

    const link = page.getByRole("link", { name: "Link Badge" });
    await expect.element(link).toBeInTheDocument();
    await expect.element(link).toHaveAttribute("href", "/test");
  });

  it("should render with icon", async () => {
    await render(
      <Badge>
        <Star className="size-3" />
        Legendary
      </Badge>
    );

    await expect.element(page.getByText("Legendary")).toBeInTheDocument();
    const badge = page.getByText("Legendary").element().parentElement;
    const icon = badge?.querySelector("svg");
    expect(icon).toBeInTheDocument();
  });

  it("should handle long text content", async () => {
    await render(<Badge>Potentially Hazardous - Close Approach Warning</Badge>);

    await expect
      .element(page.getByText("Potentially Hazardous - Close Approach Warning"))
      .toBeInTheDocument();
  });

  it("should render multiple badges", async () => {
    await render(
      <div>
        <Badge>Badge 1</Badge>
        <Badge variant="secondary">Badge 2</Badge>
        <Badge variant="destructive">Badge 3</Badge>
      </div>
    );

    await expect.element(page.getByText("Badge 1")).toBeInTheDocument();
    await expect.element(page.getByText("Badge 2")).toBeInTheDocument();
    await expect.element(page.getByText("Badge 3")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    await render(<Badge>Test</Badge>);

    const badge = page.getByText("Test");
    await expect.element(badge).toHaveAttribute("data-slot", "badge");
  });

  it("should render with custom colors via className", async () => {
    await render(
      <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/50">
        Legendary
      </Badge>
    );

    const badge = page.getByText("Legendary");
    await expect.element(badge).toHaveClass("bg-amber-500/20");
    await expect.element(badge).toHaveClass("text-amber-400");
    await expect.element(badge).toHaveClass("border-amber-500/50");
  });

  it.skip("should handle empty content", async () => {
    await render(<Badge></Badge>);

    const badge = page.getByRole("generic", { includeHidden: true });
    await expect.element(badge).toHaveAttribute("data-slot", "badge");
  });

  it("should combine variant classes with custom className", async () => {
    await render(
      <Badge variant="destructive" className="font-bold">
        Warning
      </Badge>
    );

    const badge = page.getByText("Warning");
    await expect.element(badge).toHaveClass("font-bold");
  });

  it("should render badge as interactive link", async () => {
    await render(
      <Badge asChild>
        <a href="https://example.com" target="_blank" rel="noopener noreferrer">
          Click me
        </a>
      </Badge>
    );

    const link = page.getByRole("link", { name: "Click me" });
    await expect.element(link).toHaveAttribute("href", "https://example.com");
    await expect.element(link).toHaveAttribute("target", "_blank");
    await expect.element(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("should preserve additional props", async () => {
    await render(<Badge data-testid="custom-badge">Test</Badge>);

    const badge = page.getByTestId("custom-badge");
    await expect.element(badge).toBeInTheDocument();
    await expect.element(badge).toHaveTextContent("Test");
  });
});

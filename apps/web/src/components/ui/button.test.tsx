import { Mail, Rocket } from "lucide-react";
import type { FormEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import { Button } from "./button";

describe("Button", () => {
  it("should render children text", async () => {
    await render(<Button>Click me</Button>);

    await expect
      .element(page.getByRole("button", { name: "Click me" }))
      .toBeInTheDocument();
  });

  it("should apply default variant by default", async () => {
    await render(<Button>Default</Button>);

    const button = page.getByRole("button", { name: "Default" });
    await expect.element(button).toHaveAttribute("data-slot", "button");
  });

  it("should apply destructive variant", async () => {
    await render(<Button variant="destructive">Delete</Button>);

    const button = page.getByRole("button", { name: "Delete" });
    await expect.element(button).toBeInTheDocument();
  });

  it("should apply outline variant", async () => {
    await render(<Button variant="outline">Outline</Button>);

    const button = page.getByRole("button", { name: "Outline" });
    await expect.element(button).toBeInTheDocument();
  });

  it("should apply secondary variant", async () => {
    await render(<Button variant="secondary">Secondary</Button>);

    const button = page.getByRole("button", { name: "Secondary" });
    await expect.element(button).toBeInTheDocument();
  });

  it("should apply ghost variant", async () => {
    await render(<Button variant="ghost">Ghost</Button>);

    const button = page.getByRole("button", { name: "Ghost" });
    await expect.element(button).toBeInTheDocument();
  });

  it("should apply link variant", async () => {
    await render(<Button variant="link">Link</Button>);

    const button = page.getByRole("button", { name: "Link" });
    await expect.element(button).toBeInTheDocument();
  });

  it("should apply small size", async () => {
    await render(<Button size="sm">Small</Button>);

    const button = page.getByRole("button", { name: "Small" });
    await expect.element(button).toBeInTheDocument();
  });

  it("should apply large size", async () => {
    await render(<Button size="lg">Large</Button>);

    const button = page.getByRole("button", { name: "Large" });
    await expect.element(button).toBeInTheDocument();
  });

  it("should apply icon size", async () => {
    await render(
      <Button size="icon">
        <Rocket />
      </Button>
    );

    const button = page.getByRole("button");
    await expect.element(button).toBeInTheDocument();
  });

  it("should apply icon-sm size", async () => {
    await render(
      <Button size="icon-sm">
        <Mail />
      </Button>
    );

    const button = page.getByRole("button");
    await expect.element(button).toBeInTheDocument();
  });

  it("should apply icon-lg size", async () => {
    await render(
      <Button size="icon-lg">
        <Rocket />
      </Button>
    );

    const button = page.getByRole("button");
    await expect.element(button).toBeInTheDocument();
  });

  it("should handle click events", async () => {
    const handleClick = vi.fn();

    await render(<Button onClick={handleClick}>Click me</Button>);

    const button = page.getByRole("button", { name: "Click me" });
    await userEvent.click(button);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("should not trigger click when disabled", async () => {
    const handleClick = vi.fn();

    await render(
      <Button onClick={handleClick} disabled>
        Disabled
      </Button>
    );

    const button = page.getByRole("button", { name: "Disabled" });
    // Without `force`, this waits until the button is enabled
    await userEvent.click(button, { force: true });

    expect(handleClick).not.toHaveBeenCalled();
  });

  it("should render as disabled button", async () => {
    await render(<Button disabled>Disabled</Button>);

    const button = page.getByRole("button", { name: "Disabled" });
    await expect.element(button).toBeDisabled();
  });

  it("should render with custom className", async () => {
    await render(<Button className="custom-class">Custom</Button>);

    const button = page.getByRole("button", { name: "Custom" });
    await expect.element(button).toHaveClass("custom-class");
  });

  it("should render as button element by default", async () => {
    await render(<Button>Test</Button>);

    const button = page.getByRole("button", { name: "Test" });
    expect(button.element().tagName).toBe("BUTTON");
  });

  it("should render as child component when asChild is true", async () => {
    await render(
      <Button asChild>
        <a href="/test">Link Button</a>
      </Button>
    );

    const link = page.getByRole("link", { name: "Link Button" });
    await expect.element(link).toBeInTheDocument();
    await expect.element(link).toHaveAttribute("href", "/test");
  });

  it("should render with icon and text", async () => {
    await render(
      <Button>
        <Mail />
        Login with Email
      </Button>
    );

    await expect
      .element(page.getByText("Login with Email"))
      .toBeInTheDocument();
    const button = page.getByRole("button");
    const icon = button.element().querySelector("svg");
    expect(icon).toBeInTheDocument();
  });

  it("should render icon only", async () => {
    await render(
      <Button size="icon" aria-label="Launch mission">
        <Rocket />
      </Button>
    );

    const button = page.getByRole("button", { name: "Launch mission" });
    const icon = button.element().querySelector("svg");
    expect(icon).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    await render(<Button>Test</Button>);

    const button = page.getByRole("button", { name: "Test" });
    await expect.element(button).toHaveAttribute("data-slot", "button");
  });

  it("should preserve additional props", async () => {
    await render(<Button data-testid="custom-button">Test</Button>);

    const button = page.getByTestId("custom-button");
    await expect.element(button).toBeInTheDocument();
    await expect.element(button).toHaveTextContent("Test");
  });

  it("should handle button type attribute", async () => {
    await render(<Button type="submit">Submit</Button>);

    const button = page.getByRole("button", { name: "Submit" });
    await expect.element(button).toHaveAttribute("type", "submit");
  });

  it("should handle form submission", async () => {
    const handleSubmit = vi.fn((e: FormEvent) => e.preventDefault());

    await render(
      <form onSubmit={handleSubmit}>
        <Button type="submit">Submit Form</Button>
      </form>
    );

    const button = page.getByRole("button", { name: "Submit Form" });
    await userEvent.click(button);

    expect(handleSubmit).toHaveBeenCalledTimes(1);
  });

  it("should render full width button", async () => {
    await render(<Button className="w-full">Full Width</Button>);

    const button = page.getByRole("button", { name: "Full Width" });
    await expect.element(button).toHaveClass("w-full");
  });

  it("should combine variant and size classes with custom className", async () => {
    await render(
      <Button variant="destructive" size="lg" className="font-bold">
        Delete
      </Button>
    );

    const button = page.getByRole("button", { name: "Delete" });
    await expect.element(button).toHaveClass("font-bold");
  });

  it("should render loading state with disabled button", async () => {
    await render(
      <Button disabled>
        <div className="animate-spin">Loading...</div>
      </Button>
    );

    const button = page.getByRole("button");
    await expect.element(button).toBeDisabled();
    await expect.element(page.getByText("Loading...")).toBeInTheDocument();
  });

  it("should handle keyboard navigation", async () => {
    const handleClick = vi.fn();

    await render(<Button onClick={handleClick}>Press Enter</Button>);

    const button = page.getByRole("button", { name: "Press Enter" });
    button.element().focus();
    await userEvent.keyboard("{Enter}");

    expect(handleClick).toHaveBeenCalled();
  });

  it("should handle Space key press", async () => {
    const handleClick = vi.fn();

    await render(<Button onClick={handleClick}>Press Space</Button>);

    const button = page.getByRole("button", { name: "Press Space" });
    button.element().focus();
    await userEvent.keyboard(" ");

    expect(handleClick).toHaveBeenCalled();
  });

  it("should render as external link with asChild", async () => {
    await render(
      <Button asChild>
        <a
          href="https://nasa.gov"
          target="_blank"
          rel="noopener noreferrer"
        >
          NASA
        </a>
      </Button>
    );

    const link = page.getByRole("link", { name: "NASA" });
    await expect.element(link).toHaveAttribute("href", "https://nasa.gov");
    await expect.element(link).toHaveAttribute("target", "_blank");
    await expect.element(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("should apply aria-label for accessibility", async () => {
    await render(
      <Button aria-label="Close dialog">
        <span>×</span>
      </Button>
    );

    const button = page.getByRole("button", { name: "Close dialog" });
    await expect.element(button).toBeInTheDocument();
  });
});

import { Orbit } from "lucide-react";
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import { find } from "@/test/locators";


import { StatsCard } from "./stats-card";

describe("StatsCard", () => {
  it("should render label and value", async () => {
    await render(<StatsCard label="Total Asteroids" value={42} />);

    await expect.element(page.getByText("Total Asteroids")).toBeInTheDocument();
    await expect.element(page.getByText("42")).toBeInTheDocument();
  });

  it("should render string values", async () => {
    await render(<StatsCard label="Closest Approach" value="N/A" />);

    await expect
      .element(page.getByText("Closest Approach"))
      .toBeInTheDocument();
    await expect.element(page.getByText("N/A")).toBeInTheDocument();
  });

  it("should apply hazard styling when isHazard is true", async () => {
    await render(<StatsCard label="Hazardous" value={5} isHazard />);

    const valueElement = page.getByText("5");
    await expect.element(valueElement).toHaveClass("text-pha");
  });

  it("should apply default styling when isHazard is false", async () => {
    await render(<StatsCard label="Total" value={10} />);

    const valueElement = page.getByText("10");
    await expect.element(valueElement).toHaveClass("text-foreground");
  });

  it("should render tooltip icon when tooltip prop is provided", async () => {
    await render(
      <StatsCard
        label="Potentially Hazardous"
        value={3}
        tooltip="Asteroids classified as potentially hazardous by NASA"
      />
    );

    const tooltipIcon = page.getByTestId("tooltip-icon");
    await expect.element(tooltipIcon).toBeInTheDocument();
  });

  it("should not render tooltip icon when tooltip prop is not provided", async () => {
    await render(<StatsCard label="Total Asteroids" value={42} />);

    await expect
      .element(page.getByTestId("tooltip-icon"))
      .not.toBeInTheDocument();
  });

  it("should display tooltip content on hover", async () => {
    await render(
      <StatsCard
        label="Potentially Hazardous"
        value={3}
        tooltip="Asteroids classified as potentially hazardous by NASA"
      />
    );

    const tooltipIcon = page.getByTestId("tooltip-icon");

    // Tooltip should not be visible initially
    await expect.element(page.getByRole("tooltip")).not.toBeInTheDocument();

    // Hover over the tooltip icon
    await userEvent.hover(tooltipIcon);

    // Check if tooltip appears
    const tooltip = await find(page.getByRole("tooltip"));
    await expect.element(tooltip).toBeInTheDocument();
    await expect
      .element(tooltip)
      .toHaveTextContent(
        "Asteroids classified as potentially hazardous by NASA"
      );
  });

  it("should render with zero value", async () => {
    await render(<StatsCard label="Hazardous" value={0} isHazard />);

    await expect.element(page.getByText("Hazardous")).toBeInTheDocument();
    await expect.element(page.getByText("0")).toBeInTheDocument();
  });

  it("should uppercase the label", async () => {
    await render(<StatsCard label="total asteroids" value={100} />);

    const labelElement = page.getByText("total asteroids");
    await expect.element(labelElement).toHaveClass("uppercase");
  });

  it("should render with an icon when icon prop is provided", async () => {
    await render(<StatsCard label="Objects Tracked" value={42} icon={Orbit} />);

    await expect.element(page.getByText("Objects Tracked")).toBeInTheDocument();
    await expect.element(page.getByText("42")).toBeInTheDocument();

    // Icon should be rendered (lucide-react icons render as svg)
    const container = page.getByText("Objects Tracked").element().parentElement;
    const svg = container?.querySelector("svg");
    expect(svg).toBeInTheDocument();
  });

  it("should not render icon when icon prop is not provided", async () => {
    await render(<StatsCard label="Total Asteroids" value={42} />);

    const container = page.getByText("Total Asteroids").element().parentElement;
    const svg = container?.querySelector("svg");
    expect(svg).not.toBeInTheDocument();
  });

  it("should apply hazard color to icon when isHazard is true", async () => {
    await render(
      <StatsCard label="Hazardous" value={5} isHazard icon={Orbit} />
    );

    const container = page.getByText("Hazardous").element().parentElement;
    const svg = container?.querySelector("svg");
    expect(svg).toHaveClass("text-pha");
  });

  it("should apply default color to icon when isHazard is false", async () => {
    await render(<StatsCard label="Total" value={10} icon={Orbit} />);

    const container = page.getByText("Total").element().parentElement;
    const svg = container?.querySelector("svg");
    expect(svg).toHaveClass("text-bracket");
  });
});

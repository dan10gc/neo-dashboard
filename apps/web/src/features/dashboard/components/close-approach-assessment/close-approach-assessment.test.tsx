import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router";
import userEvent from "@testing-library/user-event";
import { CloseApproachAssessment } from "./close-approach-assessment";
import type { CloseApproachAssessment as CloseApproachAssessmentData } from "@/lib/transformers";

// Mock PostHog
const mockPostHogCapture = vi.fn();
vi.mock("posthog-js/react", () => ({
  usePostHog: () => ({
    capture: mockPostHogCapture,
  }),
}));

describe("CloseApproachAssessment", () => {
  beforeEach(() => {
    mockPostHogCapture.mockClear();
  });

  const renderComponent = (assessment: CloseApproachAssessmentData) => {
    return render(
      <BrowserRouter>
        <CloseApproachAssessment assessment={assessment} />
      </BrowserRouter>
    );
  };

  const createMockAssessment = (
    overrides: Partial<CloseApproachAssessmentData> = {}
  ): CloseApproachAssessmentData => ({
    totalScore: 2,
    closeApproachLevel: "TRACKED",
    conditionLevel: 2,
    factors: [
      {
        name: "Proximity",
        score: 2,
        weight: 1.0,
        displayValue: "0.075 AU (~11.2M km)",
        description:
          "Closest PHA approach is 0.075 Astronomical Units from Earth",
      },
    ],
    totalAsteroids: 100,
    totalHazardous: 5,
    hazardPercentage: 5.0,
    ...overrides,
  });

  describe("Basic Rendering", () => {
    it("should render the alert level", () => {
      const assessment = createMockAssessment();
      renderComponent(assessment);

      expect(screen.getByText("TRACKED")).toBeInTheDocument();
    });

    it("should render the total score", () => {
      const assessment = createMockAssessment({ totalScore: 3 });
      const { container } = renderComponent(assessment);

      // Check the large score display
      const scoreDisplay = container.querySelector(".text-7xl");
      expect(scoreDisplay).toHaveTextContent("3");
    });

    it("should render the 'Close Approach Alert' header", () => {
      const assessment = createMockAssessment();
      renderComponent(assessment);

      expect(screen.getByText("Close Approach Alert")).toBeInTheDocument();
    });

    it("should render 'Based on Proximity' indicator", () => {
      const assessment = createMockAssessment();
      renderComponent(assessment);

      expect(screen.getByText("Based on Proximity")).toBeInTheDocument();
    });

    it("should render alert score display", () => {
      const assessment = createMockAssessment({ totalScore: 4 });
      renderComponent(assessment);

      // Just verify the "Alert Score:" label is rendered
      expect(screen.getByText(/Alert Score:/i)).toBeInTheDocument();
    });
  });

  describe("Alert Level Styling", () => {
    it.each<Partial<CloseApproachAssessmentData>>([
      { totalScore: 2, closeApproachLevel: "TRACKED" },
      { totalScore: 5, closeApproachLevel: "NOTEWORTHY" },
    ])("keeps the level's border colour at score $totalScore", async (level) => {
      const { container } = renderComponent(createMockAssessment(level));
      const card = container.firstChild as HTMLElement;

      // Long enough for the pulse at scores 3 to 5 to reach its peak
      const colors = new Set<string>();
      const end = performance.now() + 600;
      while (performance.now() < end) {
        colors.add(getComputedStyle(card).borderColor);
        await new Promise(requestAnimationFrame);
      }

      expect(colors).not.toContain("rgb(27, 52, 66)"); // the plain panel border
      expect(colors).not.toContain("rgb(242, 244, 248)"); // an invalid colour
    });

    it("should apply NOTEWORTHY styling for high scores", () => {
      const assessment = createMockAssessment({
        totalScore: 5,
        closeApproachLevel: "NOTEWORTHY",
      });
      const { container } = renderComponent(assessment);

      const card = container.firstChild as HTMLElement;
      expect(card).toHaveClass("bg-level-5/5");
    });

    it("should apply NOTABLE styling for moderate scores", () => {
      const assessment = createMockAssessment({
        totalScore: 3,
        closeApproachLevel: "NOTABLE",
      });
      const { container } = renderComponent(assessment);

      const card = container.firstChild as HTMLElement;
      expect(card).toHaveClass("bg-level-3/5");
    });

    it("should apply TRACKED styling", () => {
      const assessment = createMockAssessment({
        totalScore: 2,
        closeApproachLevel: "TRACKED",
      });
      const { container } = renderComponent(assessment);

      const card = container.firstChild as HTMLElement;
      expect(card).toHaveClass("bg-level-2/5");
    });

    it("should apply ROUTINE styling for low scores", () => {
      const assessment = createMockAssessment({
        totalScore: 1,
        closeApproachLevel: "ROUTINE",
      });
      const { container } = renderComponent(assessment);

      const card = container.firstChild as HTMLElement;
      expect(card).toHaveClass("bg-level-1/5");
    });
  });

  describe("Learn More Link", () => {
    it("should render the learn more link", () => {
      const assessment = createMockAssessment();
      renderComponent(assessment);

      const link = screen.getByRole("link", {
        name: /Learn more about alert levels/i,
      });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("href", "/close-approach-info");
    });

    it("should track PostHog event when learn more is clicked", async () => {
      const user = userEvent.setup();
      const assessment = createMockAssessment({
        totalScore: 3,
        closeApproachLevel: "NOTABLE",
        totalHazardous: 12,
      });
      renderComponent(assessment);

      const link = screen.getByRole("link", {
        name: /Learn more about alert levels/i,
      });
      await user.click(link);

      expect(mockPostHogCapture).toHaveBeenCalledWith(
        "close_approach_learn_more_clicked",
        {
          alert_level: "NOTABLE",
          alert_score: 3,
          total_hazardous: 12,
          source: "close_approach_assessment_card",
        }
      );
    });

    it("should render arrow icon in learn more link", () => {
      const assessment = createMockAssessment();
      renderComponent(assessment);

      const link = screen.getByRole("link", {
        name: /Learn more about alert levels/i,
      });
      const icon = link.querySelector("svg");
      expect(icon).toBeInTheDocument();
    });
  });

  describe("Accessibility", () => {
    it("should have proper heading structure", () => {
      const assessment = createMockAssessment();
      renderComponent(assessment);

      expect(screen.getByText("Close Approach Alert")).toBeInTheDocument();
      expect(screen.getByText("TRACKED")).toBeInTheDocument();
    });

    it("should have accessible link with descriptive text", () => {
      const assessment = createMockAssessment();
      renderComponent(assessment);

      const link = screen.getByRole("link", {
        name: /Learn more about alert levels/i,
      });
      expect(link).toBeInTheDocument();
    });
  });

  describe("Edge Cases", () => {
    it("should handle score of 0 correctly", () => {
      const assessment = createMockAssessment({
        totalScore: 0,
        closeApproachLevel: "ROUTINE",
        totalHazardous: 0,
      });
      const { container } = renderComponent(assessment);

      const scoreDisplay = container.querySelector(".text-7xl");
      expect(scoreDisplay).toHaveTextContent("0");
      expect(screen.getByText("ROUTINE")).toBeInTheDocument();
    });

    it("should handle maximum score of 5 correctly", () => {
      const assessment = createMockAssessment({
        totalScore: 5,
        closeApproachLevel: "NOTEWORTHY",
      });
      const { container } = renderComponent(assessment);

      const scoreDisplay = container.querySelector(".text-7xl");
      expect(scoreDisplay).toHaveTextContent("5");
      expect(screen.getByText("NOTEWORTHY")).toBeInTheDocument();
    });
  });
});

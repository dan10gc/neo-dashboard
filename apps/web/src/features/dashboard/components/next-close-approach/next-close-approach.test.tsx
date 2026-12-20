import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { NextApproachData } from "@/lib/transformers/transformers";

import { NextCloseApproach } from "./next-close-approach";

const createApproach = (name: string): NextApproachData => ({
  id: name,
  name,
  is_potentially_hazardous_asteroid: false,
  diameter: 100,
  velocity: 50000,
  miss_distance_km: 5000000,
  miss_distance_au: 0.0334,
  close_approach_date: "2099-01-01",
  close_approach_date_full: "2099-Jan-01 00:00",
  epoch_date_close_approach: Date.UTC(2099, 0, 1),
});

const first = createApproach("First");
const second = createApproach("Second");
const third = createApproach("Third");

describe("NextCloseApproach", () => {
  it("shows the empty state when there are no approaches", () => {
    render(<NextCloseApproach asteroidData={[]} />);

    expect(screen.getByText("No approach data available")).toBeInTheDocument();
  });

  it("moves to the last valid approach when the list shrinks", () => {
    const { rerender } = render(
      <NextCloseApproach asteroidData={[first, second, third]} />
    );
    fireEvent.click(screen.getByRole("button", { name: "Go to approach 3" }));
    expect(screen.getByText("Third")).toBeInTheDocument();

    rerender(<NextCloseApproach asteroidData={[first, second]} />);
    expect(screen.getByText("Second")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Previous approach" }));
    expect(screen.getByText("First")).toBeInTheDocument();
  });

  it("stays on the same position when a shrunken list grows again", () => {
    const { rerender } = render(
      <NextCloseApproach asteroidData={[first, second, third]} />
    );
    fireEvent.click(screen.getByRole("button", { name: "Go to approach 3" }));

    rerender(<NextCloseApproach asteroidData={[first, second]} />);
    rerender(<NextCloseApproach asteroidData={[first, second, third]} />);

    expect(screen.getByText("Second")).toBeInTheDocument();
  });

  describe("countdown", () => {
    beforeEach(() => {
      vi.useFakeTimers({ now: Date.UTC(2099, 0, 1, 0, 0, 0) });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    const soon: NextApproachData = {
      ...createApproach("Soon"),
      epoch_date_close_approach: Date.UTC(2099, 0, 1, 0, 0, 3),
    };
    const later: NextApproachData = {
      ...createApproach("Later"),
      epoch_date_close_approach: Date.UTC(2099, 0, 3, 4, 5, 10),
    };

    it("switches to the past state by itself when it reaches zero", () => {
      render(<NextCloseApproach asteroidData={[soon]} />);
      expect(screen.getByText("0d 0h 0m 3s")).toBeInTheDocument();

      act(() => vi.advanceTimersByTime(2000));
      expect(screen.getByText("0d 0h 0m 1s")).toBeInTheDocument();

      act(() => vi.advanceTimersByTime(1000));
      expect(screen.getByText("Approach Occurred")).toBeInTheDocument();
      expect(screen.getByText("Time Since Approach")).toBeInTheDocument();
    });

    it("counts down to the next approach after the first one has passed", () => {
      render(<NextCloseApproach asteroidData={[soon, later]} />);
      act(() => vi.advanceTimersByTime(3_000));
      expect(screen.getByText("Approach Occurred")).toBeInTheDocument();
      // The clock has stopped, so the next countdown must not reuse its time
      act(() => vi.advanceTimersByTime(7_000));

      fireEvent.click(screen.getByRole("button", { name: "Next approach" }));
      expect(screen.getByText("2d 4h 5m 0s")).toBeInTheDocument();

      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.getByText("2d 4h 4m 0s")).toBeInTheDocument();
    });
  });
});

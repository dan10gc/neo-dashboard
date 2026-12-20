import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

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
});

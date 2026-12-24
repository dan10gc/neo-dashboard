import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { mockNeoResponse } from "@/test/fixtures/neoResponse";
import { NASA_FEED_URL } from "@/test/mocks/neo-feed";

import { useNeoDataQuery } from "./useNeoNasaQuery";

// Mock environment variable
vi.mock("@/lib/utils", () => ({
  getEnvVar: vi.fn(() => "TEST_API_KEY"),
}));

describe("useNeoDataQuery", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    // Create a new QueryClient for each test to ensure isolation
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false, // Disable retries for tests
        },
      },
    });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it("should fetch and transform NEO data successfully", async () => {
    const { result } = renderHook(() => useNeoDataQuery(), { wrapper });

    // Initially should be loading
    expect(result.current.isLoading).toBe(true);

    // Wait for the query to complete
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Verify the data is transformed correctly
    expect(result.current.data).toBeDefined();
    expect(result.current.data?.skyWatchAsteroids).toHaveLength(5); // Based on mockNeoResponse element_count
  });

  it("should include transformed data structures", async () => {
    const { result } = renderHook(() => useNeoDataQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const data = result.current.data;
    expect(data).toBeDefined();

    // Verify all transformed data structures are present
    expect(data?.skyWatchAsteroids).toBeDefined();
    expect(Array.isArray(data?.skyWatchAsteroids)).toBe(true);

    expect(data?.asteroidCountsByDate).toBeDefined();
    expect(Array.isArray(data?.asteroidCountsByDate)).toBe(true);

    expect(data?.closeApproaches).toBeDefined();
    expect(Array.isArray(data?.closeApproaches)).toBe(true);
  });

  it("should include the tracking window", async () => {
    const { result } = renderHook(() => useNeoDataQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const data = result.current.data;
    expect(data?.trackingWindow).toBeDefined();
    expect(data?.trackingWindow.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/); // YYYY-MM-DD format
    expect(data?.trackingWindow.endDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("should include raw API response", async () => {
    const { result } = renderHook(() => useNeoDataQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const data = result.current.data;
    expect(data?.data).toBeDefined();
    expect(data?.data.near_earth_objects).toBeDefined();
    expect(data?.data.element_count).toBe(mockNeoResponse.element_count);
  });

  it("should handle errors gracefully", async () => {
    // Override MSW handler to return error
    const { worker } = await import("@/test/mocks/browser");
    const { http, HttpResponse } = await import("msw");

    worker.use(
      http.get(NASA_FEED_URL, () => {
        return new HttpResponse(null, { status: 500 });
      })
    );

    const errorQueryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });

    const errorWrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={errorQueryClient}>
        {children}
      </QueryClientProvider>
    );

    const { result } = renderHook(() => useNeoDataQuery(), {
      wrapper: errorWrapper,
    });

    // Wait for error state
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBeDefined();
    expect(result.current.data).toBeUndefined();
  });

  it("should cache data with staleTime of 5 minutes", async () => {
    const { result, rerender } = renderHook(() => useNeoDataQuery(), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const firstData = result.current.data;

    // Rerender hook - should return cached data
    rerender();

    expect(result.current.data).toBe(firstData);
    expect(result.current.isFetching).toBe(false);
  });

  it("should provide asteroid table data with correct structure", async () => {
    const { result } = renderHook(() => useNeoDataQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const asteroids = result.current.data?.skyWatchAsteroids;

    expect(asteroids).toBeDefined();
    expect(asteroids!.length).toBeGreaterThan(0);

    // Verify each row has expected properties
    const firstAsteroid = asteroids![0];
    expect(firstAsteroid).toHaveProperty("id");
    expect(firstAsteroid).toHaveProperty("name");
    expect(firstAsteroid).toHaveProperty("close_approach_date");
    expect(firstAsteroid).toHaveProperty("velocity");
    expect(firstAsteroid).toHaveProperty("miss_distance_km");
    expect(firstAsteroid).toHaveProperty("miss_distance_au");
    expect(firstAsteroid).toHaveProperty("diameter");
    expect(firstAsteroid).toHaveProperty("is_potentially_hazardous_asteroid");
  });

  it("should provide asteroid counts by date", async () => {
    const { result } = renderHook(() => useNeoDataQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const countsByDate = result.current.data?.asteroidCountsByDate;

    expect(countsByDate).toBeDefined();
    expect(Array.isArray(countsByDate)).toBe(true);

    // Should have entries for dates in mock data
    expect(countsByDate!.length).toBeGreaterThan(0);

    // Verify structure
    const firstEntry = countsByDate![0];
    expect(firstEntry).toHaveProperty("date");
    expect(firstEntry).toHaveProperty("total");
  });

  it("should provide every close approach in date order", async () => {
    const { result } = renderHook(() => useNeoDataQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.closeApproaches).toHaveLength(5);
    expect(result.current.data?.closeApproaches[0].name).toBe(
      "(2010 PK9)"
    );
  });

  it("should provide the assessment for the alert card", async () => {
    const { result } = renderHook(() => useNeoDataQuery(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // The closest PHA in the fixture is (2019 OK) at 0.0199 AU
    expect(result.current.data?.closeApproachAssessment).toMatchObject({
      level: { score: 3, name: "Close" },
      totalTracked: 5,
      totalPhas: 3,
      closestPha: { name: "(2019 OK)" },
    });
  });
});

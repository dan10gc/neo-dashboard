import { describe, expect, it } from "vitest";
import {
  getAsteroidCountsByDate,
  getSizeVelocityData,
  getAsteroidTableData,
  getCloseApproaches,
  getUpcomingCounts,
} from "./transformers";
import { assessCloseApproaches } from "./calculate-close-approach-alert";
import { mockNeoResponse } from "@/test/fixtures/neoResponse";
import { mockNeoWeekResponse } from "@/test/fixtures/neoWeekResponse";

describe("Transformers", () => {
  describe("getAsteroidCountsByDate", () => {
    it("should count asteroids by date with hazard breakdown", () => {
      const counts = getAsteroidCountsByDate(mockNeoResponse);

      expect(counts).toHaveLength(2);

      // 2024-01-01: 2 total, 1 hazardous, 1 safe
      expect(counts[0]).toEqual({
        date: "2024-01-01",
        hazardous: 1,
        safe: 1,
        total: 2,
      });

      // 2024-01-02: 3 total, 2 hazardous, 1 safe
      expect(counts[1]).toEqual({
        date: "2024-01-02",
        hazardous: 2,
        safe: 1,
        total: 3,
      });
    });

    it("should sort dates chronologically", () => {
      const counts = getAsteroidCountsByDate(mockNeoResponse);
      expect(counts[0].date).toBe("2024-01-01");
      expect(counts[1].date).toBe("2024-01-02");
    });
  });

  describe("getUpcomingCounts", () => {
    const upcomingAt = (time: string) =>
      getUpcomingCounts(mockNeoWeekResponse, Date.parse(time));

    it("counts every tracked object before the week's first pass", () => {
      expect(upcomingAt("2026-12-20T23:59:00Z")).toEqual({ total: 40, phas: 3 });
    });

    it("counts nothing once every pass has happened", () => {
      expect(upcomingAt("2026-12-28T00:00:00Z")).toEqual({ total: 0, phas: 0 });
    });

    it("stops counting an object at the moment it passes", () => {
      const [pha] = mockNeoResponse.near_earth_objects["2024-01-02"].filter(
        (neo) => neo.is_potentially_hazardous_asteroid
      );
      const response = {
        ...mockNeoResponse,
        near_earth_objects: { "2024-01-02": [pha] },
      };
      const passTime = pha.close_approach_data[0].epoch_date_close_approach;

      expect(getUpcomingCounts(response, passTime - 1)).toEqual({
        total: 1,
        phas: 1,
      });
      expect(getUpcomingCounts(response, passTime)).toEqual({
        total: 0,
        phas: 0,
      });
    });
  });

  describe("getSizeVelocityData", () => {
    it("should extract diameter, velocity (km/s), and absolute magnitude for each asteroid", () => {
      const data = getSizeVelocityData(mockNeoResponse);

      expect(data).toHaveLength(5);

      // Check first asteroid (433 Eros)
      expect(data[0]).toEqual({
        name: "433 Eros (A898 PA)",
        diameter: 49507, // Math.floor of estimated_diameter_max
        velocity: 5.54, // km/s rounded to 2 decimals
        hazardous: false,
        absoluteMagnitude: 10.31,
      });

      // Check hazardous asteroid ((2010 PK9))
      expect(data[1]).toEqual({
        name: "(2010 PK9)",
        diameter: 322,
        velocity: 18.75, // km/s rounded to 2 decimals
        hazardous: true,
        absoluteMagnitude: 21.1,
      });
    });

    it("should handle asteroids with multiple close approaches", () => {
      const data = getSizeVelocityData(mockNeoResponse);
      // Should use first close approach data
      expect(data[0].velocity).toBe(5.54); // From first approach (in km/s)
    });

    it("should include absolute magnitude from NASA data", () => {
      const data = getSizeVelocityData(mockNeoResponse);

      // Verify all asteroids have absolute magnitude
      data.forEach((asteroid) => {
        expect(asteroid.absoluteMagnitude).toBeDefined();
        expect(typeof asteroid.absoluteMagnitude).toBe("number");
      });
    });
  });

  describe("getCloseApproaches", () => {
    it("lists every tracked object in the order they pass", () => {
      const approaches = getCloseApproaches(mockNeoWeekResponse);

      expect(approaches).toHaveLength(40);
      expect(approaches.slice(0, 3).map(({ name }) => name)).toEqual([
        "(2015 XG352)",
        "(2018 RO5)",
        "(2013 UX2)",
      ]);
      expect(approaches.at(-1)?.name).toBe("(2020 AF2)");
    });

    it("gives each pass its time, distance, size and speed", () => {
      const approach = getCloseApproaches(mockNeoWeekResponse).find(
        ({ name }) => name === "33342 (1998 WT24)"
      );

      expect(approach).toMatchObject({
        isPha: true,
        time: Date.parse("2026-12-24T07:40:00Z"),
        diameter: 1479,
      });
      expect(approach?.lunarDistances).toBeCloseTo(39.38, 2);
      expect(approach?.au).toBeCloseTo(0.1012, 4);
      expect(approach?.kmPerSecond).toBeCloseTo(12.18, 1);
    });

    it("marks the PHA that the alert card names", () => {
      const closest = getCloseApproaches(mockNeoWeekResponse).filter(
        ({ isClosestPha }) => isClosestPha
      );

      // Not the closest object, which is (2020 AZ1)
      expect(closest.map(({ name }) => name)).toEqual(["(2019 YZ3)"]);
      expect(assessCloseApproaches(mockNeoWeekResponse).closestPha?.name).toBe(
        "(2019 YZ3)"
      );
    });

    it("is empty for a week without objects", () => {
      expect(
        getCloseApproaches({ ...mockNeoWeekResponse, near_earth_objects: {} })
      ).toEqual([]);
    });
  });

  describe("getAsteroidTableData", () => {
    it("should transform data for table display", () => {
      const tableData = getAsteroidTableData(mockNeoResponse);

      expect(tableData).toHaveLength(5);

      // Check first asteroid
      const firstRow = tableData[0];
      expect(firstRow).toHaveProperty("id");
      expect(firstRow).toHaveProperty("name");
      expect(firstRow).toHaveProperty("is_potentially_hazardous_asteroid");
      expect(firstRow).toHaveProperty("diameter");
      expect(firstRow).toHaveProperty("velocity");
      expect(firstRow).toHaveProperty("miss_distance_km");
      expect(firstRow).toHaveProperty("miss_distance_au");
      expect(firstRow).toHaveProperty("close_approach_date");
    });

    it("should use the closest approach for each asteroid", () => {
      // Create data with multiple approaches
      const multiApproachData = {
        ...mockNeoResponse,
        near_earth_objects: {
          "2024-01-01": [
            {
              ...mockNeoResponse.near_earth_objects["2024-01-01"][0],
              close_approach_data: [
                {
                  ...mockNeoResponse.near_earth_objects["2024-01-01"][0]
                    .close_approach_data[0],
                  miss_distance: {
                    astronomical: "0.5",
                    lunar: "194.5",
                    kilometers: "75000000",
                    miles: "46602839",
                  },
                },
                {
                  ...mockNeoResponse.near_earth_objects["2024-01-01"][0]
                    .close_approach_data[0],
                  miss_distance: {
                    astronomical: "0.2",
                    lunar: "77.8",
                    kilometers: "30000000",
                    miles: "18641136",
                  },
                },
              ],
            },
          ],
        },
      };

      const tableData = getAsteroidTableData(multiApproachData);
      // Should use the closer approach (30000000 km)
      expect(tableData[0].miss_distance_km).toBe(30000000);
    });

    it("should format numerical values correctly", () => {
      const tableData = getAsteroidTableData(mockNeoResponse);

      // All diameter and velocity should be integers (Math.floor)
      tableData.forEach((row) => {
        expect(Number.isInteger(row.diameter)).toBe(true);
        expect(Number.isInteger(row.velocity)).toBe(true);
        expect(Number.isInteger(row.miss_distance_km)).toBe(true);
      });

      // miss_distance_au should be a number
      tableData.forEach((row) => {
        expect(typeof row.miss_distance_au).toBe("number");
      });
    });

    it("should preserve hazard status", () => {
      const tableData = getAsteroidTableData(mockNeoResponse);

      // Check hazardous asteroids
      const hazardous = tableData.filter(
        (row) => row.is_potentially_hazardous_asteroid
      );
      expect(hazardous.length).toBe(3);

      // Check safe asteroids
      const safe = tableData.filter(
        (row) => !row.is_potentially_hazardous_asteroid
      );
      expect(safe.length).toBe(2);
    });
  });
});

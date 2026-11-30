import { describe, it, expect } from "vitest";
import { parseDayHours, isOpenAt, pickupSlots, parsePickupTime, parseTimeOfDay } from "./opening-hours";

describe("parseDayHours", () => {
  it("reads 24-hour ranges with a day note (the format in production)", () => {
    expect(parseDayHours("06:00 – 15:00 (MON-FRI)")).toEqual({ openMin: 360, closeMin: 900 });
  });
  it("reads am/pm ranges", () => {
    expect(parseDayHours("7:30am - 2pm")).toEqual({ openMin: 450, closeMin: 840 });
    expect(parseDayHours("6am to 3pm")).toEqual({ openMin: 360, closeMin: 900 });
  });
  it("knows closed days and gives up on nonsense", () => {
    expect(parseDayHours("Closed")).toBe("closed");
    expect(parseDayHours("by appointment")).toBeNull();
    expect(parseDayHours("")).toBeNull();
  });
});

describe("isOpenAt", () => {
  const venue = { hoursWeekday: "06:00 – 15:00", hoursSaturday: "7am - 1pm", hoursSunday: "Closed" };
  it("checks the right day type", () => {
    expect(isOpenAt(venue, 2, 8 * 60)).toBe(true);
    expect(isOpenAt(venue, 2, 15 * 60)).toBe(false); // closing time itself is closed
    expect(isOpenAt(venue, 6, 13 * 60 + 30)).toBe(false);
    expect(isOpenAt(venue, 0, 10 * 60)).toBe(false);
  });
  it("returns null when hours are unknown, so callers don't block", () => {
    expect(isOpenAt({}, 2, 600)).toBeNull();
  });
});

describe("pickupSlots", () => {
  it("runs from the later of now and opening to 15 minutes before close", () => {
    const slots = pickupSlots({ hoursWeekday: "06:00 – 15:00" }, 3, 14 * 60 + 5);
    expect(slots).toEqual([14 * 60 + 15, 14 * 60 + 30, 14 * 60 + 45]);
    expect(pickupSlots({ hoursWeekday: "06:00 – 15:00" }, 3, 0)[0]).toBe(360);
  });
  it("has none on a closed day", () => {
    expect(pickupSlots({ hoursSunday: "Closed" }, 0, 0)).toEqual([]);
  });
});

describe("parsePickupTime", () => {
  it("parses what checkout sends", () => {
    expect(parsePickupTime("ASAP")).toEqual({ kind: "now" });
    expect(parsePickupTime("Tomorrow at 9:15am")).toEqual({ kind: "scheduled", dayOffset: 1, minutes: 555 });
    expect(parsePickupTime("whenever")).toBeNull();
    expect(parseTimeOfDay("12am")).toBe(0);
  });
});

import { describe, it, expect } from "vitest";
import { assertCanFulfil } from "./order-timing";

// Melbourne venue open 6am–3pm weekdays, closed Sundays.
const venue = { hoursWeekday: "06:00 – 15:00", hoursSaturday: "7am - 1pm", hoursSunday: "Closed", settingsJson: { state: "VIC" } };
// Tue 2026-12-01, local 08:00 AEDT = 2026-11-30T21:00Z; local 16:00 = 05:00Z
const tueMorning = new Date("2026-11-30T21:00:00Z");
const tueEvening = new Date("2026-12-01T05:00:00Z");

describe("assertCanFulfil", () => {
  it("accepts ASAP while open", () => {
    expect(() => assertCanFulfil(venue, "ASAP", tueMorning)).not.toThrow();
  });
  it("refuses ASAP after closing, but allows tomorrow inside hours", () => {
    expect(() => assertCanFulfil(venue, "ASAP", tueEvening)).toThrow(/closed right now/);
    expect(() => assertCanFulfil(venue, "Tomorrow at 7am", tueEvening)).not.toThrow();
  });
  it("refuses past or out-of-hours pickups", () => {
    expect(() => assertCanFulfil(venue, "Today at 7am", tueMorning)).toThrow(/already passed/);
    expect(() => assertCanFulfil(venue, "Today at 4pm", tueMorning)).toThrow(/6am–3pm/);
  });
  it("never blocks when hours are unknown", () => {
    expect(() => assertCanFulfil({ settingsJson: null }, "ASAP", tueEvening)).not.toThrow();
  });
});

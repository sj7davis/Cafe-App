// Refuses online orders the venue can't fulfil: "ASAP" while closed, or a
// scheduled pickup outside opening hours / in the past. Uses the venue's own
// timezone and the same parser as the ordering page. Unknown hours never block.

import { TRPCError } from "@trpc/server";
import { isOpenAt, parsePickupTime, formatMinutes, hoursForWeekday } from "@contracts/opening-hours";
import type { VenueHours } from "@contracts/opening-hours";
import { localDateTime, timezoneForState, weekdayOf } from "./au-holidays";

export function assertCanFulfil(venue: VenueHours & { settingsJson?: unknown }, pickupTime: string, now = new Date()): void {
  const state = (venue.settingsJson as { state?: string } | null)?.state;
  const local = localDateTime(now, timezoneForState(state));
  const today = weekdayOf(local.date);
  const pickup = parsePickupTime(pickupTime) ?? { kind: "now" as const };

  if (pickup.kind === "now") {
    if (isOpenAt(venue, today, local.minutes) === false) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "We're closed right now — please schedule a pickup for when we're open." });
    }
    return;
  }

  if (pickup.dayOffset === 0 && pickup.minutes < local.minutes) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "That pickup time has already passed — please choose another." });
  }
  const weekday = (today + pickup.dayOffset) % 7;
  if (isOpenAt(venue, weekday, pickup.minutes) === false) {
    const day = hoursForWeekday(venue, weekday);
    const when = day && day !== "closed" ? ` We're open ${formatMinutes(day.openMin)}–${formatMinutes(day.closeMin)} that day.` : "";
    throw new TRPCError({ code: "BAD_REQUEST", message: `We're not open at that pickup time.${when}` });
  }
}

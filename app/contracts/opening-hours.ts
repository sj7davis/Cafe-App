// Opening hours, shared by the ordering page (open/closed badge, pickup slots)
// and the server (which refuses orders outside them).
//
// Venues store free-text hours per day type: hoursWeekday / hoursSaturday /
// hoursSunday, e.g. "06:00 – 15:00 (MON-FRI)", "6am - 3pm", "7:30am–2pm" or
// "Closed". Anything unparseable means "unknown" — we never block on it.

export interface VenueHours {
  hoursWeekday?: string | null;
  hoursSaturday?: string | null;
  hoursSunday?: string | null;
}

export interface DayHours { openMin: number; closeMin: number }

/** "15:00", "3pm", "3:30 pm", "06:00" → minutes past midnight. */
export function parseTimeOfDay(raw: string): number | null {
  const clean = raw.trim().toLowerCase().replace(/\s+/g, "").replace(/\./g, ":");
  const m = clean.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (min > 59) return null;
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    if (m[3] === "pm" && h !== 12) h += 12;
    if (m[3] === "am" && h === 12) h = 0;
  } else if (h > 24) {
    return null;
  }
  return h * 60 + min;
}

/** Hours for one day type. "closed" when the venue says so; null when unknown. */
export function parseDayHours(hours: string | null | undefined): DayHours | "closed" | null {
  if (!hours?.trim()) return null;
  const text = hours.replace(/\(.*?\)/g, "").trim(); // drop "(MON-FRI)" style notes
  if (/^closed$/i.test(text)) return "closed";
  const parts = text.split(/\s*(?:–|—|-|to)\s*/i);
  if (parts.length !== 2) return null;
  const openMin = parseTimeOfDay(parts[0]);
  const closeMin = parseTimeOfDay(parts[1]);
  if (openMin === null || closeMin === null || closeMin <= openMin) return null;
  return { openMin, closeMin };
}

/** weekday: 0 = Sunday … 6 = Saturday. */
export function hoursForWeekday(venue: VenueHours, weekday: number): DayHours | "closed" | null {
  if (weekday === 0) return parseDayHours(venue.hoursSunday);
  if (weekday === 6) return parseDayHours(venue.hoursSaturday);
  return parseDayHours(venue.hoursWeekday);
}

/** true/false when the hours are known for that day; null when they aren't. */
export function isOpenAt(venue: VenueHours, weekday: number, minutes: number): boolean | null {
  const day = hoursForWeekday(venue, weekday);
  if (day === null) return null;
  if (day === "closed") return false;
  return minutes >= day.openMin && minutes < day.closeMin;
}

export function formatMinutes(totalMin: number): string {
  const h = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  const suffix = h >= 12 ? "pm" : "am";
  const displayH = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return m === 0 ? `${displayH}${suffix}` : `${displayH}:${String(m).padStart(2, "0")}${suffix}`;
}

/**
 * Pickup slots (15-minute steps) for a day: from `fromMin` (e.g. now + 15)
 * until 15 minutes before close. Unknown hours fall back to the next 8 hours.
 */
export function pickupSlots(venue: VenueHours, weekday: number, fromMin: number): number[] {
  const day = hoursForWeekday(venue, weekday);
  if (day === "closed") return [];
  const start = Math.ceil(Math.max(fromMin, day ? day.openMin : fromMin) / 15) * 15;
  const end = day ? day.closeMin - 15 : Math.min(start + 8 * 60, 24 * 60 - 15);
  const slots: number[] = [];
  for (let m = start; m <= end; m += 15) slots.push(m);
  return slots;
}

/** Parse what checkout sends as pickupTime: "ASAP", "Now", "Today at 9:15am", "Tomorrow at 2pm". */
export function parsePickupTime(pickupTime: string): { kind: "now" } | { kind: "scheduled"; dayOffset: 0 | 1; minutes: number } | null {
  const t = pickupTime.trim();
  if (/^(asap|now)$/i.test(t)) return { kind: "now" };
  const m = t.match(/^(today|tomorrow)\s+at\s+(.+)$/i);
  if (!m) return null;
  const minutes = parseTimeOfDay(m[2]);
  if (minutes === null) return null;
  return { kind: "scheduled", dayOffset: m[1].toLowerCase() === "today" ? 0 : 1, minutes };
}

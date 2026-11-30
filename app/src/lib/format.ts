// One way to show money and dates everywhere. Before this, the same figure
// rendered as "$12345.60", "$12,346" and "$12,345.60" on different screens,
// and dates followed the device's locale (month/day on a US-set iPad).

const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
const moneyWhole = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });

/** $12,345.60 — accepts numbers or numeric strings (DB numerics arrive as strings). */
export function formatMoney(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  return money.format(Number.isFinite(n) ? n : 0);
}

/** $12,346 — for headline KPIs where cents are noise. */
export function formatMoneyWhole(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  return moneyWhole.format(Number.isFinite(n) ? n : 0);
}

/** 17 Nov 2026 */
export function formatDate(value: Date | string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

/** 17 Nov 2026, 9:05 am */
export function formatDateTime(value: Date | string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("en-AU", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

/** 9:05 am */
export function formatTime(value: Date | string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });
}

export function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency, currencyDisplay: "code" })
    .format(amount || 0) // also turns -0 into 0
    .replace(/\u00a0/g, " ")
}

/** Short form for chart axes, for example 12K. */
export function formatCompact(value: number) {
  return new Intl.NumberFormat("en", { notation: value >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value)
}

/** yyyy-mm-dd in the user's own time zone. */
export function toISODate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, "0")}`
}

/** Takes yyyy-mm-dd. */
export function formatDate(isoDate: string, options: Intl.DateTimeFormatOptions = { year: "numeric", month: "short", day: "numeric" }) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-GB", options)
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "U"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

type Cell = string | number | null | undefined

function toCell(value: Cell) {
  if (value === null || value === undefined) return ""
  if (typeof value === "number") return String(value)
  // Spreadsheets would run text that starts like this as a formula.
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Downloads the rows as a file that Excel opens with Sinhala and other letters intact. */
export function downloadCsv(fileName: string, headers: string[], rows: Cell[][]) {
  const text = [headers, ...rows].map((row) => row.map(toCell).join(",")).join("\r\n")
  const url = URL.createObjectURL(new Blob(["\ufeff", text], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

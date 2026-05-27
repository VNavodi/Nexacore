"use client"

import { useEffect, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { AlertTriangle, Download } from "lucide-react"
import { toast } from "sonner"
import { SalesChart } from "@/components/dashboard/sales-chart"
import { StatTile } from "@/components/dashboard/stat-tile"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ReportAPI, SalesReport, StockReportRow } from "@/lib/api/reportAPI"
import { useMoney } from "@/lib/app-state"
import { downloadCsv } from "@/lib/csv"
import { formatDate, toISODate } from "@/lib/format"

/** Longer periods are drawn per month, because the columns would become too thin. */
const MAX_DAYS_IN_CHART = 62

function daysAgo(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return toISODate(date)
}

function presets() {
  const now = new Date()
  const today = toISODate(now)
  const year = now.getFullYear()
  const month = now.getMonth()
  return [
    { label: "Today", from: today, to: today },
    { label: "Last 7 days", from: daysAgo(6), to: today },
    { label: "Last 30 days", from: daysAgo(29), to: today },
    { label: "This month", from: toISODate(new Date(year, month, 1)), to: today },
    { label: "Last month", from: toISODate(new Date(year, month - 1, 1)), to: toISODate(new Date(year, month, 0)) },
    { label: "This year", from: toISODate(new Date(year, 0, 1)), to: today },
  ]
}

/** One entry per day or month of the period, including those without sales. */
function chartData(report: SalesReport, from: string, to: string) {
  const start = new Date(`${from}T00:00:00`)
  const end = new Date(`${to}T00:00:00`)
  const perMonth = (end.getTime() - start.getTime()) / 86_400_000 >= MAX_DAYS_IN_CHART
  const keyLength = perMonth ? 7 : 10
  const sums = new Map<string, number[]>()

  for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    sums.set(toISODate(date).slice(0, keyLength), [0, 0])
  }
  for (const day of report.days) {
    const sum = sums.get(day.date.slice(0, keyLength))
    if (!sum) continue
    sum[0] += day.sales
    sum[1] += day.profit
  }
  return Array.from(sums, ([key, values]) => ({
    label: perMonth
      ? formatDate(`${key}-01`, { month: "short", year: "numeric" })
      : formatDate(key, { day: "numeric", month: "short" }),
    values,
  }))
}

function EmptyRow({ columns, text }: { columns: number; text: string }) {
  return (
    <TableRow>
      <TableCell colSpan={columns} className="py-8 text-center text-muted-foreground">{text}</TableCell>
    </TableRow>
  )
}

function SalesTab() {
  const [range, setRange] = useState(() => ({ from: daysAgo(29), to: toISODate(new Date()) }))
  const [loaded, setLoaded] = useState<{ from: string; to: string; report: SalesReport } | null>(null)
  const money = useMoney()
  const isValid = Boolean(range.from && range.to && range.from <= range.to)

  useEffect(() => {
    if (!isValid) return
    let isCurrent = true
    ReportAPI.getSales(range.from, range.to)
      .then((report) => isCurrent && setLoaded({ ...range, report }))
      .catch((error: Error) => isCurrent && toast.error(error.message))
    return () => {
      isCurrent = false
    }
  }, [range, isValid])

  const chart = useMemo(() => (loaded ? chartData(loaded.report, loaded.from, loaded.to) : []), [loaded])
  const isStale = !loaded || loaded.from !== range.from || loaded.to !== range.to
  const report = loaded?.report
  const costKnownSales = report ? report.totals.sales - report.totals.salesWithoutCost : 0

  const exportDays = () => {
    if (!loaded) return
    downloadCsv(`sales-${loaded.from}-to-${loaded.to}.csv`,
      ["Date", "Invoices", "Sales before tax", "Tax", "Total", "Profit"],
      loaded.report.days.map((day) => [day.date, day.invoices, day.sales, day.tax, day.grandTotal, day.profit]))
  }

  const exportProducts = () => {
    if (!loaded) return
    downloadCsv(`item-profit-${loaded.from}-to-${loaded.to}.csv`,
      ["SKU", "Item", "Quantity", "Sales before tax", "Cost", "Profit"],
      loaded.report.products.map((row) => [row.sku, row.name, row.quantity, row.sales, row.cost, row.profit]))
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div className="space-y-1">
            <Label htmlFor="report-from">From</Label>
            <Input id="report-from" type="date" className="w-40" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="report-to">To</Label>
            <Input id="report-to" type="date" className="w-40" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
          </div>
          <div className="flex flex-wrap gap-2">
            {presets().map(({ label, from, to }) => (
              <Button key={label} size="sm" variant={range.from === from && range.to === to ? "default" : "outline"} onClick={() => setRange({ from, to })}>
                {label}
              </Button>
            ))}
          </div>
          {!isValid && <p className="w-full text-sm text-destructive">Choose a start date that is not after the end date.</p>}
        </CardContent>
      </Card>

      {!report ? (
        <p className="text-muted-foreground">Loading report...</p>
      ) : (
        <div className={`space-y-6 ${isStale ? "opacity-50" : ""}`} aria-busy={isStale}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile label="Sales before tax" value={money(report.totals.sales)} detail={`${report.totals.invoices} invoices, after discounts`} />
            <StatTile label="Tax charged" value={money(report.totals.tax)} detail={`${money(report.totals.grandTotal)} including tax`} />
            <StatTile label="Cost of items sold" value={money(report.totals.cost)} />
            <StatTile
              label="Profit"
              value={money(report.totals.profit)}
              detail={costKnownSales > 0 ? `${((report.totals.profit / costKnownSales) * 100).toFixed(1)}% of sales` : undefined}
            />
          </div>
          {report.totals.salesWithoutCost > 0 && (
            <p className="text-sm text-muted-foreground">
              Cost and profit leave out {money(report.totals.salesWithoutCost)} of older sales, because item costs were not recorded then.
            </p>
          )}

          <Card>
            <CardHeader><CardTitle className="text-base">Sales and profit</CardTitle></CardHeader>
            <CardContent><SalesChart data={chart} series={["Sales before tax", "Profit"]} /></CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">By item</CardTitle>
              <Button variant="outline" size="sm" onClick={exportProducts} disabled={isStale || report.products.length === 0}>
                <Download className="mr-2 h-4 w-4" />Export CSV
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Quantity</TableHead>
                    <TableHead className="text-right">Sales before tax</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Profit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.products.length === 0 && <EmptyRow columns={6} text="No sales in this period" />}
                  {report.products.map((row, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-mono text-sm">{row.sku ?? "-"}</TableCell>
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell className="text-right tabular-nums">{row.quantity.toLocaleString()}</TableCell>
                      <TableCell className="text-right tabular-nums">{money(row.sales)}</TableCell>
                      <TableCell className="text-right tabular-nums">{row.cost === null ? "-" : money(row.cost)}</TableCell>
                      <TableCell className="text-right tabular-nums">{row.profit === null ? "-" : money(row.profit)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">By day</CardTitle>
              <Button variant="outline" size="sm" onClick={exportDays} disabled={isStale || report.days.length === 0}>
                <Download className="mr-2 h-4 w-4" />Export CSV
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Invoices</TableHead>
                    <TableHead className="text-right">Sales before tax</TableHead>
                    <TableHead className="text-right">Tax</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Profit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.days.length === 0 && <EmptyRow columns={6} text="No sales in this period" />}
                  {report.days.map((day) => (
                    <TableRow key={day.date}>
                      <TableCell>{formatDate(day.date)}</TableCell>
                      <TableCell className="text-right tabular-nums">{day.invoices}</TableCell>
                      <TableCell className="text-right tabular-nums">{money(day.sales)}</TableCell>
                      <TableCell className="text-right tabular-nums">{money(day.tax)}</TableCell>
                      <TableCell className="text-right tabular-nums">{money(day.grandTotal)}</TableCell>
                      <TableCell className="text-right tabular-nums">{money(day.profit)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

function StockTab({ rows, lowOnly }: { rows: StockReportRow[] | null; lowOnly: boolean }) {
  const money = useMoney()
  if (!rows) return <p className="text-muted-foreground">Loading report...</p>

  const shown = lowOnly ? rows.filter((row) => row.lowStock) : rows
  const sum = (pick: (row: StockReportRow) => number) => shown.reduce((total, row) => total + pick(row), 0)
  const costValue = sum((row) => row.costValue)
  const salesValue = sum((row) => row.salesValue)

  const exportRows = () =>
    downloadCsv(`${lowOnly ? "low-stock" : "stock-value"}-${toISODate(new Date())}.csv`,
      ["SKU", "Item", "Category", "In stock", "Reorder level", "Cost price", "Selling price", "Value at cost", "Value at selling price"],
      shown.map((row) => [row.sku, row.name, row.category, row.stockOnHand, row.reorderLevel, row.costPrice, row.sellingPrice, row.costValue, row.salesValue]))

  return (
    <div className="space-y-6">
      {!lowOnly && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatTile label="Units in stock" value={sum((row) => row.stockOnHand).toLocaleString()} detail={`${shown.length} items`} />
          <StatTile label="Value at cost" value={money(costValue)} />
          <StatTile label="Value at selling price" value={money(salesValue)} detail={`${money(salesValue - costValue)} more than cost`} />
        </div>
      )}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">{lowOnly ? "Items at or below their reorder level" : "Stock by item"}</CardTitle>
          <Button variant="outline" size="sm" onClick={exportRows} disabled={shown.length === 0}>
            <Download className="mr-2 h-4 w-4" />Export CSV
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">In stock</TableHead>
                <TableHead className="text-right">Reorder level</TableHead>
                <TableHead className="text-right">Cost price</TableHead>
                <TableHead className="text-right">Value at cost</TableHead>
                <TableHead className="text-right">Value at selling price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.length === 0 && <EmptyRow columns={8} text={lowOnly ? "No items are low on stock" : "No items yet"} />}
              {shown.map((row) => (
                <TableRow key={row.sku}>
                  <TableCell className="font-mono text-sm">{row.sku}</TableCell>
                  <TableCell className="font-medium">
                    {row.name}
                    {row.lowStock && !lowOnly && (
                      <Badge variant="outline" className="ml-2 gap-1"><AlertTriangle className="h-3 w-3 text-amber-600" />Low</Badge>
                    )}
                  </TableCell>
                  <TableCell>{row.category ?? "-"}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.stockOnHand.toLocaleString()}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.reorderLevel.toLocaleString()}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(row.costPrice)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(row.costValue)}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(row.salesValue)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export function ReportsContent() {
  const firstTab = useSearchParams().get("tab") === "low-stock" ? "low-stock" : "sales"
  const [stock, setStock] = useState<StockReportRow[] | null>(null)

  useEffect(() => {
    ReportAPI.getStock().then(setStock).catch((error: Error) => toast.error(error.message))
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-foreground">Reports</h1>
      <Tabs defaultValue={firstTab}>
        <TabsList>
          <TabsTrigger value="sales">Sales &amp; Profit</TabsTrigger>
          <TabsTrigger value="stock">Stock Value</TabsTrigger>
          <TabsTrigger value="low-stock">Low Stock</TabsTrigger>
        </TabsList>
        <TabsContent value="sales" className="mt-4"><SalesTab /></TabsContent>
        <TabsContent value="stock" className="mt-4"><StockTab rows={stock} lowOnly={false} /></TabsContent>
        <TabsContent value="low-stock" className="mt-4"><StockTab rows={stock} lowOnly /></TabsContent>
      </Tabs>
    </div>
  )
}

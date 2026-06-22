"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { AlertTriangle, Boxes, CalendarDays, Receipt, ShoppingCart, Truck } from "lucide-react"
import { SalesChart } from "@/components/dashboard/sales-chart"
import { CardToolbar, EmptyRow, PageHeader, TableCard } from "@/components/dashboard/page-parts"
import { StatTile } from "@/components/dashboard/stat-tile"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dashboard, ReportAPI } from "@/lib/api/reportAPI"
import { useMoney } from "@/lib/app-state"
import { formatDate, toISODate } from "@/lib/format"

const plural = (count: number, word: string) => `${count.toLocaleString()} ${word}${count === 1 ? "" : "s"}`

export function DashboardContent() {
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState("")
  const money = useMoney()

  useEffect(() => {
    ReportAPI.getDashboard().then(setData).catch((err: Error) => setError(err.message))
  }, [])

  if (!data) {
    return <p className={error ? "text-destructive" : "text-muted-foreground"}>{error || "Loading dashboard..."}</p>
  }

  const { totals, dailySales, topProducts, recentInvoices } = data
  const last30Days = dailySales.reduce((sum, day) => sum + day.total, 0)

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description={formatDate(toISODate(new Date()), { weekday: "long", day: "numeric", month: "long", year: "numeric" })} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-6 2xl:grid-cols-5">
        <StatTile className="sm:col-span-3 2xl:col-span-1" icon={ShoppingCart} label="Sales today" value={money(totals.todaySales)} detail={plural(totals.todayInvoices, "invoice")} href="/sales-orders" />
        <StatTile className="sm:col-span-3 2xl:col-span-1" icon={CalendarDays} label="Sales this month" value={money(totals.monthSales)} detail={plural(totals.monthInvoices, "invoice")} href="/reports" />
        <StatTile
          className="sm:col-span-2 2xl:col-span-1"
          icon={Boxes}
          label="Stock on hand"
          value={plural(totals.stockUnits, "unit")}
          detail={`${money(totals.stockValue)} at cost, ${plural(totals.products, "item")}`}
          href="/items"
        />
        <StatTile
          className="sm:col-span-2 2xl:col-span-1"
          icon={AlertTriangle}
          label="Low stock"
          value={plural(totals.lowStockProducts, "item")}
          detail={
            totals.lowStockProducts > 0 ? (
              <span className="text-amber-800 dark:text-amber-300">At or below the reorder level</span>
            ) : (
              "Nothing to reorder"
            )
          }
          href="/reports?tab=low-stock"
        />
        <StatTile
          className="sm:col-span-2 2xl:col-span-1"
          icon={Truck}
          label="Open purchase orders"
          value={totals.openPurchaseOrders.toLocaleString()}
          detail={`${money(totals.openPurchaseValue)} in total`}
          href="/purchase-orders"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Sales in the last 30 days</CardTitle>
            <p className="text-sm text-muted-foreground">{money(last30Days)} including tax</p>
          </CardHeader>
          <CardContent>
            <SalesChart
              series={["Sales"]}
              data={dailySales.map((day) => ({
                label: formatDate(day.date, { day: "numeric", month: "short" }),
                values: [day.total],
              }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top selling items</CardTitle>
            <p className="text-sm text-muted-foreground">Last 30 days, by quantity</p>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sales yet.</p>
            ) : (
              <ol className="space-y-4">
                {topProducts.map((product, index) => (
                  <li key={index} className="text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="truncate font-medium">{product.name}</span>
                      <span className="shrink-0 tabular-nums">{product.quantity.toLocaleString()} sold</span>
                    </div>
                    <div className="mt-1.5 h-2">
                      <div
                        className="h-full rounded-r-sm"
                        style={{ background: "var(--viz-1)", width: `${(product.quantity / topProducts[0].quantity) * 100}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{money(product.sales)} before tax</p>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      <TableCard>
        <CardToolbar title="Latest invoices">
          <Link href="/sales-orders" className="text-sm font-medium text-brand hover:underline">See all sales</Link>
        </CardToolbar>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentInvoices.length === 0 ? (
                <EmptyRow columns={4} icon={Receipt} text="No invoices yet" hint="Your first sale will show up here." />
              ) : (
                recentInvoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell>
                      <Link className="font-medium hover:underline" href={`/sales-orders?q=${encodeURIComponent(invoice.invoiceNumber)}`}>
                        {invoice.invoiceNumber}
                      </Link>
                      {invoice.status === "CANCELLED" && <Badge variant="destructive" className="ml-2">Cancelled</Badge>}
                    </TableCell>
                    <TableCell>{invoice.customerName}</TableCell>
                    <TableCell>{formatDate(invoice.invoiceDate)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(invoice.grandTotal)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
      </TableCard>
    </div>
  )
}

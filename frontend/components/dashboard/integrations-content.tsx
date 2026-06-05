"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Copy, Loader2, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { API_BASE_URL } from "@/lib/api/client"
import { ExternalOrder, IntegrationAPI, OrderStatus } from "@/lib/api/integrationAPI"
import { setAppState, useAppState, useCanManage, useMoney } from "@/lib/app-state"

const webhookUrl = `${API_BASE_URL}/sales/webhook`

const exampleOrder = `{
  "orderId": "1001",
  "source": "POS",
  "customerName": "Kamal Perera",
  "items": [
    { "sku": "SKU-001", "quantity": 2, "unitPrice": 150.00 }
  ],
  "totalAmount": 300.00
}`

const statuses: Record<OrderStatus, { label: string; className: string }> = {
  CONFLICT: { label: "Needs attention", className: "border-amber-200 bg-amber-50 text-amber-800" },
  FAILED: { label: "Failed", className: "border-red-200 bg-red-50 text-red-700" },
  PENDING: { label: "Will be retried", className: "border-blue-200 bg-blue-50 text-blue-700" },
  SUCCESS: { label: "Invoiced", className: "border-green-200 bg-green-50 text-green-700" },
  DISMISSED: { label: "Dismissed", className: "text-muted-foreground" },
  LEGACY: { label: "Not invoiced", className: "text-muted-foreground" },
}

const formatTime = (time: string) =>
  new Date(time).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })

const showError = (error: unknown) => toast.error(error instanceof Error ? error.message : "Something went wrong")

export function IntegrationsContent() {
  const { integrationStatus: status } = useAppState()
  const canManage = useCanManage()
  const money = useMoney()
  const [orders, setOrders] = useState<ExternalOrder[] | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

  const load = async () => {
    try {
      const [newOrders, integrationStatus] = await Promise.all([IntegrationAPI.getOrders(), IntegrationAPI.getStatus()])
      setOrders(newOrders)
      setAppState({ integrationStatus })
    } catch (error) {
      showError(error)
    }
  }

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [])

  const refresh = async () => {
    setIsRefreshing(true)
    await load()
    setIsRefreshing(false)
  }

  const run = async (order: ExternalOrder, action: () => Promise<ExternalOrder>) => {
    setBusyId(order.id)
    try {
      const result = await action()
      if (result.status === "SUCCESS") toast.success(`${result.invoiceNumber} was made for order ${order.orderId}`)
      else if (result.status === "DISMISSED") toast.success(`Order ${order.orderId} dismissed`)
      else toast.error(result.message ?? "The order could not be processed")
    } catch (error) {
      showError(error)
    }
    await load()
    setBusyId(null)
  }

  const handleDismiss = (order: ExternalOrder) => {
    if (window.confirm(`Dismiss order ${order.orderId}? No invoice will be made and stock will not change. This cannot be undone.`)) {
      void run(order, () => IntegrationAPI.dismiss(order.id))
    }
  }

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(`${label} copied`)
    } catch {
      toast.error("The browser did not allow copying")
    }
  }

  const numbers = [
    { label: "Need attention", value: status?.needsAttention },
    { label: "Waiting for a retry", value: status?.pending },
    { label: "Received today", value: status?.receivedToday },
    { label: "Last order", value: status && (status.lastReceivedAt ? formatTime(status.lastReceivedAt) : "None yet") },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Integrations</h1>
          <p className="text-sm text-muted-foreground">Orders from your POS or website become invoices and reduce stock.</p>
        </div>
        <Button variant="outline" onClick={() => void refresh()} disabled={isRefreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {status && !status.enabled && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Orders are refused because the server has no webhook secret. Set NEXACORE_WEBHOOK_SECRET in the .env file and restart the server.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {numbers.map(({ label, value }) => (
          <Card key={label}>
            <CardContent>
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="mt-1 text-xl font-semibold">{value ?? "-"}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Orders</CardTitle>
          <CardDescription>
            Orders that need attention come first. Correct the problem, for example by adding the item or its stock, and then press Retry.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Received</TableHead>
                <TableHead>Items</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                {canManage && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {!orders?.length && (
                <TableRow>
                  <TableCell colSpan={canManage ? 6 : 5} className="py-8 text-center text-muted-foreground">
                    {orders ? "No orders received yet" : "Loading orders..."}
                  </TableCell>
                </TableRow>
              )}
              {orders?.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <p className="font-medium">{order.orderId ?? "-"}</p>
                    <p className="text-xs text-muted-foreground">{[order.source, order.customerName].filter(Boolean).join(" · ")}</p>
                  </TableCell>
                  <TableCell>{formatTime(order.receivedAt)}</TableCell>
                  <TableCell className="max-w-[200px] whitespace-normal break-words">
                    {order.items.map((item) => `${item.sku} × ${item.quantity}`).join(", ") || "-"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{order.totalAmount === null ? "-" : money(order.totalAmount)}</TableCell>
                  <TableCell className="max-w-[320px] whitespace-normal">
                    <Badge variant="outline" className={statuses[order.status].className}>{statuses[order.status].label}</Badge>
                    {order.invoiceNumber && (
                      <Link className="ml-2 font-medium hover:underline" href={`/sales-orders?q=${encodeURIComponent(order.invoiceNumber)}`}>
                        {order.invoiceNumber}
                      </Link>
                    )}
                    {order.message && <p className="mt-1 text-xs text-muted-foreground">{order.message}</p>}
                    {order.resolvedBy && <p className="mt-1 text-xs text-muted-foreground">By {order.resolvedBy}</p>}
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      {["CONFLICT", "FAILED", "PENDING"].includes(order.status) && (
                        <div className="flex items-center justify-end gap-2">
                          {busyId === order.id && <Loader2 className="h-4 w-4 animate-spin" />}
                          {order.conflictType === "TOTAL_MISMATCH" && (
                            <Button size="sm" disabled={busyId !== null} onClick={() => void run(order, () => IntegrationAPI.retry(order.id, true))}>
                              Use invoice total
                            </Button>
                          )}
                          <Button size="sm" variant="outline" disabled={busyId !== null} onClick={() => void run(order, () => IntegrationAPI.retry(order.id, false))}>
                            Retry
                          </Button>
                          <Button size="sm" variant="ghost" disabled={busyId !== null} onClick={() => handleDismiss(order)}>
                            Dismiss
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Connect a POS or website</CardTitle>
          <CardDescription>For the person who programs the POS. It must be able to reach this server over the network.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex items-center gap-2">
            <code className="overflow-x-auto rounded bg-muted px-3 py-2">POST {webhookUrl}</code>
            <Button variant="ghost" size="icon" title="Copy address" onClick={() => void handleCopy(webhookUrl, "Address")}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>
              Send the header <code>X-Signature</code>: the Base64 HMAC-SHA256 of the exact request body, made with NEXACORE_WEBHOOK_SECRET from the server&apos;s .env file.
            </li>
            <li>Only orderId and items with sku and quantity are required. Without unitPrice, the item&apos;s selling price is used.</li>
            <li>Send an order again if there is no answer or an error. The same source and orderId never make a second invoice.</li>
            <li>To try it, run <code>node scripts/send-test-order.mjs SKU 1</code> in the project folder. This makes a real invoice.</li>
          </ul>
          <pre className="overflow-x-auto rounded bg-muted p-3 text-xs">{exampleOrder}</pre>
        </CardContent>
      </Card>
    </div>
  )
}

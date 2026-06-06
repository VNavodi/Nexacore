import { apiRequest } from "@/lib/api/client"

/** LEGACY orders are from before orders created invoices. */
export type OrderStatus = "PENDING" | "SUCCESS" | "CONFLICT" | "FAILED" | "DISMISSED" | "LEGACY"

export interface ExternalOrder {
  id: number
  source: string
  orderId: string | null
  status: OrderStatus
  /** Only a total mismatch can be accepted as it is. */
  conflictType: "TOTAL_MISMATCH" | "CANNOT_SELL" | null
  message: string | null
  invoiceId: number | null
  invoiceNumber: string | null
  customerName: string | null
  totalAmount: number | null
  items: { sku: string; quantity: number }[]
  receivedAt: string
  processedAt: string | null
  resolvedBy: string | null
}

export interface IntegrationStatus {
  /** False until the webhook secret is set on the server. */
  enabled: boolean
  /** Conflicts and failed orders. */
  needsAttention: number
  pending: number
  receivedToday: number
  lastReceivedAt: string | null
}

export const IntegrationAPI = {
  getStatus: () => apiRequest<IntegrationStatus>("/integrations/status", { errorMessage: "Failed to load the status" }),

  getOrders: () => apiRequest<ExternalOrder[]>("/integrations/orders", { errorMessage: "Failed to load orders" }),

  retry: (id: number, acceptTotal: boolean) =>
    apiRequest<ExternalOrder>(`/integrations/orders/${id}/retry`, {
      method: "POST",
      body: { acceptTotal },
      errorMessage: "Failed to retry the order",
    }),

  dismiss: (id: number) =>
    apiRequest<ExternalOrder>(`/integrations/orders/${id}/dismiss`, { method: "POST", errorMessage: "Failed to dismiss the order" }),
}

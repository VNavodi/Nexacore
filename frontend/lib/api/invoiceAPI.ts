import { apiRequest } from "@/lib/api/client"

export interface Invoice {
  id: number
  invoiceNumber: string
  customerId: number | null
  customerName: string
  /** yyyy-mm-dd */
  invoiceDate: string
  /** Before discounts. */
  subtotal: number
  tax: number
  /** For example "VAT 18%", or null when no tax applied. */
  taxLabel: string | null
  grandTotal: number
  status: "CONFIRMED" | "CANCELLED"
  items: {
    skuNumber: string | null
    itemName: string
    qty: number
    unitPrice: number
    discount: number | null
    lineTotal: number
  }[]
}

export interface CreateInvoiceRequest {
  customerId: number | null
  customerName: string
  invoiceDate: string
  items: { skuNumber: string; qty: number; discount: number }[]
}

export function getDiscountAmount(invoice: Invoice) {
  return invoice.subtotal + invoice.tax - invoice.grandTotal
}

export const InvoiceAPI = {
  getInvoices: () => apiRequest<Invoice[]>("/invoices", { errorMessage: "Failed to load invoice list" }),

  getInvoice: (id: string) => apiRequest<Invoice>(`/invoices/${id}`, { errorMessage: "Failed to load the invoice" }),

  createInvoice: (data: CreateInvoiceRequest) =>
    apiRequest<Invoice>("/invoices", { method: "POST", body: data, errorMessage: "Failed to save invoice." }),

  cancelInvoice: (id: number) =>
    apiRequest<Invoice>(`/invoices/${id}/cancel`, { method: "POST", errorMessage: "Failed to cancel invoice." }),
}

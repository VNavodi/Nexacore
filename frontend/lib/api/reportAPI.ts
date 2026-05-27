import { apiRequest } from "@/lib/api/client"

export interface Dashboard {
  totals: {
    todayInvoices: number
    todaySales: number
    monthInvoices: number
    monthSales: number
    products: number
    stockUnits: number
    stockValue: number
    lowStockProducts: number
    openPurchaseOrders: number
    openPurchaseValue: number
  }
  dailySales: { date: string; invoices: number; total: number }[]
  topProducts: { sku: string | null; name: string; quantity: number; sales: number }[]
  recentInvoices: {
    id: number
    invoiceNumber: string
    customerName: string
    invoiceDate: string
    status: "CONFIRMED" | "CANCELLED"
    grandTotal: number
  }[]
}

/** sales is after discounts and before tax. */
export interface SalesReport {
  totals: {
    invoices: number
    sales: number
    tax: number
    grandTotal: number
    cost: number
    profit: number
    /** Sales made before item costs were recorded. They are not part of cost and profit. */
    salesWithoutCost: number
  }
  /** Only days with sales. */
  days: { date: string; invoices: number; sales: number; tax: number; grandTotal: number; profit: number }[]
  products: {
    sku: string | null
    name: string
    quantity: number
    sales: number
    cost: number | null
    profit: number | null
  }[]
}

export interface StockReportRow {
  sku: string
  name: string
  category: string | null
  stockOnHand: number
  reorderLevel: number
  lowStock: boolean
  costPrice: number
  sellingPrice: number
  costValue: number
  salesValue: number
}

export interface SearchResult {
  type: "item" | "invoice" | "purchase-order" | "customer" | "vendor"
  id: number
  title: string
  subtitle: string | null
  /** Finds the record in the search box of its own screen. */
  term: string
}

export const ReportAPI = {
  getDashboard: () => apiRequest<Dashboard>("/reporting/dashboard", { errorMessage: "Failed to load the dashboard" }),

  /** Dates are yyyy-mm-dd and both are included. */
  getSales: (from: string, to: string) =>
    apiRequest<SalesReport>(`/reporting/sales?from=${from}&to=${to}`, { errorMessage: "Failed to load the sales report" }),

  getStock: () => apiRequest<StockReportRow[]>("/reporting/stock", { errorMessage: "Failed to load the stock report" }),

  search: (text: string) => apiRequest<SearchResult[]>(`/reporting/search?q=${encodeURIComponent(text)}`),
}

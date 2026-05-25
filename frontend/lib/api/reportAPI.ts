import { apiRequest } from "@/lib/api/client"

export interface SalesSummaryResponse {
  date: string;
  invoiceCount: number;
  totalAmount: number;
}

export class ReportAPI {
  static getSalesSummary() {
    return apiRequest<SalesSummaryResponse[]>("/invoices/summary", { errorMessage: "Failed to fetch sales summary" })
  }
}

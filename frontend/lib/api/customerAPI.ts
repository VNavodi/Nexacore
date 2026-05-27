import { apiRequest } from "@/lib/api/client"

export interface CustomerRequest {
  name: string
  phone: string
  email: string
  address: string
}

export interface Customer {
  id: number
  name: string
  phone: string | null
  email: string | null
  address: string | null
}

/** The figures leave out cancelled invoices. */
export interface CustomerWithSales extends Customer {
  invoiceCount: number
  totalSales: number
  lastInvoiceDate: string | null
}

export const CustomerAPI = {
  getCustomers: () => apiRequest<CustomerWithSales[]>("/customers", { errorMessage: "Failed to load customers" }),

  createCustomer: (data: CustomerRequest) =>
    apiRequest<Customer>("/customers", { method: "POST", body: data, errorMessage: "Failed to save customer" }),

  updateCustomer: (id: number, data: CustomerRequest) =>
    apiRequest<Customer>(`/customers/${id}`, { method: "PUT", body: data, errorMessage: "Failed to save customer" }),

  deleteCustomer: (id: number) =>
    apiRequest<void>(`/customers/${id}`, { method: "DELETE", errorMessage: "Failed to delete customer" }),
}

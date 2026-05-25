import { apiRequest } from "@/lib/api/client"

export interface VendorSuppliedProductRequest {
  productName: string
  category: string
}

export interface VendorSuppliedProductResponse {
  id: number
  productName: string
  category: string
}

export interface VendorRequest {
  companyName: string
  phone?: string
  email?: string
  accountName?: string
  bankName?: string
  branchName?: string
  accountNumber?: string
  suppliedProducts: VendorSuppliedProductRequest[]
}

export interface VendorResponse {
  id: number
  companyName: string
  phone?: string
  email?: string
  accountName?: string
  bankName?: string
  branchName?: string
  accountNumber?: string
  suppliedProducts: VendorSuppliedProductResponse[]
  createdAt: string
  updatedAt: string
}

export class VendorAPI {
  static getAllVendors() {
    return apiRequest<VendorResponse[]>("/vendors", { errorMessage: "Failed to fetch vendors" })
  }

  static createVendor(data: VendorRequest) {
    return apiRequest<VendorResponse>("/vendors", {
      method: "POST",
      body: data,
      errorMessage: "Failed to create vendor",
    })
  }

  static updateVendor(id: number, data: VendorRequest) {
    return apiRequest<VendorResponse>(`/vendors/${id}`, {
      method: "PUT",
      body: data,
      errorMessage: "Failed to update vendor",
    })
  }

  static deleteVendor(id: number) {
    return apiRequest<void>(`/vendors/${id}`, { method: "DELETE", errorMessage: "Failed to delete vendor" })
  }
}

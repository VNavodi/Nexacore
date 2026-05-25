import { apiRequest } from "@/lib/api/client"

export interface CustomAttribute {
  key: string;
  value: string;
}

export interface ProductRequest {
  sku: string;
  name: string;
  category: string;
  costPrice: number;
  sellingPrice: number;
  openingStock: number;
  reorderLevel: number;
}

export interface StockAdjustmentRequest {
  sku: string;
  quantity: number;
  operation: string;
  reason?: string;
  notes?: string;
}


export interface ProductResponse {
  id: number;
  sku: string;
  name: string;
  category: string;
  costPrice: number;
  sellingPrice: number;
  reorderLevel: number;
  stockOnHand: number;
  createdAt: string;
  updatedAt: string;
}

export class ProductAPI {
  static createProduct(data: ProductRequest) {
    return apiRequest<ProductResponse>("/products", {
      method: "POST",
      body: data,
      errorMessage: "Failed to create product",
    })
  }

  static updateProduct(id: number, data: ProductRequest) {
    return apiRequest<ProductResponse>(`/products/${id}`, {
      method: "PUT",
      body: data,
      errorMessage: "Failed to update product",
    })
  }

  static getAllProducts() {
    return apiRequest<ProductResponse[]>("/products", { errorMessage: "Failed to fetch products" })
  }

  static getProductById(id: number) {
    return apiRequest<ProductResponse>(`/products/${id}`, { errorMessage: "Product not found" })
  }

  static getProductBySku(sku: string) {
    return apiRequest<ProductResponse>(`/products/sku/${encodeURIComponent(sku)}`, {
      errorMessage: "Product not found",
    })
  }

  static deleteProduct(id: number) {
    return apiRequest<void>(`/products/${id}`, { method: "DELETE", errorMessage: "Failed to delete product" })
  }

  static getProductsByCategory(category: string) {
    return apiRequest<ProductResponse[]>(`/products/category/${encodeURIComponent(category)}`, {
      errorMessage: "Failed to fetch products by category",
    })
  }

  static getLowStockProducts() {
    return apiRequest<ProductResponse[]>("/products/low-stock", {
      errorMessage: "Failed to fetch low stock products",
    })
  }

  static adjustStock(data: StockAdjustmentRequest) {
    return apiRequest<ProductResponse>("/inventory/stock-adjustments", {
      method: "PATCH",
      body: data,
      errorMessage: "Failed to adjust stock",
    })
  }
}

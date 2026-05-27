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
  /** Only used when the product is created. */
  openingStock?: number;
  /** Null means the low stock level from settings. */
  reorderLevel: number | null;
}

export interface StockAdjustmentRequest {
  sku: string;
  quantity: number;
  operation: string;
  reason: string;
  notes?: string;
}


export interface ProductResponse {
  id: number;
  sku: string;
  name: string;
  category: string;
  costPrice: number;
  sellingPrice: number;
  /** Null means the low stock level from settings. */
  reorderLevel: number | null;
  stockOnHand: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: number;
  type: "OPENING" | "SALE" | "SALE_CANCELLED" | "PURCHASE" | "ADJUSTMENT";
  quantity: number;
  stockAfter: number;
  reference: string | null;
  notes: string | null;
  username: string;
  createdAt: string;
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

  static getAllProducts({ includeInactive = false } = {}) {
    return apiRequest<ProductResponse[]>(`/products?includeInactive=${includeInactive}`, {
      errorMessage: "Failed to fetch products",
    })
  }

  static getProductById(id: number) {
    return apiRequest<ProductResponse>(`/products/${id}`, { errorMessage: "Product not found" })
  }

  static getProductBySku(sku: string) {
    return apiRequest<ProductResponse>(`/products/sku/${encodeURIComponent(sku)}`, {
      errorMessage: "Product not found",
    })
  }

  /** Products with history are deactivated instead of deleted. */
  static deleteProduct(id: number) {
    return apiRequest<{ deactivated: boolean }>(`/products/${id}`, {
      method: "DELETE",
      errorMessage: "Failed to delete product",
    })
  }

  static setActive(id: number, active: boolean) {
    return apiRequest<ProductResponse>(`/products/${id}/active`, {
      method: "PATCH",
      body: { active },
      errorMessage: "Failed to update product",
    })
  }

  static getMovements(id: number) {
    return apiRequest<StockMovement[]>(`/products/${id}/movements`, {
      errorMessage: "Failed to fetch stock history",
    })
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

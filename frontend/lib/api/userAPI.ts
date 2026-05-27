import { apiRequest } from "@/lib/api/client"

export type Role = "ADMIN" | "MANAGER" | "STAFF"

export interface UserProfile {
  username: string
  fullName: string | null
  email: string
  phoneNumber: string | null
  role: Role
}

export interface UserAccount extends UserProfile {
  id: number
  active: boolean
  createdAt: string
}

export interface CreateUserRequest {
  username: string
  fullName: string
  email: string
  phoneNumber?: string
  password: string
  role: Role
}

/** The logged-in user's own account. */
export const ProfileAPI = {
  get: () => apiRequest<UserProfile>("/auth/me", { errorMessage: "Failed to load your profile" }),

  update: (data: { fullName: string; email: string; phoneNumber: string }) =>
    apiRequest<UserProfile>("/auth/me", { method: "PUT", body: data, errorMessage: "Failed to save your profile" }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<void>("/auth/change-password", {
      method: "POST",
      body: { currentPassword, newPassword },
      errorMessage: "Failed to change the password",
    }),
}

/** Admins only. */
export const UserAPI = {
  getUsers: () => apiRequest<UserAccount[]>("/users", { errorMessage: "Failed to load users" }),

  createUser: (data: CreateUserRequest) =>
    apiRequest<UserAccount>("/users", { method: "POST", body: data, errorMessage: "Failed to add user" }),

  updateUser: (id: number, data: { role: Role; active: boolean }) =>
    apiRequest<UserAccount>(`/users/${id}`, { method: "PUT", body: data, errorMessage: "Failed to update user" }),

  resetPassword: (id: number, newPassword: string) =>
    apiRequest<void>(`/users/${id}/password`, {
      method: "POST",
      body: { newPassword },
      errorMessage: "Failed to reset the password",
    }),
}

import { apiRequest } from "@/lib/api/client"

export interface RegisterRequest {
  username: string
  fullName: string
  companyName: string
  email: string
  phoneNumber: string
  password: string
  confirmPassword: string
}

interface LoginResponse {
  token: string
}

export const AuthAPI = {
  login: (username: string, password: string) =>
    apiRequest<LoginResponse>("/auth/login", {
      method: "POST",
      body: { username, password },
      errorMessage: "Login failed",
      auth: false,
    }),

  register: (data: RegisterRequest) =>
    apiRequest<LoginResponse>("/auth/register", {
      method: "POST",
      body: data,
      errorMessage: "Registration failed",
      auth: false,
    }),

  /** Registration is open only until the first account (the admin) exists. */
  isRegistrationOpen: async () =>
    (await apiRequest<{ open: boolean }>("/auth/registration", { auth: false })).open,
}

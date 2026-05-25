import { authFetch } from "@/lib/auth-fetch"

/** Includes the version, for example http://localhost:8080/api/v1 */
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1").replace(/\/+$/, "")

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message)
    this.name = "ApiError"
  }
}

interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  /** Sent as JSON. */
  body?: unknown
  /** Shown when the server gives no message of its own. */
  errorMessage?: string
  /** Set to false for login and registration, where 401 does not mean an expired session. */
  auth?: boolean
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = "GET", body, errorMessage = "The request failed", auth = true } = options
  const init: RequestInit = { method }
  if (body !== undefined) {
    init.headers = { "Content-Type": "application/json" }
    init.body = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await (auth ? authFetch : fetch)(`${API_BASE_URL}${path}`, init)
  } catch {
    throw new ApiError("Cannot reach the server. Check that it is running.", 0)
  }

  const text = await response.text()
  if (!response.ok) {
    throw new ApiError(readMessage(text) ?? errorMessage, response.status)
  }
  return (text ? JSON.parse(text) : undefined) as T
}

function readMessage(text: string): string | null {
  try {
    const message = JSON.parse(text)?.message
    return typeof message === "string" && message.trim() ? message : null
  } catch {
    return null
  }
}

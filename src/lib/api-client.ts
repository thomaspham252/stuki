/**
 * API Fetch Client with automatic credential handling (httpOnly cookies)
 * and standardized error parsing matching ErrorResponse schema.
 */

const API_BASE_URL =
  typeof window === "undefined"
    ? (
        process.env.BACKEND_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        "http://127.0.0.1:8000"
      ).replace(/\/+$/, "")
    : "";

export interface ApiErrorItem {
  field: string;
  code: string;
}

export class ApiError extends Error {
  public status: number;
  public errors: ApiErrorItem[];

  constructor(status: number, errors: ApiErrorItem[], message?: string) {
    super(message || errors[0]?.code || "API Error");
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }

  getFirstError(): ApiErrorItem | undefined {
    return this.errors[0];
  }

  getErrorForField(field: string): ApiErrorItem | undefined {
    return this.errors.find((err) => err.field === field);
  }
}

interface RequestOptions extends RequestInit {
  data?: unknown;
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { data, headers = {}, ...customConfig } = options;

  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const defaultHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const config: RequestInit = {
    ...customConfig,
    headers: {
      ...defaultHeaders,
      ...(headers as Record<string, string>),
    },
    // Required to send and receive httpOnly cookies across localhost:3000 -> localhost:8000
    credentials: "include",
  };

  if (data !== undefined) {
    config.body = JSON.stringify(data);
  }

  const response = await fetch(url, config);

  let responseData: Record<string, unknown> | null = null;
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    try {
      responseData = (await response.json()) as Record<string, unknown>;
    } catch {
      responseData = null;
    }
  }

  if (!response.ok) {
    if (responseData && responseData.errors && Array.isArray(responseData.errors)) {
      throw new ApiError(response.status, responseData.errors as ApiErrorItem[]);
    }
    // Handle standard FastAPI detail errors if any
    if (responseData && responseData.detail) {
      if (Array.isArray(responseData.detail)) {
        const errors = (responseData.detail as Array<{ loc?: string[]; field?: string; code?: string; type?: string }>).map((d) => ({
          field: Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : d.field || "general",
          code: d.code || (d.type ? d.type.toUpperCase() : "INVALID_FORMAT"),
        }));
        throw new ApiError(response.status, errors);
      }
    }
    throw new ApiError(response.status, [
      { field: "general", code: response.status === 401 ? "UNAUTHORIZED" : "UNKNOWN_ERROR" },
    ]);
  }

  return responseData as T;
}

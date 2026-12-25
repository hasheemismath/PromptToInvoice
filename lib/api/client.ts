import type { ApiFieldError, ApiResponse } from "@/types/api";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errors: ApiFieldError[] = [],
    /** Machine-readable reason from the server, e.g. "PLAN_LIMIT". */
    public readonly code?: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type JsonBody = Record<string, unknown> | unknown[];

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: JsonBody;
}

/**
 * Same-origin JSON request to our API routes. Returns `data` from
 * `{ success: true, data }`, `null` for 204, and throws ApiError otherwise.
 */
export async function apiFetch<T>(path: string, { body, headers, ...init }: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Network error. Check your connection and try again.", 0);
  }

  if (response.status === 204) return null as T;

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    // non-JSON response (e.g. a proxy error page)
  }

  if (!response.ok || !payload || !payload.success) {
    const message =
      (payload && !payload.success && payload.message) || `Request failed (${response.status})`;
    const errors = payload && !payload.success ? payload.errors : undefined;
    const code = payload && !payload.success ? payload.code : undefined;
    throw new ApiError(message, response.status, errors, code);
  }
  return payload.data;
}

/** True when the server refused because the user's plan limit is reached. */
export function isPlanLimitError(err: unknown): err is ApiError {
  return err instanceof ApiError && err.code === "PLAN_LIMIT";
}

export function errorMessage(err: unknown, fallback = "Something went wrong."): string {
  if (err instanceof ApiError) {
    const detail = err.errors[0];
    return detail ? `${err.message}: ${detail.path ? `${detail.path} — ` : ""}${detail.message}` : err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

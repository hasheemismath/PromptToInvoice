import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { ZodError } from "zod";
import type { ApiFailure, ApiSuccess } from "@/types/api";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly extra?: Record<string, unknown>
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json<ApiSuccess<T>>({ success: true, data }, { status });
}

/** Returns the signed-in Clerk user id or throws 401. */
export async function requireUserId(): Promise<string> {
  const { userId } = await auth();
  if (!userId) throw new HttpError(401, "Authentication required");
  return userId;
}

/** Reads a JSON body, rejecting very large payloads (invoices may embed small images). */
export async function readJson(request: Request, maxBytes = 6 * 1024 * 1024): Promise<unknown> {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > maxBytes) throw new HttpError(413, "Request body too large");
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

type RouteContext<P> = { params: Promise<P> };

/** Wraps a route handler so thrown errors become consistent JSON responses. */
export function handler<P = Record<string, never>>(
  fn: (request: NextRequest, context: RouteContext<P>) => Promise<Response>
) {
  return async (request: NextRequest, context: RouteContext<P>): Promise<Response> => {
    try {
      return await fn(request, context);
    } catch (err) {
      if (err instanceof HttpError) {
        return NextResponse.json<ApiFailure>(
          { success: false, message: err.message, ...(err.extra ?? {}) },
          { status: err.status }
        );
      }
      if (err instanceof ZodError) {
        return NextResponse.json<ApiFailure>(
          {
            success: false,
            message: "Invalid input",
            errors: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
          },
          { status: 400 }
        );
      }
      console.error("Unhandled API error:", err);
      return NextResponse.json<ApiFailure>({ success: false, message: "Server error" }, { status: 500 });
    }
  };
}

import "server-only";

import mongoose from "mongoose";
import { unstable_rethrow } from "next/navigation";
import type { NextRequest } from "next/server";
import { z } from "zod";

import type { ApiFailure, ApiSuccess } from "@/lib/api-types";

import { type AdminSession, getCurrentAdmin } from "./auth";
import { ConfigError, databaseConfigured } from "./env";

/**
 * Route-handler plumbing: one response shape, one error mapping, and the
 * admin guard every mutation goes through.
 *
 *   { "success": true,  "message": "…", "data": … }
 *   { "success": false, "message": "…", "errors": { field: "…" } }
 */

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function ok<T>(data: T, message = "OK", init?: { status?: number; headers?: HeadersInit }) {
  const body: ApiSuccess<T> = { success: true, message, data };
  return Response.json(body, {
    status: init?.status ?? 200,
    headers: { "Cache-Control": "no-store", ...init?.headers },
  });
}

export function fail(status: number, message: string, errors?: Record<string, string>, headers?: HeadersInit) {
  const body: ApiFailure = { success: false, message, ...(errors && { errors }) };
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** Zod issues as { "gallery.0.alt": "Too long" }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".") || "_";
    errors[path] ??= issue.message;
  }
  return errors;
}

function toResponse(error: unknown): Response {
  // Next.js signals (prerender bail-outs, notFound, redirect) are not errors: let Next handle them.
  unstable_rethrow(error);
  if (error instanceof ApiError) return fail(error.status, error.message, error.errors);
  if (error instanceof z.ZodError) return fail(422, "Please correct the highlighted fields.", fieldErrors(error));
  if (error instanceof ConfigError) {
    console.error(error.message);
    return fail(503, "This feature is not configured on the server yet.");
  }
  if (error instanceof mongoose.Error.CastError) return fail(400, "Invalid identifier.");
  if (error instanceof mongoose.Error.ValidationError) {
    const errors = Object.fromEntries(Object.entries(error.errors).map(([path, e]) => [path, e.message]));
    return fail(422, "Please correct the highlighted fields.", errors);
  }
  if (isDuplicateKey(error)) {
    const field = Object.keys(error.keyPattern ?? error.keyValue ?? {})[0] ?? "field";
    return fail(409, `That ${field} is already in use.`, { [field]: `That ${field} is already in use.` });
  }
  console.error("[api] Unhandled error", error);
  return fail(500, "Something went wrong. Please try again.");
}

function isDuplicateKey(error: unknown): error is { code: 11000; keyPattern?: object; keyValue?: object } {
  return typeof error === "object" && error !== null && "code" in error && (error as { code: unknown }).code === 11000;
}

/** Parse and validate a JSON body. */
export async function readJson<S extends z.ZodType>(request: Request, schema: S): Promise<z.output<S>> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) throw new ApiError(415, "Expected a JSON body.");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "The request body is not valid JSON.");
  }
  return schema.parse(body);
}

/** Validate query parameters. */
export function readQuery<S extends z.ZodType>(request: NextRequest, schema: S): z.output<S> {
  return schema.parse(Object.fromEntries(request.nextUrl.searchParams));
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Cross-site request protection for cookie-authenticated mutations: the
 * request must come from this site. Browsers always send Origin on
 * cross-origin POST/PATCH/DELETE, and Sec-Fetch-Site where supported.
 */
function assertSameOrigin(request: NextRequest) {
  if (SAFE_METHODS.has(request.method)) return;
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") throw new ApiError(403, "Cross-site requests are not allowed.");
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    const allowed = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
    if (origin !== allowed) throw new ApiError(403, "Cross-site requests are not allowed.");
  }
}

type Handler<C> = (request: NextRequest, context: C) => Promise<Response>;
type AdminHandler<C> = (request: NextRequest, context: C, admin: AdminSession) => Promise<Response>;

/** A public route handler with the standard error mapping. */
export function publicRoute<C>(handler: Handler<C>): Handler<C> {
  return async (request, context) => {
    try {
      if (!databaseConfigured()) throw new ConfigError("MONGODB_URI is not set.");
      return await handler(request, context);
    } catch (error) {
      return toResponse(error);
    }
  };
}

/** A route handler for signed-in admins only. Checked on the server, every request. */
export function adminRoute<C>(handler: AdminHandler<C>): Handler<C> {
  return async (request, context) => {
    try {
      if (!databaseConfigured()) throw new ConfigError("MONGODB_URI is not set.");
      assertSameOrigin(request);
      const admin = await getCurrentAdmin();
      if (!admin) throw new ApiError(401, "Please sign in to continue.");
      return await handler(request, context, admin);
    } catch (error) {
      return toResponse(error);
    }
  };
}

/** A route handler that needs no session but still maps errors (sign-in). */
export function openRoute<C>(handler: Handler<C>): Handler<C> {
  return async (request, context) => {
    try {
      assertSameOrigin(request);
      return await handler(request, context);
    } catch (error) {
      return toResponse(error);
    }
  };
}

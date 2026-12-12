import type { NextRequest } from "next/server";
import { handleMockApi, type HttpMethod } from "@/mocks/handlers";
import { parseMockNow } from "@/mocks/clock";
import { delayFor, scenarioFromRequest, sleep } from "@/mocks/scenarios";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ path?: string[] }>;
}

/** `mock-now` з cookie: `mock-now=2026-12-07T22:30:00Z`. */
function cookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

async function dispatch(request: NextRequest, context: RouteContext): Promise<Response> {
  const { path } = await context.params;
  const url = new URL(request.url);
  const cookieHeader = request.headers.get("cookie");
  const scenario = scenarioFromRequest(request.headers, cookieHeader);
  const method = request.method as HttpMethod;

  let body: unknown;
  if (method !== "GET" && method !== "DELETE") {
    body = await request.json().catch(() => undefined);
  }

  await sleep(delayFor(scenario));

  const now = parseMockNow(
    request.headers.get("x-mock-now"),
    cookieValue(cookieHeader, "mock-now"),
  );

  const result = handleMockApi({
    method,
    path: "/" + (path ?? []).join("/"),
    query: url.searchParams,
    body,
    scenario,
    now: now ?? undefined,
  });

  if (result.status === 204) return new Response(null, { status: 204 });

  const isProblem = result.status >= 400;
  return new Response(JSON.stringify(result.body ?? {}), {
    status: result.status,
    headers: {
      "content-type": isProblem ? "application/problem+json" : "application/json",
      "cache-control": "no-store",
    },
  });
}

export const GET = dispatch;
export const POST = dispatch;
export const PATCH = dispatch;
export const PUT = dispatch;
export const DELETE = dispatch;

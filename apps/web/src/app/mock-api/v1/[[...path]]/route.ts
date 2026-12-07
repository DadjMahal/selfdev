import type { NextRequest } from "next/server";
import { handleMockApi, type HttpMethod } from "@/mocks/handlers";
import { delayFor, scenarioFromRequest, sleep } from "@/mocks/scenarios";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ path?: string[] }>;
}

async function dispatch(request: NextRequest, context: RouteContext): Promise<Response> {
  const { path } = await context.params;
  const url = new URL(request.url);
  const scenario = scenarioFromRequest(request.headers, request.headers.get("cookie"));
  const method = request.method as HttpMethod;

  let body: unknown;
  if (method !== "GET" && method !== "DELETE") {
    body = await request.json().catch(() => undefined);
  }

  await sleep(delayFor(scenario));

  const result = handleMockApi({
    method,
    path: "/" + (path ?? []).join("/"),
    query: url.searchParams,
    body,
    scenario,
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

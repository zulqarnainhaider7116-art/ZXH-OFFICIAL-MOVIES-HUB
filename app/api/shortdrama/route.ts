import { NextRequest, NextResponse } from "next/server";

const API_ORIGIN = "https://api.syln.dev";
const ID_PATTERN = /^[a-z0-9_-]+:[a-z0-9_-]+$/i;
const json = (status: number, body: Record<string, unknown>, cache = "no-store") =>
  NextResponse.json(body, { status, headers: { "Cache-Control": cache, "X-Content-Type-Options": "nosniff" } });

export async function GET(request: NextRequest) {
  const token = process.env.SYLN_TOKEN?.trim();
  if (!token) return json(503, { success: false, error: "Short Drama is not configured yet. Add SYLN_TOKEN in the deployment environment." });

  const params = request.nextUrl.searchParams;
  const op = params.get("op") || "catalog";
  const upstreamParams = new URLSearchParams();
  let path = "";

  if (op === "platforms") path = "/v1/platforms";
  else if (op === "catalog" || op === "search") {
    const page = Math.max(1, Math.min(10000, Number(params.get("page") || 1) || 1));
    const limit = Math.max(1, Math.min(48, Number(params.get("limit") || 24) || 24));
    if (op === "search") {
      const q = (params.get("q") || "").trim().slice(0, 100);
      if (q.length < 2) return json(400, { success: false, error: "Enter at least 2 characters to search." });
      upstreamParams.set("q", q);
    } else {
      upstreamParams.set("content_type", "short_drama");
      upstreamParams.set("has_media", "true");
    }
    for (const key of ["platform", "lang"]) {
      const value = (params.get(key) || "").trim();
      if (value) upstreamParams.set(key, value);
    }
    upstreamParams.set("page", String(page));
    upstreamParams.set("limit", String(limit));
    path = op === "search" ? "/v1/search" : "/v1/catalog";
  } else {
    const id = (params.get("id") || "").trim();
    if (!ID_PATTERN.test(id)) return json(400, { success: false, error: "A valid drama ID is required." });
    const safeId = encodeURIComponent(id);
    if (op === "title") path = `/v1/titles/${safeId}`;
    else if (op === "episodes") path = `/v1/titles/${safeId}/episodes`;
    else if (op === "play") {
      const ep = Number(params.get("ep"));
      if (!Number.isInteger(ep) || ep < 1 || ep > 100000) return json(400, { success: false, error: "A valid episode number is required." });
      const res = Number(params.get("res") || 0);
      path = `/v1/titles/${safeId}/play/${ep}`;
      if (res) {
        if (!Number.isInteger(res) || res < 144 || res > 4320) return json(400, { success: false, error: "Invalid playback resolution." });
        upstreamParams.set("res", String(res));
      }
    } else return json(400, { success: false, error: "Unknown Short Drama operation." });
  }

  const url = new URL(path, API_ORIGIN);
  upstreamParams.forEach((value, key) => url.searchParams.set(key, value));
  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: op === "play" || op === "episodes" ? "no-store" : "force-cache",
      ...(op === "play" || op === "episodes" ? {} : { next: { revalidate: 60 } }),
      signal: AbortSignal.timeout(20000)
    });
    const payload = await response.json().catch(() => null);
    if (!payload || typeof payload !== "object") return json(502, { success: false, error: "Short Drama provider returned an invalid response." });
    const headers = new Headers();
    for (const name of ["retry-after", "x-ratelimit-remaining", "x-ratelimit-reset"]) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    headers.set("Cache-Control", op === "play" || op === "episodes" ? "no-store" : "s-maxage=60, stale-while-revalidate=120");
    headers.set("X-Content-Type-Options", "nosniff");
    return NextResponse.json(payload, { status: response.status, headers });
  } catch {
    return json(502, { success: false, error: "Could not connect to the Short Drama service. Please try again later." });
  }
}

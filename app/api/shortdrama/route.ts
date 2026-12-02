import { NextRequest, NextResponse } from "next/server";

const API_ORIGIN = "https://apishort.com/v1/shortmax/api/v1";
const json = (status: number, body: Record<string, unknown>, cache = "no-store") =>
  NextResponse.json(body, { status, headers: { "Cache-Control": cache, "X-Content-Type-Options": "nosniff" } });

const numberParam = (value: string | null, fallback: number, min: number, max: number) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
};

export async function GET(request: NextRequest) {
  const apiKey = process.env.APISHORT_API_KEY?.trim();
  if (!apiKey) {
    return json(503, { success: false, error: "Short Drama is not configured. Add APISHORT_API_KEY in the server environment." });
  }

  const params = request.nextUrl.searchParams;
  const op = (params.get("op") || "popular").toLowerCase();
  const lang = (params.get("lang") || "en").trim().slice(0, 12);
  if (!/^[a-zA-Z_-]+$/.test(lang)) return json(400, { success: false, error: "Invalid language code." });

  const page = numberParam(params.get("page"), 1, 1, 10000);
  const pageSize = numberParam(params.get("pageSize"), 24, 1, 50);
  let path = "";
  const upstream = new URLSearchParams();

  if (op === "languages") {
    path = "/languages";
  } else if (["popular", "new", "hot"].includes(op)) {
    path = "/" + op;
    upstream.set("lang", lang);
    upstream.set("page", String(page));
  } else if (op === "category") {
    const category = numberParam(params.get("category"), 1, 1, 100000);
    path = "/category/" + category;
    upstream.set("lang", lang);
    upstream.set("page", String(page));
    upstream.set("pageSize", String(pageSize));
  } else if (op === "search") {
    const q = (params.get("q") || "").trim().slice(0, 100);
    if (q.length < 2) return json(400, { success: false, error: "Search requires at least two characters." });
    path = "/search";
    upstream.set("lang", lang);
    upstream.set("q", q);
  } else if (op === "detail" || op === "episodes") {
    const id = (params.get("id") || "").trim();
    if (!/^\d{1,20}$/.test(id)) return json(400, { success: false, error: "A numeric ShortMax drama ID is required." });
    path = "/" + (op === "detail" ? "detail/" : "alleps/") + id;
    upstream.set("lang", lang);
  } else {
    return json(400, { success: false, error: "Unsupported ShortMax operation." });
  }

  const url = new URL(API_ORIGIN + path);
  upstream.forEach((value, key) => url.searchParams.set(key, value));
  const cacheSeconds = op === "search" ? 30 : op === "detail" || op === "episodes" ? 180 : 60;

  try {
    const response = await fetch(url, {
      headers: { "X-API-Key": apiKey, Accept: "application/json" },
      next: { revalidate: cacheSeconds },
      signal: AbortSignal.timeout(18000),
    });
    const rawBody = await response.text();
    let payload = null;
    try { payload = JSON.parse(rawBody); } catch { /* upstream returned HTML or plain text */ }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      const contentType = response.headers.get("content-type") || "unknown content type";
      return json(502, {
        success: false,
        error: `APIShort returned a non-JSON response (HTTP ${response.status}, ${contentType}).`,
      });
    }
    const headers = new Headers();
    headers.set("Cache-Control", "s-maxage=" + cacheSeconds + ", stale-while-revalidate=" + cacheSeconds * 2);
    headers.set("X-Content-Type-Options", "nosniff");
    for (const name of ["retry-after", "x-ratelimit-remaining", "x-ratelimit-reset"]) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    return NextResponse.json(payload, { status: response.status, headers });
  } catch {
    return json(502, { success: false, error: "Could not connect to APIShort. Try again later." });
  }
}

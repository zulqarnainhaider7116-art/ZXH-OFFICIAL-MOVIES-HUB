import { NextRequest, NextResponse } from "next/server";

const API_ORIGIN = "https://apishort.com/v1/starshort/api/starshort";
const json = (status: number, body: Record<string, unknown>, cache = "no-store") =>
  NextResponse.json(body, { status, headers: { "Cache-Control": cache, "X-Content-Type-Options": "nosniff" } });

const numberParam = (value: string | null, fallback: number, min: number, max: number) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
};

export async function GET(request: NextRequest) {
  const apiKey = process.env.APISHORT_API_KEY?.trim();
  if (!apiKey) return json(503, { success: false, error: "Short Drama is not configured. Add APISHORT_API_KEY in the server environment." });

  const params = request.nextUrl.searchParams;
  const op = (params.get("op") || "popular").toLowerCase();
  const locale = (params.get("lang") || "en").trim().slice(0, 12);
  if (!/^[a-zA-Z_-]+$/.test(locale)) return json(400, { success: false, error: "Invalid language code." });

  const page = numberParam(params.get("page"), 1, 1, 10000);
  const pageSize = numberParam(params.get("pageSize"), 24, 1, 50);
  const upstream = new URLSearchParams();
  upstream.set("locale", locale);
  let path = "";

  if (op === "languages") {
    path = "/languages";
  } else if (op === "popular" || op === "hot") {
    path = "/content/hot";
  } else if (op === "new") {
    path = "/content/latest";
    upstream.set("p", String(page));
  } else if (op === "trending") {
    path = "/content/trending";
  } else if (op === "recommended") {
    path = "/content/recommended";
  } else if (op === "category") {
    const category = numberParam(params.get("category"), 1, 1, 100000);
    path = "/categories/" + category;
    upstream.set("p", String(page));
    upstream.set("limit", String(pageSize));
  } else if (op === "categories") {
    path = "/categories";
  } else if (op === "search") {
    const keyword=(params.get("q")||"").trim().slice(0,100);
    if(keyword.length<2)return json(400,{success:false,error:"Search requires at least two characters."});
    path="/search";upstream.set("keyword",keyword);
  } else if (op === "detail" || op === "episodes" || op === "play") {
    const id = (params.get("id") || "").trim();
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return json(400, { success: false, error: "A valid StarShort show ID is required." });
    if (op === "detail") path = "/show/" + encodeURIComponent(id);
    if (op === "episodes") path = "/show/" + encodeURIComponent(id) + "/episodes";
    if (op === "play") {
      const episode = numberParam(params.get("episode"), 0, 1, 100000);
      if (!episode) return json(400, { success: false, error: "A valid episode number is required." });
      path = "/watch/" + encodeURIComponent(id) + "/" + episode;
    }
  } else {
    return json(400, { success: false, error: "Unsupported StarShort operation." });
  }

  const url = new URL(API_ORIGIN + path);
  if (op !== "languages") upstream.forEach((value, key) => url.searchParams.set(key, value));
  const cacheSeconds = op === "play" ? 15 : op === "detail" || op === "episodes" ? 120 : op === "search" ? 30 : 60;

  let lastError = "Network request failed";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "X-API-Key": apiKey, Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(25000),
      });
      const rawBody = await response.text();
      let payload: unknown = null;
      try { payload = JSON.parse(rawBody); } catch { /* upstream returned HTML or plain text */ }
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        const contentType = response.headers.get("content-type") || "unknown content type";
        return json(502, { success: false, error: `APIShort returned non-JSON data (HTTP ${response.status}, ${contentType}).` });
      }
      const headers = new Headers();
      headers.set("Cache-Control", "s-maxage=" + cacheSeconds + ", stale-while-revalidate=" + cacheSeconds * 2);
      headers.set("X-Content-Type-Options", "nosniff");
      for (const name of ["retry-after", "x-ratelimit-remaining", "x-ratelimit-reset"]) {
        const value = response.headers.get(name);
        if (value) headers.set(name, value);
      }
      if (!response.ok) {
        const body = payload as Record<string, unknown>;
        const detail = body.message || body.error || `HTTP ${response.status}`;
        return NextResponse.json({ success: false, error: `APIShort ${response.status}: ${String(detail).slice(0, 240)}` }, { status: response.status, headers });
      }
      return NextResponse.json(payload, { status: response.status, headers });
    } catch (error) {
      lastError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 700));
    }
  }
  return json(502, { success: false, error: `APIShort connection failed after retry (${lastError}). Check APIShort availability and the server network.` });
}

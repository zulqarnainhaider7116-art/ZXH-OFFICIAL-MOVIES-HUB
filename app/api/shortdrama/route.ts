import { NextRequest, NextResponse } from "next/server";

const API_ORIGIN = "https://apishort.com/v1/shortmax/api/v1";
const json = (status: number, body: Record<string, unknown>, cache = "no-store") =>
  NextResponse.json(body, { status, headers: { "Cache-Control": cache, "X-Content-Type-Options": "nosniff" } });

const numberParam = (value: string | null, fallback: number, min: number, max: number) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
};
const unwrap = (value: any, depth = 0): any[] => {
  if (!value || typeof value !== "object" || depth > 6) return [];
  if (Array.isArray(value)) return value;
  for (const key of ["data", "result", "list", "items", "episodes", "alleps", "records", "content"]) {
    if (value[key] !== undefined) {
      const found = unwrap(value[key], depth + 1);
      if (found.length) return found;
    }
  }
  return [];
};
const episodeNumber = (item: any, index: number) =>
  Number(item?.episode ?? item?.ep ?? item?.episodeNo ?? item?.episode_no ?? item?.episode_order ?? item?.episodeOrder ?? item?.order ?? item?.number ?? item?.index ?? index + 1) || index + 1;
const directUrl = (value: any, depth = 0): string => {
  if (depth > 6 || !value) return "";
  if (typeof value === "string") return /^https?:\/\//i.test(value) ? value : "";
  if (typeof value !== "object") return "";
  for (const key of ["url", "playUrl", "play_url", "videoUrl", "video_url", "video", "m3u8", "streamUrl", "stream_url", "play_url_hls", "playbackUrl", "playback_url", "fileUrl", "file_url", "src_url", "src", "playableUrl"]) {
    const candidate = value[key];
    if (typeof candidate === "string" && /^https?:\/\//i.test(candidate)) return candidate;
  }
  for (const child of Object.values(value)) {
    const found = directUrl(child, depth + 1);
    if (found) return found;
  }
  return "";
};

export async function GET(request: NextRequest) {
  const apiKey = process.env.APISHORT_API_KEY?.trim();
  if (!apiKey) return json(503, { success: false, error: "ShortMax is not configured. Add APISHORT_API_KEY in the server environment." });

  const params = request.nextUrl.searchParams;
  const op = (params.get("op") || "popular").toLowerCase();
  const lang = (params.get("lang") || "en").trim().slice(0, 12);
  if (!/^[a-zA-Z_-]+$/.test(lang)) return json(400, { success: false, error: "Invalid language code." });

  const page = numberParam(params.get("page"), 1, 1, 10000);
  const pageSize = numberParam(params.get("pageSize"), 20, 1, 50);
  const upstream = new URLSearchParams({ lang });
  let path = "";

  if (op === "languages") {
    path = "/languages";
  } else if (op === "popular" || op === "trending" || op === "recommended") {
    path = "/popular";
    upstream.set("page", String(page));
  } else if (op === "hot") {
    path = "/hot";
    upstream.set("page", String(page));
  } else if (op === "new") {
    path = "/new";
    upstream.set("page", String(page));
  } else if (op === "category") {
    const category = numberParam(params.get("category"), 1, 1, 100000);
    path = "/category/" + category;
    upstream.set("page", String(page));
    upstream.set("pageSize", String(pageSize));
  } else if (op === "categories") {
    // APIShort documents category/{id}, but does not expose a category-index endpoint for ShortMax.
    return json(200, { success: true, data: [] }, "s-maxage=300, stale-while-revalidate=600");
  } else if (op === "search") {
    const keyword = (params.get("q") || "").trim().slice(0, 100);
    if (keyword.length < 2) return json(400, { success: false, error: "Search requires at least two characters." });
    path = "/search";
    upstream.set("q", keyword);
    upstream.set("page", String(page));
  } else if (op === "detail" || op === "episodes" || op === "play") {
    const id = (params.get("id") || "").trim();
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return json(400, { success: false, error: "A valid ShortMax drama ID is required." });
    if (op === "detail") path = "/detail/" + encodeURIComponent(id);
    if (op === "episodes" || op === "play") path = "/alleps/" + encodeURIComponent(id);
  } else {
    return json(400, { success: false, error: "Unsupported ShortMax operation." });
  }

  const url = new URL(API_ORIGIN + path);
  upstream.forEach((value, key) => url.searchParams.set(key, value));
  const cacheSeconds = op === "play" ? 15 : op === "detail" || op === "episodes" ? 60 : op === "search" ? 20 : 45;

  let lastError = "Network request failed";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "X-API-Key": apiKey, Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(25000),
      });
      const rawBody = await response.text();
      let payload: any = null;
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
        const detail = payload.message || payload.error || `HTTP ${response.status}`;
        return NextResponse.json({ success: false, error: `APIShort ${response.status}: ${String(detail).slice(0, 240)}` }, { status: response.status, headers });
      }
      if (op === "play") {
        const requested = numberParam(params.get("episode"), 1, 1, 100000);
        const episodes = unwrap(payload);
        const selected = episodes.find((item, index) => episodeNumber(item, index) === requested) || episodes[requested - 1];
        if (!selected) return NextResponse.json({ success: false, error: "ShortMax did not return the requested episode." }, { status: 404, headers });
        if (!directUrl(selected)) {
          return NextResponse.json({
            success: false,
            error: "ShortMax returned episode metadata without a direct playback URL. APIShort documents the episode-list endpoint, but no separate ShortMax playback endpoint is available in its published endpoint list."
          }, { status: 501, headers });
        }
        return NextResponse.json({ success: true, data: selected }, { status: 200, headers });
      }
      return NextResponse.json(payload, { status: response.status, headers });
    } catch (error) {
      lastError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 700));
    }
  }
  return json(502, { success: false, error: `APIShort connection failed after retry (${lastError}). Check APIShort availability and the server network.` });
}

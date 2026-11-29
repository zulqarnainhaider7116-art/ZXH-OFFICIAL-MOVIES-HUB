import { NextRequest, NextResponse } from "next/server";

const BRAND = "ZXH-OFFICIAL";
const SEARCH_API = "https://eliteprotech-apis.zone.id/search/ytsearch";

const json = (status: number, body: Record<string, unknown>) =>
  NextResponse.json({ brand: BRAND, developer: "ZULQARNAIN X HAIDER", ...body }, {
    status, headers: { "Cache-Control": "s-maxage=180, stale-while-revalidate=300" },
  });

function videoIdOf(video: any): string {
  const raw = video?.id?.videoId || video?.id || video?.videoId || video?.video_id || video?.key || "";
  const value = String(raw).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(value)) return value;
  const match = value.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match?.[1] || "";
}

function normalizeVideos(payload: any): any[] {
  const candidates = [
    payload?.results?.videos,
    payload?.results,
    payload?.videos,
    payload?.data?.videos,
    payload?.data?.results,
    payload?.data?.items,
    payload?.items,
  ];
  const videos = candidates.find(Array.isArray) || [];
  return videos.flatMap((video: any) => {
    const id = videoIdOf(video);
    if (!id) return [];
    const snippet = video?.snippet || {};
    const author = video?.author || video?.channel || {};
    const thumbs = snippet?.thumbnails || video?.thumbnails || {};
    const thumbnail = video?.thumbnail || video?.thumbnail_url || video?.thumbnailUrl ||
      thumbs?.maxres?.url || thumbs?.high?.url || thumbs?.medium?.url ||
      `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    const title = video?.title || snippet?.title || "Untitled video";
    const channel = author?.name || author?.title || author?.channelTitle ||
      video?.channelTitle || snippet?.channelTitle || "YouTube";
    const duration = video?.durationFormatted || video?.duration ||
      video?.lengthText || video?.length?.simpleText ||
      (typeof video?.duration_seconds === "number" ? `${Math.floor(video.duration_seconds / 60)}:${String(video.duration_seconds % 60).padStart(2,"0")}` : "");
    return [{
      id,
      title: String(title).slice(0, 200),
      description: String(video?.description || snippet?.description || "").slice(0, 500),
      channel: String(channel).slice(0, 100),
      channelUrl: String(author?.url || author?.channelUrl || ""),
      thumbnail: String(thumbnail),
      duration: String(duration),
    }];
  });
}

async function officialYoutubeSearch(q: string) {
  const key = process.env.YOUTUBE_API_KEY?.trim() || process.env.YOUTUBE_DATA_API_KEY?.trim();
  if (!key) return [];
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("maxResults", "12");
  url.searchParams.set("safeSearch", "moderate");
  url.searchParams.set("regionCode", "PK");
  url.searchParams.set("relevanceLanguage", "hi");
  url.searchParams.set("q", q);
  url.searchParams.set("key", key);
  const response = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error?.message || "Official YouTube search failed.");
  return normalizeVideos(payload);
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 120);
  if (q.length < 2) return json(400, { error: { code: "invalid_query", message: "Provide a title to search." } });
  try {
    const officialFirst = request.nextUrl.searchParams.get("official") === "1";
    if (officialFirst) {
      const official = await officialYoutubeSearch(q).catch(() => []);
      if (official.length) return json(200, { api: "YouTube Data API", count: official.length, results: official });
    }
    const allowOfficialFallback = request.nextUrl.searchParams.get("fallback") !== "0";
    const url = new URL(SEARCH_API);
    url.searchParams.set("q", q);
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    const payload = await response.json().catch(() => null);
    let results = response.ok && payload?.success !== false ? normalizeVideos(payload) : [];
    let provider = "ZXH Video Search";
    if (!results.length && allowOfficialFallback && !officialFirst) {
      const official = await officialYoutubeSearch(q).catch(() => []);
      if (official.length) {
        results = official;
        provider = "YouTube Data API";
      }
    }
    if (!response.ok && !results.length) {
      return json(502, { error: { code: "youtube_search_failed", message: "The video search provider is temporarily unavailable." } });
    }
    return json(200, { api: provider, count: results.length, results });
  } catch {
    return json(502, { error: { code: "youtube_connection_failed", message: "Could not connect to the video search provider." } });
  }
}

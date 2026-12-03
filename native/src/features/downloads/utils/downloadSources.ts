export type DownloadMediaType = "movie" | "tv";

export type DownloadSourceRequest = {
  apiBase: string;
  title: string;
  tmdbId: number;
  mediaType: DownloadMediaType;
  season?: number;
  episode?: number;
};

export type DiscoveredDownloadSource = {
  id: string;
  provider: string;
  url: string;
  filename: string;
  quality?: string;
  language?: string;
  size?: number;
  direct: true;
};

export type DownloadProviderRecord = {
  id: string;
  name: string;
  category: "metadata-api" | "link-aggregator" | "file-host" | "direct-media" | "torrent";
  status: "integrated" | "candidate" | "manual-only" | "not-integrated";
  note: string;
};

/**
 * Registry only. A host is not treated as an API merely because it appeared in
 * a network capture. Integrations are enabled only after an authorized,
 * documented endpoint and response format have been verified.
 */
export const DOWNLOAD_PROVIDER_REGISTRY: DownloadProviderRecord[] = [
  { id: "davidcyril", name: "DavidCyril", category: "metadata-api", status: "integrated", note: "Existing server-side integration; download result is accepted only after direct-file validation." },
  { id: "cinverse", name: "Cinverse", category: "metadata-api", status: "candidate", note: "Download endpoint known; search/detail mapping and server-side key configuration are still required." },
  { id: "111477", name: "111477", category: "direct-media", status: "manual-only", note: "A direct MKV URL was supplied; no documented search API is verified." },
  { id: "modpro", name: "MODPRO", category: "link-aggregator", status: "candidate", note: "Episode link aggregator candidate; API contract is not verified." },
  { id: "bb-upload", name: "BBUpload", category: "file-host", status: "candidate", note: "Share/download page only; direct-link resolution is not integrated." },
  { id: "hubcloud", name: "HubCloud", category: "file-host", status: "candidate", note: "Share page only; authorized direct-link integration is not verified." },
  { id: "driveseed", name: "DriveSeed", category: "file-host", status: "candidate", note: "Share page only; no verified public API." },
  { id: "moviesdrive", name: "Moviesdrive", category: "link-aggregator", status: "candidate", note: "Listed by 1Tube; authorized API contract not supplied." },
  { id: "moviesmod", name: "Moviesmod", category: "link-aggregator", status: "candidate", note: "Listed by 1Tube; authorized API contract not supplied." },
  { id: "4khdhub", name: "4KHDHub", category: "link-aggregator", status: "candidate", note: "Listed by 1Tube; authorized API contract not supplied." },
  { id: "katmovies", name: "Katmovies", category: "link-aggregator", status: "candidate", note: "Listed by 1Tube; authorized API contract not supplied." },
  { id: "gofile", name: "GoFILE", category: "file-host", status: "candidate", note: "Listed by 1Tube; official integration contract not supplied." },
  { id: "premium-hm", name: "Premium HM", category: "link-aggregator", status: "candidate", note: "Listed by 1Tube; API contract not verified." },
  { id: "4k-server", name: "4K Server", category: "link-aggregator", status: "candidate", note: "Listed by 1Tube; API contract not verified." },
  { id: "torrentio", name: "Torrentio", category: "torrent", status: "not-integrated", note: "Torrent discovery only; requires a separate authorized torrent engine." },
  { id: "comet", name: "Comet", category: "torrent", status: "not-integrated", note: "Torrent discovery only; requires a separate authorized torrent engine." },
  { id: "stremthru-torz", name: "StremThru Torz", category: "torrent", status: "not-integrated", note: "Torrent discovery only; requires a separate authorized torrent engine." },
];

const MEDIA_EXTENSION = /\.(mp4|m4v|mkv|webm|mov|avi)(?:$|[?#])/i;
const BLOCKED_PAGE_HINTS = /\/(?:embed|player|watch|download-page)(?:\/|\?|$)/i;

function asRecord(value: any): Record<string, any> {
  return value && typeof value === "object" ? value : {};
}

function candidateFrom(value: any, fallbackProvider: string): DiscoveredDownloadSource | null {
  const source = asRecord(value);
  const url = String(source.download_url || source.url || source.direct_url || source.link || "");
  if (!/^https:\/\//i.test(url)) return null;\n  let pathname = "";\n  try { pathname = new URL(url).pathname; } catch { return null; }\n  if (BLOCKED_PAGE_HINTS.test(pathname)) return null;
  const directFlag = source.direct === true || source.is_direct === true || source.type === "direct";
  if (!MEDIA_EXTENSION.test(url) && !directFlag) return null;
  return {
    id: String(source.id || fallbackProvider + "-" + Math.abs(hash(url))),
    provider: String(source.provider || source.source || source.host || fallbackProvider),
    url,
    filename: String(source.filename || source.file_name || source.name || "video.mp4"),
    quality: source.quality ? String(source.quality) : undefined,
    language: source.language ? String(source.language) : undefined,
    size: Number(source.size || source.file_size || 0) || undefined,
    direct: true,
  };
}

function hash(value: string): number {
  let result = 0;
  for (let i = 0; i < value.length; i += 1) result = (result * 31 + value.charCodeAt(i)) | 0;
  return result;
}

export async function discoverDownloadSources(request: DownloadSourceRequest): Promise<DiscoveredDownloadSource[]> {
  const params = new URLSearchParams({
    q: request.title,
    tmdb: String(request.tmdbId),
    type: request.mediaType,
    season: String(request.season || 1),
    episode: String(request.episode || 1),
  });
  const response = await fetch(request.apiBase + "/api/davidcyril/watch?" + params.toString());
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload?.success) {
    throw new Error(payload?.error?.message || payload?.error || "No download sources were returned.");
  }

  const result = asRecord(payload.result);
  const raw = [
    result.download,
    ...(Array.isArray(result.downloads) ? result.downloads : []),
    ...(Array.isArray(result.sources) ? result.sources : []),
  ];
  const unique = new Map<string, DiscoveredDownloadSource>();
  raw.forEach((entry) => {
    const source = candidateFrom(entry, "DavidCyril");
    if (source && !unique.has(source.url)) unique.set(source.url, source);
  });

  return [...unique.values()].sort((a, b) => {
    const qualityRank = (value = "") => {
      const match = value.match(/(2160|1440|1080|720|480|360)p/i);
      return match ? Number(match[1]) : 0;
    };
    return qualityRank(b.quality) - qualityRank(a.quality);
  });
}

/**
 * Best-effort preflight. Extension-based direct links are accepted immediately;
 * extensionless links must identify themselves as video or attachment content.
 */
export async function verifyDirectDownload(source: DiscoveredDownloadSource): Promise<boolean> {
  if (!/^https:\/\//i.test(source.url)) return false;
  if (MEDIA_EXTENSION.test(source.url)) return true;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(source.url, { method: "HEAD", redirect: "follow", signal: controller.signal });
      const contentType = (response.headers.get("content-type") || "").toLowerCase();
      const disposition = (response.headers.get("content-disposition") || "").toLowerCase();
      return response.ok && (contentType.startsWith("video/") || contentType.includes("octet-stream") || disposition.includes("attachment"));
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    return false;
  }
}

export async function chooseVerifiedDownloadSource(sources: DiscoveredDownloadSource[]): Promise<DiscoveredDownloadSource | null> {
  for (const source of sources) {
    if (await verifyDirectDownload(source)) return source;
  }
  return null;
}

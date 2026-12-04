import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library/legacy";
import {
  createDownloadTask,
  getExistingDownloadTasks,
  setConfig,
  directories,
} from "@kesha-antonov/react-native-background-downloader";

export const DOWNLOADS_KEY = "xurvyna-native-downloads-v1";
export type XurvynaDownload = {
  id: string;
  title: string;
  url: string;
  filename: string;
  poster?: string;
  kind: "movie" | "episode";
  seriesTitle?: string;
  season?: number;
  episode?: number;
  language?: string;
  quality?: string;
  status: "queued" | "downloading" | "paused" | "completed" | "failed" | "cancelled";
  bytesDownloaded: number;
  bytesTotal: number;
  speed?: number;
  localUri?: string;
  error?: string;
  createdAt: number;
};
type Listener = (items: XurvynaDownload[]) => void;
const tasks = new Map<string, any>();
const listeners = new Set<Listener>();
let initialized = false;
let itemsCache: XurvynaDownload[] = [];
let lastProgress = new Map<string, {bytes:number;at:number}>();

setConfig({
  maxParallelDownloads: 3,
  progressInterval: 500,
  progressMinBytes: 0,
  showNotificationsEnabled: true,
  showCompletionNotification: true,
  showCancelAction: true,
  notificationsGrouping: {
    enabled: true,
    texts: {
      downloadTitle: "XURVYNA",
      downloadStarting: "Preparing download...",
      downloadProgress: "{progress}% downloaded",
      downloadPaused: "Download paused",
      downloadFinished: "Download complete",
      downloadCancel: "Cancel",
      groupTitle: "XURVYNA Downloads",
      groupText: "{count} downloads in progress",
    },
  },
});

const emit = () => listeners.forEach((listener) => listener([...itemsCache]));
const persist = async () => {
  await AsyncStorage.setItem(DOWNLOADS_KEY, JSON.stringify(itemsCache));
  emit();
};
const patch = async (id: string, values: Partial<XurvynaDownload>) => {
  itemsCache = itemsCache.map((item) => item.id === id ? { ...item, ...values } : item);
  await persist();
};
export const subscribeDownloads = (listener: Listener) => {
  listeners.add(listener);
  listener([...itemsCache]);
  return () => listeners.delete(listener);
};
export const readDownloads = async () => {
  try {
    itemsCache = JSON.parse(await AsyncStorage.getItem(DOWNLOADS_KEY) || "[]");
  } catch {
    itemsCache = [];
  }
  emit();
  return [...itemsCache];
};
const safeName = (value: string) => value.replace(/[^a-z0-9._ -]/gi, "_").replace(/\s+/g, "_").slice(0, 110) || "video";
const folderFor = (item: XurvynaDownload) => item.kind === "movie"
  ? "Movies"
  : `Series/${safeName(item.seriesTitle || item.title)}/Season ${String(item.season || 1).padStart(2,"0")}`;
const destinationFor = (item: XurvynaDownload) => {
  const ext = /\.(mp4|mkv|webm|mov|m4v)$/i.exec(item.filename)?.[0] || ".mp4";
  return `${directories.documents}/XURVYNA/${folderFor(item)}/${safeName(item.filename.replace(/\.(mp4|mkv|webm|mov|m4v)$/i,""))}${ext}`;
};
const bindTask = (task: any, item: XurvynaDownload) => {
  tasks.set(item.id, task);
  task.progress(({ bytesDownloaded, bytesTotal }: any) => {
    const now = Date.now();
    const previous = lastProgress.get(item.id);
    const speed = previous ? Math.max(0, (bytesDownloaded - previous.bytes) / Math.max(0.25, (now - previous.at) / 1000)) : 0;
    lastProgress.set(item.id, { bytes: bytesDownloaded, at: now });
    void patch(item.id, { status: "downloading", bytesDownloaded, bytesTotal, speed });
  });
  task.done(async ({ location, bytesDownloaded, bytesTotal }: any) => {
    tasks.delete(item.id);
    lastProgress.delete(item.id);
    let savedUri = location;
    try {
      let permission = await MediaLibrary.getPermissionsAsync(false, ["video", "audio"] as any);
      if (!permission.granted) permission = await MediaLibrary.requestPermissionsAsync(false, ["video", "audio"] as any);
      if (permission.granted) {
        const asset = await MediaLibrary.createAssetAsync(location);
        savedUri = asset.uri || location;
        try {
          const album = await MediaLibrary.getAlbumAsync("XURVYNA");
          if (album) await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
          else await MediaLibrary.createAlbumAsync("XURVYNA", asset, false);
        } catch {}
      }
    } catch {}
    await patch(item.id, { status: "completed", localUri: savedUri, bytesDownloaded, bytesTotal, speed: 0 });
  });
  task.error(({ error }: any) => {
    tasks.delete(item.id);
    lastProgress.delete(item.id);
    void patch(item.id, { status: "failed", error: String(error || "Download failed"), speed: 0 });
  });
};
export const initializeDownloads = async () => {
  if (initialized) return readDownloads();
  initialized = true;
  await readDownloads();
  try {
    const existing = await getExistingDownloadTasks() as any[];
    for (const task of existing) {
      const metadata = task.metadata || {};
      const item = itemsCache.find((x) => x.id === task.id) || metadata.item;
      if (!item) continue;
      if (!itemsCache.some((x) => x.id === item.id)) itemsCache = [item, ...itemsCache];
      bindTask(task, item);
      if (task.state === "DONE") {
        await patch(item.id, { status: "completed", bytesDownloaded: task.bytesDownloaded || item.bytesDownloaded, bytesTotal: task.bytesTotal || item.bytesTotal });
      } else if (task.state === "PAUSED") {
        await patch(item.id, { status: "paused" });
      } else if (task.state === "FAILED" || task.state === "STOPPED") {
        await patch(item.id, { status: "failed" });
      } else {
        await patch(item.id, { status: "downloading" });
      }
    }
    await persist();
  } catch {}
  return [...itemsCache];
};
export const enqueueAuthorizedDownloads = async (entries: XurvynaDownload[]) => {
  const accepted = entries.filter((entry) => /^https:\/\//i.test(entry.url) && !itemsCache.some((x) => x.url === entry.url && x.status !== "failed" && x.status !== "cancelled"));
  if (!accepted.length) throw new Error("No new direct download links are available.");
  let mediaPermission = await MediaLibrary.getPermissionsAsync(false, ["video", "audio"] as any);
  if (!mediaPermission.granted) mediaPermission = await MediaLibrary.requestPermissionsAsync(false, ["video", "audio"] as any);
  if (!mediaPermission.granted) throw new Error("Allow media access so completed downloads can be saved to your phone in the XURVYNA album.");
  const activeCount = itemsCache.filter((x) => x.status === "queued" || x.status === "downloading").length;
  if (accepted.length > 3 || activeCount + accepted.length > 3) throw new Error("XURVYNA supports up to 3 active downloads at a time. Wait for a slot to become free.");
  for (const entry of accepted) {
    if (!/^https:\/\//i.test(entry.url)) continue;
    const item: XurvynaDownload = { ...entry, status: "queued", bytesDownloaded: 0, bytesTotal: -1, createdAt: Date.now() };
    itemsCache = [item, ...itemsCache];
    await persist();
    const destination = destinationFor(item);
    const parent = destination.slice(0, destination.lastIndexOf("/"));
    try { await FileSystem.makeDirectoryAsync(parent, { intermediates: true }); } catch (error) { const info = await FileSystem.getInfoAsync(parent); if (!info.exists) throw error; }
    const task = createDownloadTask({
      id: item.id,
      url: item.url,
      destination,
      metadata: { item },
      maxRedirects: 8,
      isAllowedOverMetered: true,
    } as any);
    bindTask(task, item);
    task.start();
  }
  return [...itemsCache];
};
export const pauseDownload = async (id: string) => {
  const task = tasks.get(id);
  if (!task) throw new Error("This download is not currently attached. Reopen the app to reconnect.");
  await task.pause();
  await patch(id, { status: "paused" });
};
export const resumeDownload = async (id: string) => {
  const task = tasks.get(id);
  if (!task) throw new Error("This download cannot be resumed until its native task reconnects.");
  await task.resume();
  await patch(id, { status: "downloading" });
};
export const cancelDownload = async (id: string) => {
  const task = tasks.get(id);
  if (task) await task.stop();
  tasks.delete(id);
  lastProgress.delete(id);
  await patch(id, { status: "cancelled", speed: 0 });
};


/** Retry a failed/cancelled transfer as a fresh native task. */
export const retryDownload = async (id: string) => {
  const previous = itemsCache.find((item) => item.id === id);
  if (!previous) throw new Error("Download record was not found.");
  if (!/^https:\/\//i.test(previous.url)) throw new Error("This item does not have a valid HTTPS source.");
  const oldTask = tasks.get(id);
  if (oldTask) {
    try { await oldTask.stop(); } catch {}
  }
  tasks.delete(id);
  lastProgress.delete(id);
  itemsCache = itemsCache.filter((item) => item.id !== id);
  await persist();
  const next: XurvynaDownload = {
    ...previous,
    id: previous.id + "-retry-" + Date.now(),
    status: "queued",
    bytesDownloaded: 0,
    bytesTotal: -1,
    speed: 0,
    localUri: undefined,
    error: undefined,
    createdAt: Date.now(),
  };
  return enqueueAuthorizedDownloads([next]);
};

/** Remove a queue record and its app-managed downloaded file, if present. */
export const removeDownload = async (id: string) => {
  const item = itemsCache.find((entry) => entry.id === id);
  if (!item) return [...itemsCache];
  const task = tasks.get(id);
  if (task) {
    try { await task.stop(); } catch {}
  }
  tasks.delete(id);
  lastProgress.delete(id);
  if (item.localUri) {
    try { await FileSystem.deleteAsync(item.localUri, { idempotent: true }); } catch {}
  }
  itemsCache = itemsCache.filter((entry) => entry.id !== id);
  await persist();
  return [...itemsCache];
};

/** Return only completed files managed by XURVYNA; this is not a device-wide MediaStore scan. */
export const listSavedDownloads = async () => {
  const saved: XurvynaDownload[] = [];
  for (const item of itemsCache) {
    if (item.status !== "completed" || !item.localUri) continue;
    try {
      const info = await FileSystem.getInfoAsync(item.localUri);
      if (info.exists) saved.push(item);
    } catch {}
  }
  return saved;
};

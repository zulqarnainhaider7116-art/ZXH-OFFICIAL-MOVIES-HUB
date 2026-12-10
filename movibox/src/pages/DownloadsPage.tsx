import React, { useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  FolderOpen,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import type { DownloadQueueItem, MediaItem } from '../types/media';
import { FALLBACK_POSTER_URL, formatFileSize } from '../lib/catalogUtils';
import { PosterCard } from '../components/PosterCard';

interface DownloadsPageProps {
  recommendations: MediaItem[];
  onSelectMedia: (item: MediaItem) => void;
  onBrowseCatalog: () => void;
}

interface LocalMediaEntry {
  id: string;
  name: string;
  size: number;
  type: string;
  url: string;
}

export const DownloadsPage: React.FC<DownloadsPageProps> = ({
  recommendations,
  onSelectMedia,
  onBrowseCatalog,
}) => {
  const [tab, setTab] = useState<'queue' | 'local' | 'received'>('queue');
  const [items, setItems] = useState<DownloadQueueItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('zxh-download-queue') || '[]');
    } catch {
      return [];
    }
  });
  const [localFiles, setLocalFiles] = useState<LocalMediaEntry[]>([]);
  const [activeLocalFile, setActiveLocalFile] = useState<LocalMediaEntry | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const removeItem = (id: string) => {
    const next = items.filter((item) => item.id !== id);
    setItems(next);
    try {
      localStorage.setItem('zxh-download-queue', JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const clearQueue = () => {
    setItems([]);
    try {
      localStorage.setItem('zxh-download-queue', '[]');
    } catch {
      // Ignore storage errors
    }
  };

  const handleFilesSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = Array.from(event.target.files || []).map((file, idx) => ({
      id: `${file.name}-${file.lastModified}-${idx}`,
      name: file.name,
      size: file.size,
      type: file.type,
      url: URL.createObjectURL(file),
    }));
    setLocalFiles((cur) => [...chosen, ...cur]);
    event.target.value = '';
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div>
          <p className="text-xs font-semibold tracking-wider text-red-400 uppercase">
            Offline & Local Library
          </p>
          <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Downloads
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Access queued direct download links and play local video or audio files from your device.
          </p>
        </div>

        {tab === 'queue' && items.length > 0 && (
          <button
            type="button"
            onClick={clearQueue}
            className="glass-control inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium text-zinc-300 hover:text-white"
          >
            <Trash2 size={14} />
            <span>Clear queue</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="Downloads library tabs" className="flex flex-wrap gap-2">
        {(
          [
            ['queue', `Queued Sources (${items.length})`],
            ['local', `Local Media (${localFiles.length})`],
            ['received', 'Received'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              tab === key
                ? 'bg-red-600 text-white'
                : 'bg-white/[0.05] text-zinc-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Queue Tab */}
      {tab === 'queue' &&
        (items.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {items.map((item) => {
              const poster = item.poster
                ? item.poster.startsWith('http') || item.poster.startsWith('/')
                  ? item.poster
                  : `https://image.tmdb.org/t/p/w185${item.poster}`
                : FALLBACK_POSTER_URL;
              return (
                <article
                  key={item.id}
                  className="glass-surface flex items-center gap-4 rounded-xl p-3.5"
                >
                  <img
                    src={poster}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_POSTER_URL;
                    }}
                    className="h-20 w-14 shrink-0 rounded-lg object-cover bg-zinc-900"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <h2 className="truncate text-sm font-semibold text-white">
                      {item.title}
                    </h2>
                    <p className="truncate text-xs text-zinc-400">
                      {item.label || 'Direct file link'} · Browser Download Link Ready
                    </p>
                    {item.filename && (
                      <p className="truncate text-[11px] text-zinc-500">{item.filename}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={item.url}
                      download={item.filename || undefined}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open download for ${item.title}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-red-600 text-white transition-colors hover:bg-red-500"
                    >
                      <ExternalLink size={16} />
                    </a>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.title} from downloads`}
                      className="glass-control inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-300 hover:text-white"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="glass-surface flex flex-col items-center justify-center rounded-2xl p-12 text-center">
            <Download size={36} className="mb-3 text-zinc-500" />
            <h2 className="font-display text-lg font-bold text-white">
              No queued downloads yet
            </h2>
            <p className="mt-1 max-w-md text-sm text-zinc-400">
              When a title offers a direct download link in the player (such as Server 7 or Archive),
              it will be saved here for easy access.
            </p>
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="mt-5 rounded-lg bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-500"
            >
              Browse Movies & Series
            </button>
          </div>
        ))}

      {/* Local Media Tab */}
      {tab === 'local' && (
        <div className="space-y-5">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,audio/*"
            multiple
            hidden
            onChange={handleFilesSelected}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-500"
          >
            <FolderOpen size={16} />
            <span>Open Local Video / Audio Files</span>
          </button>

          {activeLocalFile && (
            <div className="glass-surface overflow-hidden rounded-2xl">
              <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
                <span className="truncate text-sm font-semibold text-white">
                  {activeLocalFile.name}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveLocalFile(null)}
                  className="text-xs text-zinc-400 hover:text-white"
                >
                  Close player
                </button>
              </div>
              <video
                key={activeLocalFile.url}
                src={activeLocalFile.url}
                controls
                autoPlay
                className="aspect-video w-full bg-black"
              />
            </div>
          )}

          {localFiles.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {localFiles.map((file) => (
                <article
                  key={file.id}
                  className="glass-surface flex items-center justify-between gap-3 rounded-xl p-3.5"
                >
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-white">
                      {file.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveLocalFile(file)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <Play size={14} fill="currentColor" />
                    <span>Play</span>
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="glass-surface rounded-2xl p-10 text-center">
              <FolderOpen size={32} className="mx-auto mb-3 text-zinc-500" />
              <p className="text-sm font-semibold text-zinc-200">
                Select video or audio files stored on your device to play them offline.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Received Tab */}
      {tab === 'received' && (
        <div className="glass-surface rounded-2xl p-10 text-center">
          <FolderOpen size={32} className="mx-auto mb-3 text-zinc-500" />
          <p className="text-base font-semibold text-zinc-200">No received files</p>
          <p className="mt-1 text-sm text-zinc-400">
            Files shared to XURVYNA appear here when supported by your device browser.
          </p>
        </div>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="font-display text-xl font-bold text-white">Recommended for You</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {recommendations.slice(0, 6).map((item, idx) => (
              <PosterCard
                key={`${item.id}-${idx}`}
                item={item}
                onSelect={onSelectMedia}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

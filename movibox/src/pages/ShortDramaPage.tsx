import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  ArrowLeft,
  ChevronDown,
  Loader2,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { PlayerEntry, ShortDramaItem } from '../types/media';

async function callShortDramaApi(params: Record<string, string>) {
  const res = await fetch(`/api/shortdrama?${new URLSearchParams(params).toString()}`, {
    cache: 'no-store',
  });
  const payload = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || payload.success === false) {
    throw new Error(String(payload.error || 'Short Drama service unavailable.'));
  }
  return payload;
}

function unwrapItems(value: unknown, depth = 0): Array<Record<string, unknown>> {
  if (!value || typeof value !== 'object' || depth > 6) return [];
  if (Array.isArray(value)) return value as Array<Record<string, unknown>>;
  const obj = value as Record<string, unknown>;
  for (const key of ['data', 'result', 'list', 'items', 'shows', 'dramas', 'records', 'content']) {
    if (obj[key] !== undefined) {
      const found = unwrapItems(obj[key], depth + 1);
      if (found.length) return found;
    }
  }
  return [];
}

function normalizeDrama(item: Record<string, unknown>, locale: string): ShortDramaItem | null {
  const id = String(
    item.id || item.showId || item.show_id || item.contentId || item.bookId || item.code || '',
  );
  const title = String(
    item.title || item.name || item.showName || item.bookName || 'Short Drama',
  );
  const poster = String(
    item.poster || item.cover || item.coverUrl || item.image || item.thumb || '',
  );
  if (!id) return null;
  return {
    id,
    title,
    poster,
    description: String(item.description || item.synopsis || item.intro || ''),
    locale,
  };
}

export const ShortDramaPage: React.FC<{
  onPlayDrama: (item: ShortDramaItem) => void;
  initialCollection?: ShortDramaItem[];
}> = ({ onPlayDrama, initialCollection }) => {
  const [mode, setMode] = useState<'popular' | 'hot' | 'new'>('popular');
  const [items, setItems] = useState<ShortDramaItem[]>(initialCollection || []);
  const [loading, setLoading] = useState(!initialCollection?.length);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialCollection && initialCollection.length > 0) return;
    let alive = true;
    setLoading(true);
    setError('');
    callShortDramaApi({ op: mode, lang: 'en', page: '1' })
      .then((payload) => {
        if (!alive) return;
        const normalized = unwrapItems(payload)
          .map((item) => normalizeDrama(item, 'en'))
          .filter((x): x is ShortDramaItem => Boolean(x));
        setItems(normalized);
      })
      .catch((err) => {
        if (alive) {
          setItems([]);
          setError(err instanceof Error ? err.message : 'Unable to load Short Dramas.');
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [mode, initialCollection]);

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-red-400 uppercase">
            <Sparkles size={13} />
            <span>Vertical Series</span>
          </div>
          <h1 className="font-display mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            Short Drama
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Fast-paced vertical dramas and multi-episode micro-series powered by ShortMax.
          </p>
        </div>

        {!initialCollection?.length && (
          <div className="flex gap-2">
            {(['popular', 'hot', 'new'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMode(tab)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                  mode === tab
                    ? 'bg-red-600 text-white'
                    : 'bg-white/[0.05] text-zinc-300 hover:bg-white/10'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="glass-surface rounded-xl border-amber-500/30 p-5 text-sm text-amber-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-white/[0.06]" />
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((drama) => (
            <button
              key={drama.id}
              type="button"
              onClick={() => onPlayDrama(drama)}
              className="group text-left"
            >
              <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-white/[0.08] bg-zinc-900">
                {drama.poster && (
                  <img
                    src={drama.poster}
                    alt={drama.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity group-hover:opacity-100">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white">
                    <Play size={18} fill="currentColor" className="ml-0.5" />
                  </span>
                </div>
              </div>
              <div className="mt-2 truncate text-sm font-semibold text-white">
                {drama.title}
              </div>
            </button>
          ))}
        </div>
      ) : (
        !error && (
          <div className="glass-surface rounded-2xl p-10 text-center text-sm text-zinc-400">
            No Short Dramas found.
          </div>
        )
      )}
    </div>
  );
};

export const ShortDramaPlayer: React.FC<{
  entry: PlayerEntry;
  onBack: () => void;
}> = ({ entry, onBack }) => {
  const episodes = entry.episodes || [];
  const [index, setIndex] = useState(0);
  const [url, setUrl] = useState(entry.streamUrl || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [muted, setMuted] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const choose = useCallback(
    async (idx: number) => {
      const ep = episodes[idx];
      if (!ep) return;
      setIndex(idx);
      setBusy(true);
      setError('');
      setShowDrawer(false);
      try {
        let nextUrl = ep.url;
        if (!nextUrl && entry.showId) {
          const data = await callShortDramaApi({
            op: 'play',
            id: entry.showId,
            episode: String(ep.number || idx + 1),
            lang: entry.locale || 'en',
          });
          const raw = data.data as Record<string, unknown> | undefined;
          nextUrl = String(raw?.url || raw?.playUrl || raw?.videoUrl || ep.url || '');
        }
        if (!/^https?:\/\//i.test(nextUrl)) {
          throw new Error('Playback URL is not available for this episode.');
        }
        setUrl(nextUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load episode.');
      } finally {
        setBusy(false);
      }
    },
    [episodes, entry.showId, entry.locale],
  );

  useEffect(() => {
    if (episodes.length) choose(0);
  }, [entry.showId]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !url) return;
    hlsRef.current?.destroy();
    const play = () => {
      v.muted = muted;
      v.play().catch(() => {});
    };
    if (/\.m3u8(?:$|\?)/i.test(url) && Hls.isSupported()) {
      const h = new Hls({ enableWorker: true });
      hlsRef.current = h;
      h.loadSource(url);
      h.attachMedia(v);
      h.on(Hls.Events.MANIFEST_PARSED, play);
      h.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) setError('Could not play this episode stream.');
      });
    } else {
      v.src = url;
      v.addEventListener('canplay', play, { once: true });
    }
    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [url, muted]);

  const current = episodes[index] || { number: index + 1 };

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
        <video
          ref={videoRef}
          controls
          playsInline
          autoPlay
          muted={muted}
          poster={entry.poster}
          className="h-full w-full object-cover"
        />

        <div className="absolute top-3 right-3 left-3 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="glass-control flex h-9 w-9 items-center justify-center rounded-full text-white"
          >
            <ArrowLeft size={17} />
          </button>
          <span className="rounded-md bg-black/65 px-2.5 py-1 text-xs font-semibold text-white">
            EP {String(current.number).padStart(2, '0')} / {episodes.length}
          </span>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="glass-control flex h-9 w-9 items-center justify-center rounded-full text-white"
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>

        <div className="absolute right-3 bottom-14 left-3 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate font-display text-base font-bold text-white">
              {entry.title}
            </h1>
            {entry.description && (
              <p className="line-clamp-2 text-xs text-zinc-300">{entry.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowDrawer(true)}
            className="glass-control inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
          >
            <span>Episodes</span>
            <ChevronDown size={14} />
          </button>
        </div>

        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/70">
            <Loader2 size={28} className="animate-spin text-red-500" />
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center">
            <p className="text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => choose(index)}
              className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {showDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 sm:items-center"
        >
          <div className="glass-surface-strong w-full max-w-md rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">
                Episodes ({episodes.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowDrawer(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid max-h-72 grid-cols-5 gap-2 overflow-y-auto">
              {episodes.map((ep, i) => (
                <button
                  key={ep.id || ep.number || i}
                  type="button"
                  onClick={() => choose(i)}
                  className={`rounded-lg py-2 text-xs font-semibold tabular-nums ${
                    i === index
                      ? 'bg-red-600 text-white'
                      : 'bg-white/[0.06] text-zinc-200 hover:bg-white/15'
                  }`}
                >
                  {ep.number || i + 1}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

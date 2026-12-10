import React, { useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  Play,
  Radio,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { FALLBACK_LIVETV_BACKDROP } from '../lib/catalogUtils';
import {
  buildChannelDirectory,
  filterChannels,
  type IptvCatalog,
  type LiveChannelEntry,
} from '../lib/iptvUtils';

const IPTV_API = 'https://iptv-org.github.io/api';
let catalogCache: IptvCatalog | null = null;
let catalogPromise: Promise<IptvCatalog> | null = null;

export async function loadIptvCatalog(): Promise<IptvCatalog> {
  if (catalogCache) return catalogCache;
  if (!catalogPromise) {
    catalogPromise = Promise.all([
      fetch(`${IPTV_API}/countries.json`).then((r) => {
        if (!r.ok) throw new Error('Countries directory unavailable');
        return r.json();
      }),
      fetch(`${IPTV_API}/channels.json`).then((r) => {
        if (!r.ok) throw new Error('Channels directory unavailable');
        return r.json();
      }),
      fetch(`${IPTV_API}/streams.json`).then((r) => {
        if (!r.ok) throw new Error('Streams directory unavailable');
        return r.json();
      }),
      fetch(`${IPTV_API}/logos.json`).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([countries, channels, streams, logos]) => {
        catalogCache = { countries, channels, streams, logos };
        return catalogCache;
      })
      .finally(() => {
        catalogPromise = null;
      });
  }
  return catalogPromise;
}

export const LiveChannelPlayerModal: React.FC<{
  channel: LiveChannelEntry;
  subtitle?: string;
  onClose: () => void;
  onSwitchFeed: (feedIndex: number) => void;
}> = ({ channel, subtitle, onClose, onSwitchFeed }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  const streamUrl = channel.streams[0]?.url || '';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamUrl) return;
    setLoading(true);
    setError('');
    hlsRef.current?.destroy();
    hlsRef.current = null;

    const startPlayback = () => {
      setLoading(false);
      video.play().catch(() => {});
    };

    if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, startPlayback);
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          setLoading(false);
          setError(
            'This broadcast stream is currently offline, geo-restricted, or unreachable.',
          );
        }
      });
    } else {
      video.src = streamUrl;
      video.addEventListener('canplay', startPlayback, { once: true });
    }

    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
      video.removeAttribute('src');
      video.load();
    };
  }, [streamUrl, retryTick]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${channel.name} live player`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6"
    >
      <div className="glass-surface-strong w-full max-w-4xl overflow-hidden rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {channel.logo ? (
              <img
                src={channel.logo}
                alt=""
                referrerPolicy="no-referrer"
                className="h-9 w-9 shrink-0 rounded-lg bg-white/10 object-contain p-1"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-600/20 text-xs font-bold text-red-400">
                {channel.name.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <h2 className="font-display truncate text-sm font-bold text-white sm:text-base">
                {channel.name}
              </h2>
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5 font-semibold text-red-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                  LIVE
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{subtitle || channel.network || 'HLS Broadcast'}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close live player"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative aspect-video w-full bg-black">
          <video
            ref={videoRef}
            controls
            autoPlay
            playsInline
            controlsList="nodownload"
            onError={() => {
              setLoading(false);
              setError('This live broadcast stream could not be loaded.');
            }}
            className="h-full w-full object-contain"
          />

          {loading && !error && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 text-zinc-200">
              <Loader2 size={28} className="animate-spin text-red-500" />
              <span className="text-xs font-medium">Tuning into {channel.name}…</span>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/90 p-6 text-center">
              <AlertCircle size={32} className="text-red-400" />
              <p className="max-w-md text-sm text-zinc-200">{error}</p>
              <button
                type="button"
                onClick={() => setRetryTick((t) => t + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500"
              >
                <RotateCcw size={14} />
                <span>Retry Stream</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] px-4 py-3 text-xs sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            {channel.streams.length > 1 && (
              <>
                <span className="text-zinc-400">Feeds:</span>
                {channel.streams.map((s, idx) => (
                  <button
                    key={s.url}
                    type="button"
                    onClick={() => onSwitchFeed(idx)}
                    className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                      idx === 0
                        ? 'bg-red-600 text-white'
                        : 'bg-white/[0.07] text-zinc-300 hover:bg-white/15'
                    }`}
                  >
                    {s.title || `Feed ${idx + 1}`} {s.quality ? `(${s.quality})` : ''}
                  </button>
                ))}
              </>
            )}
          </div>

          {channel.website && (
            <a
              href={channel.website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-zinc-300 hover:text-white"
            >
              <span>Broadcaster site</span>
              <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export const LiveTVPage: React.FC = () => {
  const [catalog, setCatalog] = useState<IptvCatalog | null>(catalogCache);
  const [loading, setLoading] = useState(!catalogCache);
  const [error, setError] = useState('');
  const [country, setCountry] = useState('PK');
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<LiveChannelEntry | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadIptvCatalog()
      .then((data) => {
        if (alive) setCatalog(data);
      })
      .catch((err) => {
        if (alive) {
          setError(err instanceof Error ? err.message : 'Live TV catalog unavailable.');
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const countries = useMemo(
    () => (catalog?.countries ? [...catalog.countries].sort((a, b) => a.name.localeCompare(b.name)) : []),
    [catalog],
  );

  const channelRows = useMemo(() => {
    if (!catalog) return [];
    return buildChannelDirectory(catalog, { country });
  }, [catalog, country]);

  const categories = useMemo(
    () =>
      ['all', ...new Set(channelRows.flatMap((c) => c.categories || []))].sort((a, b) =>
        a === 'all' ? -1 : a.localeCompare(b),
      ),
    [channelRows],
  );

  const filtered = useMemo(
    () => filterChannels(channelRows, { category, query }),
    [channelRows, category, query],
  );

  const countryName =
    countries.find((c) => c.code === country)?.name || country;

  return (
    <div className="pb-16">
      {/* Broadcast Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.07]">
        <img
          src={FALLBACK_LIVETV_BACKDROP}
          alt="Global Live Television"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07080b] via-[#07080b]/75 to-black/40" />

        <div className="relative z-10 mx-auto max-w-[1440px] space-y-3 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-red-400 uppercase">
            <Radio size={14} />
            <span>Global Live Broadcasts</span>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Live Television
          </h1>
          <p className="max-w-2xl text-sm text-zinc-300">
            Browse verified HTTPS HLS television channels worldwide by country and genre.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {/* Controls */}
        <div className="glass-surface flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-2.5">
            <Search size={17} className="shrink-0 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter live channels"
              placeholder="Search channels by name or network…"
              className="w-full min-w-0 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-zinc-300">
              <span>Region</span>
              <select
                aria-label="Channel country"
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setCategory('all');
                }}
                className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-red-500 focus:outline-none"
              >
                {countries.length === 0 && <option value="PK">Pakistan</option>}
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Categories */}
        {categories.length > 1 && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                  category === cat
                    ? 'bg-red-600 text-white'
                    : 'bg-white/[0.05] text-zinc-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {cat === 'all' ? 'All Channels' : cat.replace(/-/g, ' ')}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div role="alert" className="glass-surface rounded-xl border-red-500/30 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-xl bg-white/[0.06]" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-zinc-400 tabular-nums">
              <span>
                {countryName} · {filtered.length.toLocaleString()} live channels
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActive(ch)}
                  className="glass-surface group flex items-center gap-3.5 rounded-xl p-3.5 text-left transition-colors hover:border-white/20 hover:bg-white/[0.07]"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/[0.07] p-1.5">
                    {ch.logo ? (
                      <img
                        src={ch.logo}
                        alt={ch.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="font-display text-sm font-bold text-zinc-300">
                        {ch.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-white group-hover:text-red-400">
                      {ch.name}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-zinc-400">
                      {ch.network || ch.categories?.[0] || 'Television'} · {ch.streams.length}{' '}
                      {ch.streams.length === 1 ? 'feed' : 'feeds'}
                    </div>
                  </div>

                  <Play size={16} className="shrink-0 text-zinc-500 group-hover:text-red-400" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="glass-surface rounded-2xl p-10 text-center">
            <Radio size={28} className="mx-auto mb-3 text-zinc-500" />
            <p className="text-base font-semibold text-zinc-200">
              No matching live channels found
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              Try another country or clear your channel search filter.
            </p>
          </div>
        )}
      </div>

      {active && (
        <LiveChannelPlayerModal
          channel={active}
          subtitle={`${countryName} · Live TV`}
          onClose={() => setActive(null)}
          onSwitchFeed={(idx) =>
            setActive((cur) => {
              if (!cur) return null;
              const picked = cur.streams[idx];
              if (!picked) return cur;
              return {
                ...cur,
                streams: [picked, ...cur.streams.filter((_, j) => j !== idx)],
              };
            })
          }
        />
      )}
    </div>
  );
};

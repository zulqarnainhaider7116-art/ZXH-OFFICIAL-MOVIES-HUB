import React, { useEffect, useMemo, useState } from 'react';
import { Play, Radio, Search, Trophy } from 'lucide-react';
import type { PlayerEntry, YouTubeVideoItem } from '../types/media';
import { FALLBACK_SPORTS_BACKDROP } from '../lib/catalogUtils';
import {
  buildChannelDirectory,
  filterChannels,
  type IptvCatalog,
  type LiveChannelEntry,
  type SportDivision,
} from '../lib/iptvUtils';
import { LiveChannelPlayerModal, loadIptvCatalog } from './LiveTVPage';

interface SportsPageProps {
  onOpenPlayer: (entry: PlayerEntry) => void;
}

const SPORT_DIVISIONS: Array<{ key: SportDivision; label: string; query: string }> = [
  { key: 'all', label: 'All Sports', query: 'official sports match highlights today' },
  { key: 'football', label: 'Football', query: 'UEFA Champions League Premier League official highlights' },
  { key: 'cricket', label: 'Cricket', query: 'ICC cricket match official highlights' },
  { key: 'combat', label: 'Combat & Wrestling', query: 'UFC WWE official match highlights' },
  { key: 'motorsport', label: 'Motorsports', query: 'Formula 1 MotoGP official race highlights' },
];

export const SportsPage: React.FC<SportsPageProps> = ({ onOpenPlayer }) => {
  const [catalog, setCatalog] = useState<IptvCatalog | null>(null);
  const [channelsLoading, setChannelsLoading] = useState(true);
  const [channelsError, setChannelsError] = useState('');
  const [division, setDivision] = useState<SportDivision>('all');
  const [channelQuery, setChannelQuery] = useState('');
  const [activeChannel, setActiveChannel] = useState<LiveChannelEntry | null>(null);

  const [highlights, setHighlights] = useState<YouTubeVideoItem[]>([]);
  const [highlightsLoading, setHighlightsLoading] = useState(true);
  const [highlightsError, setHighlightsError] = useState('');

  useEffect(() => {
    let alive = true;
    setChannelsLoading(true);
    loadIptvCatalog()
      .then((data) => {
        if (alive) setCatalog(data);
      })
      .catch((err) => {
        if (alive) {
          setChannelsError(
            err instanceof Error ? err.message : 'Unable to load live sports networks.',
          );
        }
      })
      .finally(() => {
        if (alive) setChannelsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const def = SPORT_DIVISIONS.find((d) => d.key === division) || SPORT_DIVISIONS[0];
    setHighlightsLoading(true);
    setHighlightsError('');

    fetch(`/api/youtube/search?q=${encodeURIComponent(def.query)}`)
      .then(async (res) => {
        const payload = (await res.json().catch(() => ({}))) as {
          results?: YouTubeVideoItem[];
          error?: { message?: string };
        };
        if (!res.ok || payload.error) {
          throw new Error(payload.error?.message || 'Sports highlights unavailable.');
        }
        return Array.isArray(payload.results) ? payload.results : [];
      })
      .then((list) => {
        if (alive) setHighlights(list);
      })
      .catch((err) => {
        if (alive) {
          setHighlights([]);
          setHighlightsError(
            err instanceof Error ? err.message : 'Sports highlights could not load.',
          );
        }
      })
      .finally(() => {
        if (alive) setHighlightsLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [division]);

  const sportsChannels = useMemo(() => {
    if (!catalog) return [];
    const allSports = buildChannelDirectory(catalog, {
      country: 'ALL',
      requiredCategory: 'sports',
    });
    return filterChannels(allSports, {
      sportDivision: division,
      query: channelQuery,
    });
  }, [catalog, division, channelQuery]);

  return (
    <div className="pb-16">
      {/* Stadium Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.07]">
        <img
          src={FALLBACK_SPORTS_BACKDROP}
          alt="XURVYNA Sports Arena"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07080b] via-[#07080b]/70 to-black/35" />

        <div className="relative z-10 mx-auto max-w-[1440px] space-y-3 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-red-400 uppercase">
            <Trophy size={14} />
            <span>Live Sports Networks & Highlights</span>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Sports Hub
          </h1>
          <p className="max-w-2xl text-sm text-zinc-300">
            Stream live global sports broadcasters via HLS and watch verified match highlights
            inside XURVYNA.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] space-y-10 px-4 pt-6 sm:px-6 lg:px-8">
        {/* Category Filters & Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {SPORT_DIVISIONS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setDivision(item.key)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  division === item.key
                    ? 'bg-red-600 text-white'
                    : 'bg-white/[0.05] text-zinc-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="glass-surface flex items-center gap-2 rounded-xl px-3 py-2 sm:w-72">
            <Search size={15} className="shrink-0 text-zinc-400" />
            <input
              type="search"
              value={channelQuery}
              onChange={(e) => setChannelQuery(e.target.value)}
              aria-label="Filter sports channels"
              placeholder="Filter sports channels…"
              className="w-full min-w-0 bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Live Sports Broadcast Networks */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Live Sports Channels
              </h2>
              <p className="text-xs text-zinc-400">
                Real-time HLS broadcasts from global sports networks
              </p>
            </div>
            <span className="text-xs text-zinc-400 tabular-nums">
              {sportsChannels.length} channels available
            </span>
          </div>

          {channelsError && (
            <div className="glass-surface rounded-xl border-red-500/30 p-4 text-sm text-red-300">
              {channelsError}
            </div>
          )}

          {channelsLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-white/[0.06]" />
              ))}
            </div>
          ) : sportsChannels.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {sportsChannels.slice(0, 32).map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChannel(ch)}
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
                      <Trophy size={18} className="text-zinc-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-white group-hover:text-red-400">
                      {ch.name}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-zinc-400">
                      {ch.country} · {ch.streams.length}{' '}
                      {ch.streams.length === 1 ? 'stream' : 'streams'}
                    </div>
                  </div>
                  <Radio size={15} className="shrink-0 text-red-400" />
                </button>
              ))}
            </div>
          ) : (
            <div className="glass-surface rounded-2xl p-8 text-center text-sm text-zinc-400">
              No live sports channels matched this filter.
            </div>
          )}
        </section>

        {/* Match Highlights & Sports Events */}
        <section className="space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Highlights & Event Replays
            </h2>
            <p className="text-xs text-zinc-400">
              Play match highlights and recaps directly inside XURVYNA
            </p>
          </div>

          {highlightsError && (
            <div className="glass-surface rounded-xl border-amber-500/30 p-4 text-sm text-amber-300">
              {highlightsError}
            </div>
          )}

          {highlightsLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-video animate-pulse rounded-xl bg-white/[0.06]" />
              ))}
            </div>
          ) : highlights.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {highlights.slice(0, 12).map((video, idx) => (
                <button
                  key={`${video.id}-${idx}`}
                  type="button"
                  onClick={() =>
                    onOpenPlayer({
                      kind: 'youtube',
                      source: 'youtube',
                      youtubeId: video.id,
                      title: video.title,
                      poster: video.thumbnail,
                      channel: video.channel,
                      duration: video.duration,
                      description: video.description,
                      youtubeQueue: highlights,
                      youtubeIndex: idx,
                    })
                  }
                  className="glass-surface group overflow-hidden rounded-xl text-left transition-colors hover:border-white/20"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white shadow-xl">
                        <Play size={18} fill="currentColor" className="ml-0.5" />
                      </span>
                    </div>
                    {video.duration && (
                      <span className="absolute right-2 bottom-2 rounded bg-black/80 px-2 py-0.5 text-[11px] font-medium text-white tabular-nums">
                        {video.duration}
                      </span>
                    )}
                  </div>
                  <div className="p-3.5">
                    <div className="line-clamp-2 text-sm font-semibold text-white group-hover:text-red-400">
                      {video.title}
                    </div>
                    <div className="mt-1 truncate text-xs text-zinc-400">
                      {video.channel}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="glass-surface rounded-2xl p-8 text-center text-sm text-zinc-400">
              No sports highlights loaded yet.
            </div>
          )}
        </section>
      </div>

      {activeChannel && (
        <LiveChannelPlayerModal
          channel={activeChannel}
          subtitle={`${activeChannel.country} · Live Sports`}
          onClose={() => setActiveChannel(null)}
          onSwitchFeed={(idx) =>
            setActiveChannel((cur) => {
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

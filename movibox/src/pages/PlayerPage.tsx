import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  Share2,
  UserRound,
} from 'lucide-react';
import type {
  DownloadQueueItem,
  EpisodeSummary,
  MediaItem,
  PlayerEntry,
  YouTubeVideoItem,
} from '../types/media';
import {
  FALLBACK_POSTER_URL,
  dedupeMediaItems,
  imgUrl,
  isAdultContent,
  mediaTypeFor,
  scoreOf,
  titleOf,
} from '../lib/catalogUtils';
import { tmdbFetch } from '../lib/tmdbClient';
import { PosterCard } from '../components/PosterCard';
import { ShortDramaPlayer } from './ShortDramaPage';

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement,
        opts: {
          videoId?: string;
          playerVars?: Record<string, unknown>;
          events?: { onError?: () => void; onReady?: () => void };
        },
      ) => { loadVideoById: (id: string) => void; destroy: () => void };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YouTubeAutoPlayer: React.FC<{ entry: PlayerEntry }> = ({ entry }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<{ loadVideoById: (id: string) => void; destroy: () => void } | null>(
    null,
  );
  const queue: YouTubeVideoItem[] =
    Array.isArray(entry.youtubeQueue) && entry.youtubeQueue.length > 0
      ? entry.youtubeQueue
      : [
          {
            id: entry.youtubeId || '',
            title: entry.title,
            description: entry.description || '',
            channel: entry.channel || 'YouTube',
            thumbnail: entry.poster || '',
            duration: entry.duration || '',
          },
        ];

  const indexRef = useRef(Math.max(0, Math.min(queue.length - 1, entry.youtubeIndex || 0)));
  const [activeIndex, setActiveIndex] = useState(indexRef.current);
  const [fallbackMessage, setFallbackMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    const mount = () => {
      if (cancelled || !hostRef.current || !window.YT?.Player) return;
      playerRef.current = new window.YT.Player(hostRef.current, {
        videoId: queue[indexRef.current]?.id,
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, origin: window.location.origin },
        events: {
          onError: () => {
            if (cancelled) return;
            const next = indexRef.current + 1;
            if (next < queue.length) {
              indexRef.current = next;
              setActiveIndex(next);
              setFallbackMessage('Stream blocked by uploader. Switching to next playable match…');
              playerRef.current?.loadVideoById(queue[next].id);
            } else {
              setFallbackMessage(
                'All matching YouTube embeds were blocked by uploaders. Try another source or title.',
              );
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      mount();
    } else {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prev === 'function') prev();
        mount();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore teardown error
      }
      playerRef.current = null;
    };
  }, []);

  const current = queue[Math.min(activeIndex, queue.length - 1)];

  return (
    <div className="relative h-full w-full bg-black">
      <div ref={hostRef} className="h-full w-full" />
      {fallbackMessage && (
        <div
          role="status"
          className="absolute right-3 bottom-10 left-3 rounded-lg bg-black/85 px-3 py-2 text-xs text-amber-300 backdrop-blur-md"
        >
          {fallbackMessage}
        </div>
      )}
      <div className="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/90 to-transparent px-4 py-2 text-xs text-zinc-300">
        Playing {Math.min(activeIndex + 1, queue.length)} of {queue.length}:{' '}
        {current?.title || entry.title}
      </div>
    </div>
  );
};

interface PlayerPageProps {
  entry: PlayerEntry;
  onBack: () => void;
  onSelectMedia: (item: MediaItem) => void;
  allowAdultContent: boolean;
}

export const PlayerPage: React.FC<PlayerPageProps> = ({
  entry,
  onBack,
  onSelectMedia,
  allowAdultContent,
}) => {
  if (entry.kind === 'shortdrama') {
    return <ShortDramaPlayer entry={entry} onBack={onBack} />;
  }

  const detail = entry.detail || ({} as Partial<MediaItem>);
  const [activeServerIndex, setActiveServerIndex] = useState(
    Math.max(0, Number(entry.serverIndex) || 0),
  );
  const [selectedSeason, setSelectedSeason] = useState(Number(entry.season || 1));
  const [selectedEpisode, setSelectedEpisode] = useState(Number(entry.episode || 1));
  const [vidlyAnimeId, setVidlyAnimeId] = useState<number | null>(null);
  const [vidlyAnimeAudio, setVidlyAnimeAudio] = useState<'sub' | 'dub'>('sub');
  const [vidlyAnimeLoading, setVidlyAnimeLoading] = useState(false);
  const [vidlyAnimeError, setVidlyAnimeError] = useState('');
  const [seasonEpisodes, setSeasonEpisodes] = useState<EpisodeSummary[]>([]);
  const [seasonEpisodesLoading, setSeasonEpisodesLoading] = useState(false);
  const [seasonEpisodesError, setSeasonEpisodesError] = useState('');

  const [server7Data, setServer7Data] = useState<{
    streams: Array<{ name: string; url: string }>;
    download?: { download_url?: string; download_page?: string; filename?: string };
  } | null>(null);
  const [server7Loading, setServer7Loading] = useState(false);
  const [server7Error, setServer7Error] = useState('');
  const [server7SelectedUrl, setServer7SelectedUrl] = useState('');
  const [server7RetryTick, setServer7RetryTick] = useState(0);

  const [embedLoading, setEmbedLoading] = useState(true);
  const [videoError, setVideoError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [autoFallbackAttempts, setAutoFallbackAttempts] = useState(0);

  const [showInfo, setShowInfo] = useState(false);
  const [activeCast, setActiveCast] = useState<{ id: number; name: string } | null>(null);
  const [castWorks, setCastWorks] = useState<MediaItem[]>([]);
  const [castWorksLoading, setCastWorksLoading] = useState(false);
  const [castWorksError, setCastWorksError] = useState('');

  const [savedToList, setSavedToList] = useState(() => {
    try {
      const list = JSON.parse(localStorage.getItem('zxh-my-list') || '[]') as Array<{
        id: string | number;
      }>;
      return list.some((x) => String(x.id) === String(entry.tmdbId || entry.id));
    } catch {
      return false;
    }
  });
  const [downloadNotice, setDownloadNotice] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [recommendations, setRecommendations] = useState<MediaItem[]>([]);
  const [recLoading, setRecLoading] = useState(false);

  const playerShellRef = useRef<HTMLDivElement>(null);
  const nativeVideoRef = useRef<HTMLVideoElement>(null);

  const playerTitle = entry.title || titleOf(detail) || 'Now Playing';
  const isLikelyAnime = entry.mediaType === 'tv' && detail.original_language === 'ja' &&
    (detail.genres?.some((genre) => genre.id === 16 || /animation/i.test(genre.name)) || /animation/i.test(entry.genre || ''));
  const playerYear = (detail.release_date || detail.first_air_date || entry.year || '').slice(
    0,
    4,
  );
  const playerCountry =
    detail.production_countries?.[0]?.name || detail.origin_country?.[0] || '';
  const playerGenre = detail.genres?.[0]?.name || entry.genre || '';
  const playerRating = detail.vote_average || entry.rating || '';
  const poster = detail.poster || entry.poster || FALLBACK_POSTER_URL;
  const playerCast = detail.credits?.cast || [];
  const activeServer =
    entry.source === 'direct-servers' ? entry.servers?.[activeServerIndex] : null;

  // Resolve Japanese animated series to an AniList ID for VIDLY's dedicated anime endpoint.
  useEffect(() => {
    if (activeServer?.id !== '13' || !isLikelyAnime) {
      setVidlyAnimeId(null);
      setVidlyAnimeError('');
      setVidlyAnimeLoading(false);
      return;
    }
    let cancelled = false;
    setVidlyAnimeLoading(true);
    setVidlyAnimeError('');
    setVidlyAnimeId(null);
    fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        query: 'query ($search: String!) { Media(search: $search, type: ANIME) { id title { romaji english native } } }',
        variables: { search: playerTitle },
      }),
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload?.data?.Media?.id) {
          throw new Error('Could not match this anime on AniList.');
        }
        return payload.data.Media as { id: number; title?: { romaji?: string; english?: string; native?: string } };
      })
      .then((media) => {
        if (cancelled) return;
        setVidlyAnimeId(Number(media.id));
      })
      .catch((error) => {
        if (!cancelled) setVidlyAnimeError(error instanceof Error ? error.message : 'AniList lookup failed.');
      })
      .finally(() => {
        if (!cancelled) setVidlyAnimeLoading(false);
      });
    return () => { cancelled = true; };
  }, [activeServer?.id, isLikelyAnime, playerTitle]);

  // Load TV Season Episodes
  useEffect(() => {
    if (entry.source !== 'direct-servers' || entry.mediaType !== 'tv' || !entry.tmdbId) return;
    let cancelled = false;
    setSeasonEpisodesLoading(true);
    setSeasonEpisodesError('');
    setSeasonEpisodes([]);
    tmdbFetch<{ episodes?: EpisodeSummary[] }>(
      `/tv/${entry.tmdbId}/season/${selectedSeason}`,
    )
      .then((data) => {
        if (cancelled) return;
        const eps = Array.isArray(data.episodes) ? data.episodes : [];
        setSeasonEpisodes(eps);
        setSelectedEpisode((cur) =>
          eps.some((e) => e.episode_number === cur)
            ? cur
            : Number(eps[0]?.episode_number || 1),
        );
        if (!eps.length) setSeasonEpisodesError('No episodes listed for this season.');
      })
      .catch((err) => {
        if (!cancelled) {
          setSeasonEpisodesError(err instanceof Error ? err.message : 'Unable to load episodes.');
        }
      })
      .finally(() => {
        if (!cancelled) setSeasonEpisodesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [entry.source, entry.mediaType, entry.tmdbId, selectedSeason]);

  // Load Recommendations
  useEffect(() => {
    let cancelled = false;
    const type = entry.mediaType === 'tv' ? 'tv' : 'movie';
    const id = entry.tmdbId || detail.id;
    setRecLoading(true);

    const load = async () => {
      try {
        if (id) {
          const data = await tmdbFetch<{ results?: MediaItem[] }>(
            `/${type}/${id}/recommendations`,
          );
          const list = dedupeMediaItems(
            (data.results || []).filter((x) => (x.poster_path || x.poster_url) && (allowAdultContent || !isAdultContent(x))),
          ).slice(0, 12);
          if (!cancelled && list.length > 0) {
            setRecommendations(list);
            setRecLoading(false);
            return;
          }
        }
        const fallback = await tmdbFetch<{ results?: MediaItem[] }>(`/trending/${type}/week`);
        if (!cancelled) {
          setRecommendations(
            dedupeMediaItems(
              (fallback.results || []).filter((x) => (x.poster_path || x.poster_url) && (allowAdultContent || !isAdultContent(x))),
            ).slice(0, 12),
          );
        }
      } catch {
        // Silent fallback
      } finally {
        if (!cancelled) setRecLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [entry.tmdbId, detail.id, entry.mediaType, entry.kind, allowAdultContent]);

  // Load SERVER 7 (/api/davidcyril/watch)
  useEffect(() => {
    if (activeServer?.id !== '7') return;
    let cancelled = false;
    setServer7Loading(true);
    setServer7Error('');
    setServer7Data(null);
    setServer7SelectedUrl('');

    const params = new URLSearchParams({
      q: entry.title || 'Unknown title',
      tmdb: String(entry.tmdbId || ''),
      type: entry.mediaType === 'tv' ? 'tv' : 'movie',
      season: String(selectedSeason),
      episode: String(selectedEpisode),
    });

    fetch(`/api/davidcyril/watch?${params.toString()}`)
      .then(async (res) => {
        const payload = (await res.json().catch(() => null)) as {
          success?: boolean;
          result?: {
            streams?: Record<string, string>;
            download?: { download_url?: string; download_page?: string; filename?: string };
          };
          error?: { message?: string };
        } | null;
        if (!res.ok || !payload?.success || !payload?.result) {
          throw new Error(
            payload?.error?.message || 'SERVER 7 could not resolve this title.',
          );
        }
        return payload.result;
      })
      .then((result) => {
        if (cancelled) return;
        const streams = Object.entries(result.streams || {})
          .filter(([, url]) => typeof url === 'string' && /^https?:\/\//i.test(url))
          .map(([name, url]) => ({ name, url }));
        if (!streams.length) {
          throw new Error('SERVER 7 returned no playable streams for this title.');
        }
        setServer7Data({ streams, download: result.download });
        setServer7SelectedUrl(streams[0].url);
      })
      .catch((err) => {
        if (!cancelled) {
          setServer7Error(
            err instanceof Error ? err.message : 'SERVER 7 is temporarily unavailable.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setServer7Loading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeServer?.id,
    entry.title,
    entry.tmdbId,
    entry.mediaType,
    selectedSeason,
    selectedEpisode,
    server7RetryTick,
  ]);

  const directEmbedUrl = activeServer
    ? activeServer.id === '13' && isLikelyAnime
      ? vidlyAnimeId
        ? `https://vidly.pro/anime/${vidlyAnimeId}/${selectedEpisode}/${vidlyAnimeAudio}?theme=aurora&color=ffffff`
        : ''
      : activeServer.dynamic
      ? server7SelectedUrl
      : entry.mediaType === 'tv'
        ? activeServer.tv(entry.tmdbId || '', selectedSeason, selectedEpisode)
        : activeServer.movie(entry.tmdbId || '')
    : entry.embedUrl || '';

  useEffect(() => {
    setEmbedLoading(true);
    setVideoError('');
  }, [directEmbedUrl, reloadKey, activeServerIndex, selectedSeason, selectedEpisode]);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await playerShellRef.current?.requestFullscreen?.();
    } catch {
      // Fullscreen unavailable in restricted iframe
    }
  };

  const toggleMyList = () => {
    try {
      const list = JSON.parse(localStorage.getItem('zxh-my-list') || '[]') as Array<{
        id: string | number;
      }>;
      const targetId = entry.tmdbId || entry.id;
      const exists = list.some((x) => String(x.id) === String(targetId));
      const next = exists
        ? list.filter((x) => String(x.id) !== String(targetId))
        : [
            {
              id: targetId,
              title: playerTitle,
              poster,
              media_type: entry.mediaType || 'movie',
              addedAt: Date.now(),
            },
            ...list,
          ];
      localStorage.setItem('zxh-my-list', JSON.stringify(next));
      setSavedToList(!exists);
    } catch {
      setSavedToList((v) => !v);
    }
  };

  const sharePlayer = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: playerTitle, url: window.location.href });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2000);
      }
    } catch {
      // Ignore user cancel
    }
  };

  const downloads = [
    ...(Array.isArray(detail.downloads) ? detail.downloads.filter((d) => d?.url) : []),
    ...(server7Data?.download &&
    (server7Data.download.download_url || server7Data.download.download_page)
      ? [
          {
            url:
              server7Data.download.download_url ||
              server7Data.download.download_page ||
              '',
            filename: server7Data.download.filename,
            label: 'Direct Download (Server 7)',
          },
        ]
      : []),
  ].filter((item, idx, arr) => arr.findIndex((x) => x.url === item.url) === idx);

  const queueDownload = (resource: { url: string; filename?: string; label?: string }) => {
    try {
      const current = JSON.parse(
        localStorage.getItem('zxh-download-queue') || '[]',
      ) as DownloadQueueItem[];
      const item: DownloadQueueItem = {
        id: `${entry.tmdbId || entry.id || 'title'}-${Date.now()}`,
        title: playerTitle,
        poster,
        url: resource.url,
        filename: resource.filename || '',
        label: resource.label || 'Download',
        mediaType: entry.mediaType || 'movie',
        addedAt: Date.now(),
      };
      localStorage.setItem(
        'zxh-download-queue',
        JSON.stringify([item, ...current.filter((x) => x.url !== item.url)].slice(0, 60)),
      );
      setDownloadNotice('Added to your Downloads queue.');
      setTimeout(() => setDownloadNotice(''), 2500);
    } catch {
      // Ignore storage failure
    }
  };

  const loadCastWorks = useCallback(
    async (person: { id: number; name: string }) => {
      if (activeCast?.id === person.id) {
        setActiveCast(null);
        setCastWorks([]);
        return;
      }
      setActiveCast(person);
      setCastWorks([]);
      setCastWorksError('');
      setCastWorksLoading(true);
      try {
        const data = await tmdbFetch<{ cast?: MediaItem[]; crew?: MediaItem[] }>(
          `/person/${person.id}/combined_credits`,
        );
        const combined = [...(data.cast || []), ...(data.crew || [])]
          .filter((x) => x.id && (x.poster_path || x.poster_url))
          .sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
        setCastWorks(dedupeMediaItems(combined).slice(0, 18));
      } catch (err) {
        setCastWorksError(err instanceof Error ? err.message : 'Unable to load filmography.');
      } finally {
        setCastWorksLoading(false);
      }
    },
    [activeCast?.id],
  );

  const handleRetry = () => {
    setVideoError('');
    setEmbedLoading(true);
    setReloadKey((k) => k + 1);
    if (activeServer?.id === '7') {
      setServer7RetryTick((t) => t + 1);
    }
    if (entry.source === 'archive' && nativeVideoRef.current) {
      nativeVideoRef.current.load();
      nativeVideoRef.current.play().catch(() => {});
    }
  };

  const switchNextServer = () => {
    if (!entry.servers?.length) return;
    setAutoFallbackAttempts(0);
    setActiveServerIndex((idx) => (idx + 1) % entry.servers!.length);
  };

  // Cross-origin embeds do not expose reliable playback events. Only advance when
  // the provider frame itself never finishes loading; never claim playback is verified.
  useEffect(() => {
    if (entry.source !== 'direct-servers' || !embedLoading || !directEmbedUrl) return;
    const timeout = window.setTimeout(() => {
      const nextIndex = activeServerIndex + 1;
      if (entry.servers?.[nextIndex] && autoFallbackAttempts < entry.servers.length - 1) {
        setAutoFallbackAttempts((count) => count + 1);
        setActiveServerIndex(nextIndex);
      } else {
        setEmbedLoading(false);
        setVideoError("We couldn't start this video. Please choose another source.");
      }
    }, 16000);
    return () => window.clearTimeout(timeout);
  }, [entry.source, entry.servers, activeServerIndex, autoFallbackAttempts, directEmbedUrl, embedLoading]);

  return (
    <main className="mx-auto max-w-[1440px] space-y-6 px-4 pt-5 pb-16 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="glass-control inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-zinc-400">
            {activeServer ? activeServer.name : entry.source.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={handleRetry}
            aria-label="Reload player"
            className="glass-control inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-zinc-200"
          >
            <RotateCcw size={14} />
            <span>Retry</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="glass-control inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span>{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Video Player Stage — Explicit 16:9 Container */}
      <section
        ref={playerShellRef}
        aria-label="Video player"
        className="relative aspect-video w-full max-h-[78vh] overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl"
      >
        {entry.source === 'archive' ? (
          <>
            <video
              key={`${entry.streamUrl}-${reloadKey}`}
              ref={nativeVideoRef}
              controls
              autoPlay
              playsInline
              poster={poster}
              onCanPlay={() => setEmbedLoading(false)}
              onError={() => {
                setEmbedLoading(false);
                setVideoError('This media file could not be loaded. Retry or select another source.');
              }}
              className="h-full w-full bg-black object-contain"
            >
              <source
                src={entry.streamUrl}
                type={
                  entry.format === 'MPEG4'
                    ? 'video/mp4'
                    : entry.format === 'WebM'
                      ? 'video/webm'
                      : undefined
                }
              />
              Your browser does not support HTML5 video playback.
            </video>
            {videoError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/90 p-6 text-center">
                <AlertCircle size={32} className="text-red-400" />
                <p className="max-w-md text-sm text-zinc-200">{videoError}</p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="rounded-lg bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-500"
                >
                  Retry Playback
                </button>
              </div>
            )}
          </>
        ) : entry.source === 'youtube' ? (
          <YouTubeAutoPlayer key={entry.youtubeId} entry={entry} />
        ) : activeServer?.id === '7' ? (
          server7Loading ? (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-slate-950/95 via-slate-900/90 to-black/95 p-6 text-center backdrop-blur-xl">
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-white/10 shadow-[0_8px_40px_rgba(255,255,255,0.10)]">
                <Loader2 size={30} className="animate-spin text-white" />
                <span className="absolute inset-1 rounded-full border border-white/10" />
              </div>
              <div className="space-y-1.5">
                <p className="text-base font-semibold tracking-wide text-white">Finding your best stream</p>
                <p className="text-xs text-white/60">Preparing your cinema experience…</p>
              </div>
              <div className="h-1 w-36 overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/2 animate-pulse rounded-full bg-white/70" /></div>
            </div>
          ) : server7Error ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-gradient-to-br from-slate-950 via-slate-900 to-black p-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-white/10"><AlertCircle size={25} className="text-white/80" /></div>
              <p className="max-w-md text-sm text-zinc-200">We couldn't find a stream right now. Please try another source.</p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="rounded-full border border-white/20 bg-white/15 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-xl transition hover:bg-white/25"
                >
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={switchNextServer}
                  className="glass-control rounded-lg px-4 py-2 text-xs font-semibold text-white"
                >
                  Switch Server
                </button>
              </div>
            </div>
          ) : server7SelectedUrl ? (
            <iframe
              key={`${server7SelectedUrl}-${reloadKey}`}
              src={server7SelectedUrl}
              title={playerTitle}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => setEmbedLoading(false)}
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-zinc-950 text-sm text-zinc-400">
              Select a resolved stream source below.
            </div>
          )
        ) : activeServer?.id === '13' && isLikelyAnime && vidlyAnimeLoading ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-zinc-950 p-6 text-center">
            <Loader2 size={28} className="animate-spin text-white" />
            <p className="text-sm text-zinc-200">Finding anime on AniList for VIDLY…</p>
          </div>
        ) : activeServer?.id === '13' && isLikelyAnime && vidlyAnimeError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-zinc-950 p-6 text-center">
            <AlertCircle size={28} className="text-amber-400" />
            <p className="max-w-md text-sm text-zinc-200">{vidlyAnimeError}</p>
            <p className="text-xs text-zinc-400">Try another server or check the anime title in the catalog.</p>
          </div>
        ) : directEmbedUrl ? (
          <>
            {embedLoading && (
              <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-slate-950/95 via-slate-900/90 to-black/95 text-center text-white backdrop-blur-xl">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-white/10 shadow-[0_8px_40px_rgba(255,255,255,0.10)]">
                  <Loader2 size={29} className="animate-spin text-white" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-base font-semibold tracking-wide">Finding your best stream</p>
                  <p className="text-xs text-white/60">A smoother movie night starts here.</p>
                </div>
                <div className="h-1 w-36 overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/2 animate-pulse rounded-full bg-white/70" /></div>
              </div>
            )}
            <iframe
              key={`${directEmbedUrl}-${reloadKey}`}
              src={directEmbedUrl}
              title={`${playerTitle} · XURVYNA Player`}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              loading="eager"
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => setEmbedLoading(false)}
              className="h-full w-full border-0"
            />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-zinc-950 p-6 text-center">
            <AlertCircle size={32} className="text-amber-400" />
            <p className="text-sm text-zinc-300">This source isn't available for this title. Please try another source.</p>
            <button
              type="button"
              onClick={switchNextServer}
              className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500"
            >
              Try Next Server
            </button>
          </div>
        )}
      </section>

      {/* Server & Episode Controls */}
      {entry.source === 'direct-servers' && entry.servers && (
        <section
          aria-label="Server and episode selection"
          className="glass-surface space-y-4 rounded-2xl p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-white sm:text-base">
                Streaming Servers
              </h2>
              <p className="text-xs text-zinc-400">
                Switch providers anytime if a stream buffers or fails to respond
              </p>
            </div>

            {entry.mediaType === 'tv' && (
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                  <span>Season</span>
                  <select
                    value={selectedSeason}
                    onChange={(e) => setSelectedSeason(Number(e.target.value))}
                    className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none"
                  >
                    {(entry.seasons?.length
                      ? entry.seasons
                      : [{ number: 1, name: 'Season 1' }]
                    ).map((s) => (
                      <option key={s.number} value={s.number}>
                        Season {s.number}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                  <span>Episode</span>
                  <select
                    value={selectedEpisode}
                    onChange={(e) => setSelectedEpisode(Number(e.target.value))}
                    disabled={seasonEpisodesLoading}
                    className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none"
                  >
                    {(seasonEpisodes.length
                      ? seasonEpisodes
                      : [{ episode_number: selectedEpisode, name: `Episode ${selectedEpisode}` }]
                    ).map((ep) => (
                      <option key={ep.id || ep.episode_number} value={ep.episode_number}>
                        Ep {ep.episode_number}
                        {ep.name ? ` · ${ep.name}` : ''}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>

          {seasonEpisodesError && (
            <p className="text-xs text-amber-300">{seasonEpisodesError}</p>
          )}

          <div className="no-scrollbar flex w-full flex-nowrap gap-2 overflow-x-auto overscroll-x-contain pb-1 snap-x snap-mandatory">
            {entry.servers.map((server, idx) => (
              <button
                key={server.id}
                type="button"
                onClick={() => { setAutoFallbackAttempts(0); setVideoError(''); setActiveServerIndex(idx); }}
                className={`shrink-0 snap-start whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  idx === activeServerIndex
                    ? 'border-amber-300/70 bg-amber-300 text-slate-950 shadow-[0_4px_18px_rgba(251,191,36,0.18)]'
                    : 'border-white/10 bg-white/[0.06] text-zinc-300 hover:border-white/20 hover:bg-white/15 hover:text-white'
                }`}
              >
                {server.name}
              </button>
            ))}
          </div>

          {activeServer?.id === '13' && isLikelyAnime && (
            <div className="border-t border-white/[0.07] pt-3">
              <p className="mb-2 text-xs font-semibold text-zinc-300">VIDLY Anime Audio</p>
              <div className="flex flex-wrap gap-2">
                {(['sub', 'dub'] as const).map((audio) => (
                  <button
                    key={audio}
                    type="button"
                    onClick={() => setVidlyAnimeAudio(audio)}
                    className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                      vidlyAnimeAudio === audio
                        ? 'border-amber-300/70 bg-amber-300 text-slate-950'
                        : 'border-white/10 bg-white/[0.06] text-zinc-300 hover:bg-white/15'
                    }`}
                  >
                    {audio === 'sub' ? 'Subtitles (SUB)' : 'English Dub (DUB)'}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-zinc-500">AniList ID is matched automatically; episode selection uses the current episode number.</p>
            </div>
          )}

          {activeServer?.id === '7' && server7Data?.streams && server7Data.streams.length > 0 && (
            <div className="border-t border-white/[0.07] pt-3">
              <p className="mb-2 text-xs font-semibold text-zinc-300">
                Server 7 Direct Qualities
              </p>
              <div className="flex flex-wrap gap-2">
                {server7Data.streams.map((src, idx) => (
                  <button
                    key={src.url}
                    type="button"
                    onClick={() => setServer7SelectedUrl(src.url)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      server7SelectedUrl === src.url
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white/[0.06] text-zinc-300 hover:bg-white/15'
                    }`}
                  >
                    {src.name || `Stream ${idx + 1}`}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Title Information & Actions */}
      <section className="glass-surface space-y-5 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {playerTitle}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-zinc-300 tabular-nums sm:text-sm">
              {playerRating && (
                <span className="font-semibold text-amber-400">
                  ★ {Number(playerRating).toFixed(1)}
                </span>
              )}
              {playerYear && (
                <>
                  <span aria-hidden="true" className="text-zinc-600">
                    ·
                  </span>
                  <span>{playerYear}</span>
                </>
              )}
              {playerCountry && (
                <>
                  <span aria-hidden="true" className="text-zinc-600">
                    ·
                  </span>
                  <span>{playerCountry}</span>
                </>
              )}
              {playerGenre && (
                <>
                  <span aria-hidden="true" className="text-zinc-600">
                    ·
                  </span>
                  <span>{playerGenre}</span>
                </>
              )}
            </div>
            <p className="max-w-3xl text-sm leading-relaxed text-zinc-300">
              {detail.overview || entry.description || 'Now streaming on XURVYNA.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleMyList}
              className="glass-control inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white"
            >
              {savedToList ? (
                <Check size={15} className="text-emerald-400" />
              ) : (
                <Plus size={15} />
              )}
              <span>{savedToList ? 'In My List' : 'My List'}</span>
            </button>

            <button
              type="button"
              onClick={sharePlayer}
              className="glass-control inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white"
            >
              <Share2 size={15} />
              <span>{shareCopied ? 'Link Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowInfo((v) => !v)}
              aria-expanded={showInfo}
              className="glass-control inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white"
            >
              <span>Cast & Info</span>
              <ChevronDown
                size={15}
                className={`transition-transform ${showInfo ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Downloads when supported */}
        {downloads.length > 0 && (
          <div className="border-t border-white/[0.07] pt-4">
            <h2 className="mb-2.5 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              Available Downloads
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {downloads.map((d, i) => (
                <a
                  key={d.url || i}
                  href={d.url}
                  download={d.filename || undefined}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() =>
                    queueDownload({
                      url: d.url,
                      filename: d.filename,
                      label: d.label || `Download ${i + 1}`,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                >
                  <Download size={15} />
                  <span>{d.label || `Download ${i + 1}`}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {downloadNotice && (
          <p role="status" className="text-xs font-medium text-emerald-400">
            {downloadNotice}
          </p>
        )}

        {showInfo && (
          <div className="space-y-5 border-t border-white/[0.07] pt-5">
            {playerCast.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-display text-sm font-bold text-white">
                  Cast & Crew (Select to view filmography)
                </h2>
                <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
                  {playerCast.slice(0, 14).map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => loadCastWorks(person)}
                      className={`w-28 shrink-0 rounded-xl border p-2.5 text-center transition-colors ${
                        activeCast?.id === person.id
                          ? 'border-red-500/60 bg-red-600/10'
                          : 'border-white/[0.07] bg-white/[0.03] hover:bg-white/[0.08]'
                      }`}
                    >
                      {person.profile_path ? (
                        <img
                          src={imgUrl(person.profile_path, 'w185')}
                          alt={person.name}
                          referrerPolicy="no-referrer"
                          className="mx-auto h-14 w-14 rounded-full object-cover"
                        />
                      ) : (
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-zinc-800 text-zinc-400">
                          <UserRound size={20} />
                        </div>
                      )}
                      <div className="mt-2 truncate text-xs font-semibold text-zinc-100">
                        {person.name}
                      </div>
                      <div className="truncate text-[11px] text-zinc-400">
                        {person.character || person.known_for_department || 'Cast'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeCast && (
              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-white">
                  {activeCast.name} · Known For
                </h3>
                {castWorksLoading && (
                  <p className="text-xs text-zinc-400">Loading filmography…</p>
                )}
                {castWorksError && (
                  <p className="text-xs text-red-400">{castWorksError}</p>
                )}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
                  {castWorks.slice(0, 12).map((work, idx) => (
                    <PosterCard
                      key={`${work.id}-${idx}`}
                      item={work}
                      onSelect={onSelectMedia}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Recommended For You */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">
            Recommended for You
          </h2>
        </div>

        {recLoading && recommendations.length === 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-6">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-white/[0.06]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {recommendations.map((rec, idx) => (
              <PosterCard
                key={`${rec.id}-${idx}`}
                item={{ ...rec, media_type: mediaTypeFor(rec, entry.mediaType || 'movie') }}
                onSelect={onSelectMedia}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

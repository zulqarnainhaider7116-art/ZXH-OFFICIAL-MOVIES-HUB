import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  Clapperboard,
  Film,
  Globe,
  Play,
  Plus,
  Star,
  UserRound,
  X,
  Youtube,
} from 'lucide-react';
import type {
  ArchiveStreamItem,
  MediaItem,
  PlayerEntry,
  YouTubeVideoItem,
} from '../types/media';
import {
  FALLBACK_CINEMA_BACKDROP,
  FALLBACK_POSTER_URL,
  backdropUrl,
  buildServerList,
  genreNamesOf,
  imgUrl,
  mediaTypeFor,
  scoreOf,
  titleOf,
  yearOf,
} from '../lib/catalogUtils';
import { tmdbFetch } from '../lib/tmdbClient';
import { PosterCard } from './PosterCard';

interface DetailsModalProps {
  item: MediaItem;
  onClose: () => void;
  isSaved: boolean;
  onToggleWatchlist: (item: MediaItem) => void;
  onSelectSimilar: (item: MediaItem) => void;
  onOpenPlayer: (entry: PlayerEntry) => void;
}

export const DetailsModal: React.FC<DetailsModalProps> = ({
  item,
  onClose,
  isSaved,
  onToggleWatchlist,
  onSelectSimilar,
  onOpenPlayer,
}) => {
  const [showTrailer, setShowTrailer] = useState(false);
  const [activeSource, setActiveSource] = useState<'none' | 'youtube' | 'archive'>('none');
  const [youtubeResults, setYoutubeResults] = useState<YouTubeVideoItem[]>([]);
  const [youtubeLoading, setYoutubeLoading] = useState(false);
  const [youtubeError, setYoutubeError] = useState('');
  const [archiveResults, setArchiveResults] = useState<ArchiveStreamItem[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveError, setArchiveError] = useState('');
  const [startingWatch, setStartingWatch] = useState(false);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const title = titleOf(item);
  const originalTitle =
    item.original_title && item.original_title !== title
      ? item.original_title
      : item.original_name && item.original_name !== title
        ? item.original_name
        : '';
  const type = mediaTypeFor(item);
  const trailer =
    item.videos?.results?.find(
      (v) => v.site === 'YouTube' && v.type === 'Trailer' && v.key,
    ) ||
    item.videos?.results?.find(
      (v) => v.site === 'YouTube' && v.type === 'Teaser' && v.key,
    );
  const cast = item.credits?.cast?.slice(0, 10) || [];
  const similar = (item.recommendations?.results || [])
    .filter((x) => x.poster_path || x.poster_url)
    .slice(0, 10);
  const genres = genreNamesOf(item, 4);
  const backdropSrc = backdropUrl(item, 'original') || FALLBACK_CINEMA_BACKDROP;
  const posterSrc = imgUrl(item, 'w500') || FALLBACK_POSTER_URL;

  const handleWatchNow = async () => {
    if (startingWatch) return;
    setStartingWatch(true);
    let imdbId = item.imdb_id || '';
    try {
      const ids = await tmdbFetch<{ imdb_id?: string }>(
        `/${type}/${item.id}/external_ids`,
      );
      imdbId = ids.imdb_id || imdbId;
    } catch {
      // Optional external IDs lookup
    }
    const servers = buildServerList(imdbId);
    const seasons = (item.seasons || [])
      .filter((s) => Number.isInteger(s.season_number) && s.season_number >= 0)
      .map((s) => ({ number: s.season_number, name: s.name }));
    const firstSeason = Number(seasons.find((s) => s.number > 0)?.number || 1);

    onOpenPlayer({
      kind: 'stream',
      source: 'direct-servers',
      serverIndex: 0,
      servers,
      tmdbId: item.id,
      imdbId,
      mediaType: type,
      vertical: Boolean(item.shortTv),
      detail: { ...item, media_type: type },
      season: firstSeason,
      episode: 1,
      seasons,
      title,
      poster: imgUrl(item, 'w780') || FALLBACK_POSTER_URL,
      description: item.overview || '',
    });
    setStartingWatch(false);
  };

  const loadYouTubeSources = async () => {
    setActiveSource('youtube');
    setShowTrailer(false);
    setYoutubeLoading(true);
    setYoutubeError('');
    setYoutubeResults([]);
    try {
      const q = `${title} ${yearOf(item)} full movie OR full episodes`;
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(q)}`);
      const payload = (await res.json().catch(() => ({}))) as {
        results?: YouTubeVideoItem[];
        error?: { message?: string } | string;
      };
      if (!res.ok || payload.error) {
        const msg =
          typeof payload.error === 'string'
            ? payload.error
            : payload.error?.message || 'YouTube search failed.';
        throw new Error(msg);
      }
      const list = Array.isArray(payload.results) ? payload.results : [];
      setYoutubeResults(list);
      if (!list.length) setYoutubeError('No playable YouTube matches were found.');
    } catch (err) {
      setYoutubeError(err instanceof Error ? err.message : 'Unable to search YouTube.');
    } finally {
      setYoutubeLoading(false);
    }
  };

  const loadArchiveSources = async () => {
    setActiveSource('archive');
    setShowTrailer(false);
    setArchiveLoading(true);
    setArchiveError('');
    setArchiveResults([]);
    try {
      const res = await fetch(`/api/archive/search?q=${encodeURIComponent(title)}`);
      const payload = (await res.json().catch(() => ({}))) as {
        results?: ArchiveStreamItem[];
        error?: { message?: string };
      };
      if (!res.ok || payload.error) {
        throw new Error(payload.error?.message || 'Archive search failed.');
      }
      const list = Array.isArray(payload.results) ? payload.results : [];
      setArchiveResults(list);
      if (!list.length) {
        setArchiveError(
          'No verified public-domain or Creative Commons copy was found for this title.',
        );
      }
    } catch (err) {
      setArchiveError(
        err instanceof Error ? err.message : 'Unable to search Internet Archive.',
      );
    } finally {
      setArchiveLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} details`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-0 backdrop-blur-md sm:p-4 lg:p-8"
    >
      <div className="glass-surface-strong relative mx-auto my-0 min-h-screen w-full max-w-5xl overflow-hidden bg-[#0c0e14] shadow-2xl sm:my-4 sm:min-h-0 sm:rounded-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="glass-control absolute top-4 right-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full text-white"
        >
          <X size={20} />
        </button>

        {/* Backdrop & Hero Header */}
        <div className="relative overflow-hidden">
          <img
            src={backdropSrc}
            alt=""
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_CINEMA_BACKDROP;
            }}
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e14] via-[#0c0e14]/75 to-black/35" />

          <div className="relative z-10 flex flex-col gap-6 p-5 pt-16 sm:flex-row sm:items-end sm:p-8 sm:pt-20">
            <img
              src={posterSrc}
              alt={title}
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = FALLBACK_POSTER_URL;
              }}
              className="hidden aspect-[2/3] w-40 shrink-0 rounded-xl border border-white/10 object-cover shadow-2xl sm:block md:w-48"
            />

            <div className="flex-1 space-y-3">
              <div className="text-xs font-semibold tracking-wider text-red-400 uppercase">
                {type === 'tv' ? 'TV Series' : 'Feature Film'}
              </div>

              <h1
                className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                {title}
              </h1>

              {originalTitle && (
                <p className="text-xs font-medium text-zinc-400">
                  Original title: {originalTitle}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-zinc-200 tabular-nums">
                <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
                  <Star size={14} fill="currentColor" />
                  {scoreOf(item)}
                </span>
                <span aria-hidden="true" className="text-zinc-500">
                  ·
                </span>
                <span>{item.release_date || item.first_air_date || '—'}</span>
                <span aria-hidden="true" className="text-zinc-500">
                  ·
                </span>
                <span>
                  {item.runtime
                    ? `${item.runtime} min`
                    : item.number_of_seasons
                      ? `${item.number_of_seasons} Seasons`
                      : 'HD'}
                </span>
                {genres.length > 0 && (
                  <>
                    <span aria-hidden="true" className="text-zinc-500">
                      ·
                    </span>
                    <span className="text-zinc-300">{genres.join(' · ')}</span>
                  </>
                )}
              </div>

              <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
                {item.overview || 'No synopsis available for this title.'}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleWatchNow}
                  disabled={startingWatch}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-red-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Play size={16} fill="currentColor" />
                  <span>{startingWatch ? 'Starting…' : 'Watch Now'}</span>
                </button>

                {trailer && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSource('none');
                      setShowTrailer((v) => !v);
                    }}
                    className="glass-control inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0"
                  >
                    <Clapperboard size={16} />
                    <span>{showTrailer ? 'Hide Trailer' : 'Trailer'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onToggleWatchlist(item)}
                  className="glass-control inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0"
                >
                  {isSaved ? <Check size={16} className="text-emerald-400" /> : <Plus size={16} />}
                  <span>{isSaved ? 'In My List' : 'My List'}</span>
                </button>

                <button
                  type="button"
                  onClick={loadYouTubeSources}
                  className="glass-control inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium text-zinc-200 whitespace-nowrap shrink-0"
                >
                  <Youtube size={15} />
                  <span>YouTube</span>
                </button>

                <button
                  type="button"
                  onClick={loadArchiveSources}
                  className="glass-control inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium text-zinc-200 whitespace-nowrap shrink-0"
                >
                  <Globe size={15} />
                  <span>Free Archive</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Body Sections */}
        <div className="space-y-8 p-5 sm:p-8">
          {showTrailer && trailer && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">Official Trailer</h2>
                <button
                  type="button"
                  onClick={() => setShowTrailer(false)}
                  className="text-xs font-medium text-zinc-400 hover:text-white"
                >
                  Close trailer
                </button>
              </div>
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailer.key)}?autoplay=1&rel=0&modestbranding=1`}
                  title={`${title} trailer`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            </section>
          )}

          {activeSource === 'youtube' && (
            <section className="glass-surface space-y-3 rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    YouTube Streams
                  </h2>
                  <p className="text-xs text-zinc-400">Play embeddable videos inside XURVYNA</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSource('none')}
                  className="text-xs text-zinc-400 hover:text-white"
                >
                  Dismiss
                </button>
              </div>
              {youtubeLoading && <p className="text-sm text-zinc-300">Searching YouTube…</p>}
              {youtubeError && <p className="text-sm text-red-400">{youtubeError}</p>}
              <div className="grid gap-2.5 sm:grid-cols-2">
                {youtubeResults.slice(0, 6).map((video, idx) => (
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
                        youtubeQueue: youtubeResults,
                        youtubeIndex: idx,
                      })
                    }
                    className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-white/[0.03] p-2.5 text-left transition-colors hover:bg-white/[0.08]"
                  >
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      referrerPolicy="no-referrer"
                      className="h-14 w-24 shrink-0 rounded object-cover bg-zinc-900"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-white">{video.title}</div>
                      <div className="mt-1 truncate text-[11px] text-zinc-400">
                        {video.channel} · {video.duration || 'Video'}
                      </div>
                    </div>
                    <Play size={15} className="shrink-0 text-red-400" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {activeSource === 'archive' && (
            <section className="glass-surface space-y-3 rounded-xl p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    Public Domain & Open License Sources
                  </h2>
                  <p className="text-xs text-zinc-400">Verified Internet Archive media files</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSource('none')}
                  className="text-xs text-zinc-400 hover:text-white"
                >
                  Dismiss
                </button>
              </div>
              {archiveLoading && (
                <p className="text-sm text-zinc-300">Searching Internet Archive…</p>
              )}
              {archiveError && <p className="text-sm text-amber-300">{archiveError}</p>}
              <div className="space-y-2">
                {archiveResults.map((src, idx) => (
                  <button
                    key={`${src.id}-${idx}`}
                    type="button"
                    onClick={() =>
                      onOpenPlayer({
                        kind: 'archive',
                        source: 'archive',
                        id: src.id,
                        title: src.title,
                        poster: src.poster,
                        streamUrl: src.url,
                        format: src.format,
                        license: src.license,
                      })
                    }
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-white/[0.07] bg-white/[0.03] px-4 py-3 text-left transition-colors hover:bg-white/[0.08]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">{src.title}</div>
                      <div className="mt-0.5 truncate text-xs text-zinc-400">
                        {src.format} · {src.license}
                      </div>
                    </div>
                    <ChevronRight size={17} className="shrink-0 text-zinc-400" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Cast */}
          {cast.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-white">Cast & Crew</h2>
              <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
                {cast.map((person) => (
                  <div
                    key={person.id}
                    className="w-28 shrink-0 rounded-xl border border-white/[0.06] bg-white/[0.03] p-2.5 text-center"
                  >
                    {person.profile_path ? (
                      <img
                        src={imgUrl(person.profile_path, 'w185')}
                        alt={person.name}
                        referrerPolicy="no-referrer"
                        className="mx-auto h-16 w-16 rounded-full object-cover bg-zinc-800"
                      />
                    ) : (
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-zinc-800 text-zinc-400">
                        <UserRound size={22} />
                      </div>
                    )}
                    <div className="mt-2 truncate text-xs font-semibold text-zinc-100">
                      {person.name}
                    </div>
                    <div className="truncate text-[11px] text-zinc-400">
                      {person.character || person.known_for_department || 'Cast'}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Similar Movies / Series */}
          {similar.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-white">More Like This</h2>
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 md:grid-cols-5">
                {similar.map((rec, idx) => (
                  <PosterCard
                    key={`${rec.id}-${idx}`}
                    item={{ ...rec, media_type: rec.media_type || type }}
                    onSelect={(picked) => onSelectSimilar(picked)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

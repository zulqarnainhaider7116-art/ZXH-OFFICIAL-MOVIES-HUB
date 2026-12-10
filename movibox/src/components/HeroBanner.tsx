import React, { useState } from 'react';
import { Check, Clapperboard, Info, Play, Plus, Star } from 'lucide-react';
import type { MediaItem } from '../types/media';
import {
  FALLBACK_CINEMA_BACKDROP,
  FALLBACK_SERIES_BACKDROP,
  backdropUrl,
  genreNamesOf,
  mediaTypeFor,
  scoreOf,
  titleOf,
  yearOf,
} from '../lib/catalogUtils';

interface HeroBannerProps {
  items: MediaItem[];
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  onWatch: (item: MediaItem) => void;
  onMoreInfo: (item: MediaItem) => void;
  onTrailer: (item: MediaItem) => void;
  isSaved: (id: number) => boolean;
  onToggleWatchlist: (item: MediaItem) => void;
  kicker?: string;
  compact?: boolean;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  items,
  activeIndex,
  onSelectIndex,
  onWatch,
  onMoreInfo,
  onTrailer,
  isSaved,
  onToggleWatchlist,
  kicker = 'Featured Spotlight',
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const item = items[activeIndex] || items[0];

  if (!item) {
    return (
      <section className="relative h-[68vh] min-h-[480px] w-full overflow-hidden bg-zinc-950">
        <img
          src={FALLBACK_CINEMA_BACKDROP}
          alt="XURVYNA Featured Cinema"
          className="h-full w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07080b] via-[#07080b]/60 to-transparent" />
        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-4 pb-12 sm:px-6 lg:px-8">
          <div className="h-4 w-32 animate-pulse rounded bg-white/10" />
          <div className="mt-4 h-12 w-2/3 max-w-lg animate-pulse rounded bg-white/10" />
          <div className="mt-4 h-16 w-full max-w-xl animate-pulse rounded bg-white/10" />
        </div>
      </section>
    );
  }

  const type = mediaTypeFor(item);
  const defaultBackdrop =
    type === 'tv' ? FALLBACK_SERIES_BACKDROP : FALLBACK_CINEMA_BACKDROP;
  const rawBackdrop = backdropUrl(item, 'original');
  const key = `${item.id}-${activeIndex}`;
  const backdropSrc = !rawBackdrop || imgFailed[key] ? defaultBackdrop : rawBackdrop;
  const genres = genreNamesOf(item, 3);
  const saved = isSaved(item.id);
  const runtimeLabel = item.runtime
    ? `${item.runtime} min`
    : item.number_of_seasons
      ? `${item.number_of_seasons} ${item.number_of_seasons === 1 ? 'Season' : 'Seasons'}`
      : type === 'tv'
        ? 'Series'
        : 'Feature Film';

  const heightClass = compact
    ? 'min-h-[420px] sm:min-h-[460px] lg:min-h-[490px]'
    : 'min-h-[540px] sm:min-h-[600px] lg:min-h-[650px]';

  return (
    <section
      aria-label="Featured title"
      className={`relative ${heightClass} w-full overflow-hidden bg-[#07080b]`}
    >
      <img
        key={backdropSrc}
        src={backdropSrc}
        alt={titleOf(item)}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed((prev) => ({ ...prev, [key]: true }))}
        className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700"
      />

      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07080b] via-[#07080b]/75 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07080b] via-[#07080b]/35 to-black/30"
        aria-hidden="true"
      />

      <div className={`relative z-10 mx-auto flex ${heightClass} max-w-[1440px] flex-col justify-end px-4 pt-20 pb-10 sm:px-6 sm:pb-12 lg:px-8 lg:pb-14`}>
        <div className="max-w-2xl space-y-4">
          <p className="text-xs font-semibold tracking-wider text-red-400 uppercase">
            {kicker}
          </p>

          <h1
            className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl"
            style={{ textWrap: 'balance' }}
          >
            {titleOf(item)}
          </h1>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-medium text-zinc-200 tabular-nums">
            <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
              <Star size={14} fill="currentColor" />
              {scoreOf(item)}
            </span>
            <span aria-hidden="true" className="text-zinc-500">
              ·
            </span>
            <span>{yearOf(item) || '2025'}</span>
            <span aria-hidden="true" className="text-zinc-500">
              ·
            </span>
            <span>{runtimeLabel}</span>
            {genres.length > 0 && (
              <>
                <span aria-hidden="true" className="text-zinc-500">
                  ·
                </span>
                <span className="text-zinc-300">{genres.join(' / ')}</span>
              </>
            )}
          </div>

          <p className="line-clamp-3 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            {item.overview ||
              'Stream acclaimed cinema, television, live broadcasts, and curated global collections on XURVYNA.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onWatch(item)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-red-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-950/40 transition-colors hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
            >
              <Play size={17} fill="currentColor" />
              <span>Watch Now</span>
            </button>

            <button
              type="button"
              onClick={() => onMoreInfo(item)}
              className="glass-control inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0"
            >
              <Info size={17} />
              <span>More Info</span>
            </button>

            <button
              type="button"
              onClick={() => onTrailer(item)}
              className="glass-control inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-zinc-100 whitespace-nowrap shrink-0"
            >
              <Clapperboard size={16} />
              <span>Trailer</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleWatchlist(item)}
              aria-label={saved ? 'Remove from My List' : 'Add to My List'}
              className="glass-control inline-flex h-[44px] w-[44px] items-center justify-center rounded-lg text-zinc-100 shrink-0"
            >
              {saved ? <Check size={18} className="text-emerald-400" /> : <Plus size={18} />}
            </button>
          </div>
        </div>

        {items.length > 1 && (
          <div
            className="mt-8 flex items-center gap-2"
            role="tablist"
            aria-label="Featured slides"
          >
            {items.slice(0, 5).map((slide, idx) => (
              <button
                key={`${slide.id}-${idx}`}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`Show featured title ${idx + 1}: ${titleOf(slide)}`}
                onClick={() => onSelectIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === activeIndex
                    ? 'w-8 bg-red-600'
                    : 'w-2.5 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

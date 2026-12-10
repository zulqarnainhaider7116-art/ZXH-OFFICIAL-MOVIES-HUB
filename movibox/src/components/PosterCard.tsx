import React, { useState } from 'react';
import { Film, Play, Star } from 'lucide-react';
import type { MediaItem } from '../types/media';
import {
  FALLBACK_POSTER_URL,
  genreLabelOf,
  imgUrl,
  mediaTypeFor,
  scoreOf,
  titleOf,
  yearOf,
} from '../lib/catalogUtils';

interface PosterCardProps {
  item: MediaItem;
  onSelect: (item: MediaItem) => void;
  rank?: number;
  className?: string;
}

export const PosterCard: React.FC<PosterCardProps> = ({
  item,
  onSelect,
  rank,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const src = imgUrl(item, 'w500') || FALLBACK_POSTER_URL;
  const title = titleOf(item);
  const year = yearOf(item);
  const score = scoreOf(item);
  const typeLabel = mediaTypeFor(item) === 'tv' ? 'Series' : 'Movie';
  const genre = genreLabelOf(item);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={`Open ${title}`}
      className={`group relative flex flex-col text-left focus-visible:outline-2 focus-visible:outline-red-500 rounded-xl ${className}`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-zinc-900 shadow-lg transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:border-white/20">
        {!failed ? (
          <img
            src={src}
            alt={title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-800 via-zinc-900 to-black p-4 text-center">
            <Film size={28} className="mb-2 text-zinc-500" />
            <span className="line-clamp-3 text-xs font-medium text-zinc-300">{title}</span>
          </div>
        )}

        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent opacity-60 transition-opacity duration-200 group-hover:opacity-90"
          aria-hidden="true"
        />

        {typeof rank === 'number' && (
          <span
            className="font-display absolute top-2 left-2 rounded-md border border-white/15 bg-black/75 px-2 py-0.5 text-sm font-extrabold leading-none tracking-tight text-white shadow-lg backdrop-blur-sm tabular-nums"
            aria-hidden="true"
          >
            {rank}
          </span>
        )}

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600/95 text-white shadow-xl">
            <Play size={18} fill="currentColor" className="ml-0.5" />
          </span>
        </div>

        <div className="pointer-events-none absolute right-2.5 bottom-2 left-2.5 flex items-center justify-between text-[11px] font-medium text-zinc-200 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Star size={11} className="text-amber-400" fill="currentColor" />
            {score}
          </span>
          <span className="text-zinc-300">{year || typeLabel}</span>
        </div>
      </div>

      <div className="mt-2.5 px-0.5">
        <div className="truncate text-sm font-semibold text-zinc-100 transition-colors group-hover:text-white">
          {title}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-zinc-400">
          <span>{typeLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{genre}</span>
        </div>
      </div>
    </button>
  );
};

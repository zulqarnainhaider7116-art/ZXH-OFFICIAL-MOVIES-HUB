import React, { useMemo, useState } from 'react';
import { ArrowLeft, Clock3, Heart, Trash2 } from 'lucide-react';
import type { MediaItem } from '../types/media';
import { HeroBanner } from '../components/HeroBanner';
import { MediaShelf } from '../components/MediaShelf';
import { PosterCard } from '../components/PosterCard';

interface CatalogPageProps {
  mode: 'movie' | 'tv' | 'category' | 'country' | 'ranking' | 'list' | 'history';
  title: string;
  subtitle?: string;
  heroItem?: MediaItem | null;
  shelves: Record<string, MediaItem[]>;
  flatItems?: MediaItem[];
  loading: boolean;
  error: string;
  canLoadMore?: boolean;
  onLoadMore?: () => void;
  onSelectItem: (item: MediaItem) => void;
  onWatchItem: (item: MediaItem) => void;
  onTrailerItem: (item: MediaItem) => void;
  isSaved: (id: number) => boolean;
  onToggleWatchlist: (item: MediaItem) => void;
  onViewAll?: (title: string, items: MediaItem[]) => void;
  onBack?: () => void;
  onClearList?: () => void;
}

export const CatalogPage: React.FC<CatalogPageProps> = ({
  mode,
  title,
  subtitle,
  heroItem,
  shelves,
  flatItems,
  loading,
  error,
  canLoadMore,
  onLoadMore,
  onSelectItem,
  onWatchItem,
  onTrailerItem,
  isSaved,
  onToggleWatchlist,
  onViewAll,
  onBack,
  onClearList,
}) => {
  const [genreFilter, setGenreFilter] = useState<string>('all');

  const combinedItems = useMemo(() => {
    if (flatItems && flatItems.length > 0) return flatItems;
    const all = Object.values(shelves).flat();
    const seen = new Set<string>();
    return all.filter((item) => {
      const k = `${item.media_type || mode}:${item.id}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [flatItems, shelves, mode]);

  const filteredGrid = useMemo(() => {
    if (genreFilter === 'all') return combinedItems;
    const gid = Number(genreFilter);
    return combinedItems.filter((item) => (item.genre_ids || []).includes(gid));
  }, [combinedItems, genreFilter]);

  const showHero = (mode === 'movie' || mode === 'tv') && heroItem;

  const quickGenres =
    mode === 'movie'
      ? [
          ['all', 'All Movies'],
          ['28', 'Action'],
          ['35', 'Comedy'],
          ['18', 'Drama'],
          ['27', 'Horror'],
          ['878', 'Sci-Fi'],
          ['10749', 'Romance'],
          ['16', 'Animation'],
        ]
      : mode === 'tv'
        ? [
            ['all', 'All Series'],
            ['18', 'Drama'],
            ['10759', 'Action & Adventure'],
            ['35', 'Comedy'],
            ['10765', 'Sci-Fi & Fantasy'],
            ['80', 'Crime'],
            ['16', 'Animation'],
          ]
        : [];

  return (
    <div className="pb-14">
      {showHero && heroItem && (
        <HeroBanner
          items={[heroItem]}
          activeIndex={0}
          onSelectIndex={() => {}}
          onWatch={onWatchItem}
          onMoreInfo={onSelectItem}
          onTrailer={onTrailerItem}
          isSaved={isSaved}
          onToggleWatchlist={onToggleWatchlist}
          kicker={mode === 'movie' ? 'Featured Movie' : 'Featured Series'}
          compact
        />
      )}

      <div className="mx-auto max-w-[1440px] space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.07] pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-red-400 uppercase">
              {mode === 'list' && <Heart size={13} />}
              {mode === 'history' && <Clock3 size={13} />}
              <span>ZXH Official Catalog</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {title}
            </h1>
            {subtitle && <p className="text-sm text-zinc-400">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-2.5">
            {onClearList && combinedItems.length > 0 && (
              <button
                type="button"
                onClick={onClearList}
                className="glass-control inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium text-zinc-300 hover:text-white"
              >
                <Trash2 size={14} />
                <span>Clear all</span>
              </button>
            )}
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="glass-control inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white"
              >
                <ArrowLeft size={15} />
                <span>Back</span>
              </button>
            )}
          </div>
        </div>

        {quickGenres.length > 0 && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {quickGenres.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setGenreFilter(id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  genreFilter === id
                    ? 'bg-red-600 text-white'
                    : 'bg-white/[0.05] text-zinc-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div role="alert" className="glass-surface rounded-xl border-red-500/30 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {loading && combinedItems.length === 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-white/[0.06]" />
            ))}
          </div>
        ) : genreFilter !== 'all' || mode === 'ranking' || mode === 'list' || mode === 'history' ? (
          filteredGrid.length > 0 ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {filteredGrid.map((item, idx) => (
                  <PosterCard
                    key={`${item.media_type || mode}-${item.id}-${idx}`}
                    item={item}
                    onSelect={onSelectItem}
                    rank={mode === 'ranking' ? idx + 1 : undefined}
                  />
                ))}
              </div>
              {canLoadMore && onLoadMore && (
                <div className="flex justify-center pt-4">
                  <button
                    type="button"
                    onClick={onLoadMore}
                    disabled={loading}
                    className="glass-control rounded-lg px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {loading ? 'Loading more…' : 'Load More Titles'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="glass-surface rounded-2xl p-10 text-center">
              <p className="text-base font-semibold text-zinc-200">Nothing here yet</p>
              <p className="mt-1 text-sm text-zinc-400">
                Explore movies and series to populate this space.
              </p>
            </div>
          )
        ) : (
          <div className="space-y-10">
            {Object.entries(shelves).map(([shelfTitle, items]) => (
              <MediaShelf
                key={shelfTitle}
                title={shelfTitle}
                items={items}
                onSelect={onSelectItem}
                onViewAll={onViewAll}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

import React from 'react';
import type { MediaItem } from '../types/media';
import { HeroBanner } from '../components/HeroBanner';
import { MediaShelf } from '../components/MediaShelf';

interface HomePageProps {
  heroItems: MediaItem[];
  heroIndex: number;
  setHeroIndex: (idx: number) => void;
  shelves: Record<string, MediaItem[]>;
  loading: boolean;
  error: string;
  onSelectItem: (item: MediaItem) => void;
  onWatchItem: (item: MediaItem) => void;
  onTrailerItem: (item: MediaItem) => void;
  isSaved: (id: number) => boolean;
  onToggleWatchlist: (item: MediaItem) => void;
  onViewAll: (title: string, items: MediaItem[]) => void;
  onRetry: () => void;
}

const SHELF_ORDER = [
  'Trending Now',
  'Popular Movies',
  'Top Rated',
  'Recently Added',
  'Featured Movies',
  'Popular TV Series',
  'Action & Adventure',
  'Comedy',
  'Horror',
  'Romance',
  'Animation',
  'Recommended for You',
  'Hindi Movies',
  'Korean Series',
  'Turkish Series',
];

export const HomePage: React.FC<HomePageProps> = ({
  heroItems,
  heroIndex,
  setHeroIndex,
  shelves,
  loading,
  error,
  onSelectItem,
  onWatchItem,
  onTrailerItem,
  isSaved,
  onToggleWatchlist,
  onViewAll,
  onRetry,
}) => {
  const orderedEntries = [
    ...SHELF_ORDER.filter((title) => (shelves[title] || []).length > 0).map(
      (title) => [title, shelves[title]] as const,
    ),
    ...Object.entries(shelves).filter(
      ([title, list]) => !SHELF_ORDER.includes(title) && list.length > 0,
    ),
  ];

  return (
    <div className="pb-12">
      <HeroBanner
        items={heroItems}
        activeIndex={heroIndex}
        onSelectIndex={setHeroIndex}
        onWatch={onWatchItem}
        onMoreInfo={onSelectItem}
        onTrailer={onTrailerItem}
        isSaved={isSaved}
        onToggleWatchlist={onToggleWatchlist}
      />

      <div className="mx-auto max-w-[1440px] space-y-10 px-4 pt-8 sm:px-6 lg:px-8">
        {error && (
          <div
            role="alert"
            className="glass-surface flex flex-wrap items-center justify-between gap-4 rounded-xl border-red-500/30 p-4 text-sm text-red-300"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500"
            >
              Retry
            </button>
          </div>
        )}

        {loading && orderedEntries.length === 0 ? (
          <div className="space-y-8" aria-label="Loading shelves">
            {[0, 1, 2].map((row) => (
              <div key={row} className="space-y-3">
                <div className="h-6 w-48 animate-pulse rounded bg-white/10" />
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-6">
                  {[0, 1, 2, 3, 4, 5].map((col) => (
                    <div
                      key={col}
                      className="aspect-[2/3] animate-pulse rounded-xl bg-white/[0.06]"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          orderedEntries.map(([title, list]) => (
            <MediaShelf
              key={title}
              title={title}
              items={list}
              onSelect={onSelectItem}
              onViewAll={onViewAll}
              numbered={title === 'Trending Now' || title === 'Top Rated'}
            />
          ))
        )}
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Flame,
  Play,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  MediaItem,
  PlayerEntry,
  ShortDramaItem,
  YouTubeVideoItem,
} from '../types/media';
import {
  GENRE_LABELS,
  filterAndSortSearchResults,
  titleOf,
} from '../lib/catalogUtils';
import { PosterCard } from '../components/PosterCard';

interface SearchPageProps {
  searchInput: string;
  setSearchInput: (val: string) => void;
  activeQuery: string;
  onSubmitSearch: (e?: React.FormEvent, value?: string) => void;
  onClearSearch: () => void;
  recentSearches: string[];
  onClearRecent: () => void;
  results: MediaItem[];
  loading: boolean;
  error: string;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  shortDramaResults: ShortDramaItem[];
  shortDramaLoading: boolean;
  youtubeResults: YouTubeVideoItem[];
  youtubeMusicResults: YouTubeVideoItem[];
  youtubeClipResults: YouTubeVideoItem[];
  youtubeLoading: boolean;
  youtubeError: string;
  browseTrendingMovies: MediaItem[];
  browseTrendingSeries: MediaItem[];
  exploreMusic: YouTubeVideoItem[];
  exploreSportsClips: YouTubeVideoItem[];
  exploreLoading: boolean;
  onSelectMedia: (item: MediaItem) => void;
  onOpenPlayer: (entry: PlayerEntry) => void;
  onOpenShortDrama: () => void;
  onOpenShortDramaCollection: (items: ShortDramaItem[]) => void;
}

const TRENDING_SEARCH_TERMS = [
  'Inception',
  'Breaking Bad',
  'Korean Drama',
  'Anime',
  'Action Movies',
  'Interstellar',
  'Hindi Movies',
  'Sci-Fi',
];

export const SearchPage: React.FC<SearchPageProps> = ({
  searchInput,
  setSearchInput,
  activeQuery,
  onSubmitSearch,
  onClearSearch,
  recentSearches,
  onClearRecent,
  results,
  loading,
  error,
  hasMore,
  loadingMore,
  onLoadMore,
  shortDramaResults,
  shortDramaLoading,
  youtubeResults,
  youtubeMusicResults,
  youtubeClipResults,
  youtubeLoading,
  youtubeError,
  browseTrendingMovies,
  browseTrendingSeries,
  exploreMusic,
  exploreSportsClips,
  exploreLoading,
  onSelectMedia,
  onOpenPlayer,
  onOpenShortDrama,
  onOpenShortDramaCollection,
}) => {
  const [mediaTypeFilter, setMediaTypeFilter] = useState<'all' | 'movie' | 'tv'>('all');
  const [genreFilter, setGenreFilter] = useState<string>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [ratingFilter, setRatingFilter] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'relevance' | 'popularity' | 'rating' | 'newest'>(
    'relevance',
  );
  const [exploreTab, setExploreTab] = useState<
    'movies' | 'series' | 'shortdrama' | 'music' | 'sports'
  >('movies');

  useEffect(() => {
    setMediaTypeFilter('all');
    setGenreFilter('all');
    setYearFilter('all');
    setRatingFilter(0);
    setSortBy('relevance');
  }, [activeQuery]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (!trimmed) {
      if (activeQuery) onClearSearch();
      return;
    }
    if (trimmed.length < 2 || trimmed === activeQuery) return;
    const timer = window.setTimeout(() => {
      onSubmitSearch(undefined, trimmed);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, activeQuery, onSubmitSearch, onClearSearch]);

  const suggestions = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    if (!q || q === activeQuery.toLowerCase()) return [];
    const pool = [
      ...recentSearches,
      ...TRENDING_SEARCH_TERMS,
      ...browseTrendingMovies.map(titleOf),
      ...browseTrendingSeries.map(titleOf),
    ];
    const unique = Array.from(new Set(pool));
    return unique
      .filter((term) => term.toLowerCase().includes(q) && term.toLowerCase() !== q)
      .slice(0, 5);
  }, [searchInput, activeQuery, recentSearches, browseTrendingMovies, browseTrendingSeries]);

  const filteredResults = useMemo(
    () =>
      filterAndSortSearchResults(results, {
        mediaType: mediaTypeFilter,
        genreId: genreFilter,
        year: yearFilter,
        minRating: ratingFilter,
        sortBy,
      }),
    [results, mediaTypeFilter, genreFilter, yearFilter, ratingFilter, sortBy],
  );

  const genreOptions = useMemo(() => {
    const ids = new Set<number>();
    for (const item of results) {
      for (const id of item.genre_ids || []) {
        if (GENRE_LABELS[id]) ids.add(id);
      }
    }
    return Array.from(ids).map((id) => [String(id), GENRE_LABELS[id]] as const);
  }, [results]);

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      {/* Large Responsive Search Bar */}
      <section aria-label="Search catalog" className="space-y-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Search & Discover
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Find movies, series, short dramas, regional collections, or music videos across XURVYNA.
          </p>
        </div>

        <form
          role="search"
          onSubmit={(e) => onSubmitSearch(e)}
          className="glass-surface-strong relative flex w-full items-center gap-2 rounded-xl p-1.5 shadow-lg focus-within:border-red-500/60"
        >
          <Search size={19} className="ml-3 shrink-0 text-zinc-400" />
          <label htmlFor="xurvyna-search-input" className="sr-only">
            Search movies, series, genres, or actors
          </label>
          <input
            id="xurvyna-search-input"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search titles, genres (Action, Anime, K-Drama)…"
            className="h-11 min-w-0 flex-1 bg-transparent px-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none sm:text-base"
          />
          {searchInput && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label="Clear search"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X size={16} />
            </button>
          )}
          <button
            type="submit"
            className="h-11 shrink-0 rounded-lg bg-red-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-500"
          >
            Search
          </button>
        </form>

        {suggestions.length > 0 && (
          <div className="glass-surface flex flex-wrap items-center gap-2 rounded-xl px-4 py-2.5 text-xs">
            <span className="font-medium text-zinc-400">Suggestions:</span>
            {suggestions.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setSearchInput(term);
                  onSubmitSearch(undefined, term);
                }}
                className="rounded-md bg-white/[0.06] px-2.5 py-1 font-medium text-zinc-200 transition-colors hover:bg-white/15 hover:text-white"
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Landing View (Before Search Query) */}
      {!activeQuery ? (
        <div className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="glass-surface space-y-3 rounded-2xl p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Flame size={16} className="text-red-500" />
                <h2>Trending Searches</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {TRENDING_SEARCH_TERMS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setSearchInput(term);
                      onSubmitSearch(undefined, term);
                    }}
                    className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </section>

            <section className="glass-surface space-y-3 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Clock size={16} className="text-zinc-400" />
                  <h2>Recent Searches</h2>
                </div>
                {recentSearches.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearRecent}
                    className="text-xs font-medium text-zinc-400 hover:text-white"
                  >
                    Clear history
                  </button>
                )}
              </div>
              {recentSearches.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setSearchInput(term);
                        onSubmitSearch(undefined, term);
                      }}
                      className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-400">
                  Your recent searches will appear here for quick replay.
                </p>
              )}
            </section>
          </div>

          {/* Hamyra-Inspired Discovery Tabs */}
          <section className="space-y-4">
            <div
              role="tablist"
              aria-label="Browse discovery"
              className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-white/[0.08] pb-3"
            >
              {(
                [
                  ['movies', 'Top Movies'],
                  ['series', 'Top Series'],
                  ['shortdrama', 'Short Drama'],
                  ['music', 'Music Videos'],
                  ['sports', 'Sports & Combat'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={exploreTab === key}
                  onClick={() => setExploreTab(key)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                    exploreTab === key
                      ? 'bg-red-600 text-white'
                      : 'bg-white/[0.05] text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {exploreTab === 'shortdrama' ? (
              <button
                type="button"
                onClick={onOpenShortDrama}
                className="glass-surface flex w-full items-center justify-between gap-4 rounded-2xl p-5 text-left transition-colors hover:border-white/20"
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-600/20 text-red-400">
                    <Sparkles size={22} />
                  </span>
                  <div>
                    <div className="font-display text-base font-bold text-white">
                      Explore Short Drama Hub
                    </div>
                    <div className="text-xs text-zinc-400">
                      Browse ShortMax episodes, trending vertical dramas, and instant search
                    </div>
                  </div>
                </div>
                <ChevronRight size={20} className="text-zinc-400" />
              </button>
            ) : exploreTab === 'movies' || exploreTab === 'series' ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {(exploreTab === 'movies' ? browseTrendingMovies : browseTrendingSeries)
                  .slice(0, 10)
                  .map((item, idx) => (
                    <PosterCard
                      key={`${item.id}-${idx}`}
                      item={item}
                      rank={idx + 1}
                      onSelect={onSelectMedia}
                    />
                  ))}
              </div>
            ) : (
              <div className="space-y-3">
                {exploreLoading && (
                  <p className="text-sm text-zinc-400">Loading curated video feed…</p>
                )}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {(exploreTab === 'music' ? exploreMusic : exploreSportsClips)
                    .slice(0, 9)
                    .map((video, idx, arr) => (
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
                            youtubeQueue: arr,
                            youtubeIndex: idx,
                          })
                        }
                        className="glass-surface flex items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:border-white/20"
                      >
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          referrerPolicy="no-referrer"
                          className="h-16 w-28 shrink-0 rounded-lg object-cover bg-zinc-900"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="line-clamp-2 text-xs font-semibold text-white">
                            {video.title}
                          </div>
                          <div className="mt-1 truncate text-[11px] text-zinc-400">
                            {video.channel} · {video.duration || 'Video'}
                          </div>
                        </div>
                        <Play size={15} className="shrink-0 text-red-400" />
                      </button>
                    ))}
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Search Results View */
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="glass-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', 'All'],
                  ['movie', 'Movies'],
                  ['tv', 'TV Series'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setMediaTypeFilter(val)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    mediaTypeFilter === val
                      ? 'bg-red-600 text-white'
                      : 'bg-white/[0.05] text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SlidersHorizontal size={15} className="hidden text-zinc-400 sm:block" />

              {genreOptions.length > 0 && (
                <select
                  aria-label="Filter by genre"
                  value={genreFilter}
                  onChange={(e) => setGenreFilter(e.target.value)}
                  className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-red-500 focus:outline-none"
                >
                  <option value="all">All Genres</option>
                  {genreOptions.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="Filter by release era"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-red-500 focus:outline-none"
              >
                <option value="all">Any Year</option>
                <option value="2020s">2020s</option>
                <option value="2010s">2010s</option>
                <option value="classic">Pre-2010</option>
              </select>

              <select
                aria-label="Minimum rating"
                value={ratingFilter}
                onChange={(e) => setRatingFilter(Number(e.target.value))}
                className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-red-500 focus:outline-none"
              >
                <option value={0}>Any Rating</option>
                <option value={7}>7.0+ ★</option>
                <option value={8}>8.0+ ★</option>
              </select>

              <select
                aria-label="Sort results"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'relevance' | 'popularity' | 'rating' | 'newest',
                  )
                }
                className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-red-500 focus:outline-none"
              >
                <option value="relevance">Sort: Relevance</option>
                <option value="popularity">Sort: Popularity</option>
                <option value="rating">Sort: Highest Rated</option>
                <option value="newest">Sort: Newest</option>
              </select>
            </div>
          </div>

          {!shortDramaLoading && shortDramaResults.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenShortDramaCollection(shortDramaResults)}
              className="glass-surface flex w-full items-center justify-between gap-4 rounded-xl p-4 text-left transition-colors hover:border-white/20"
            >
              <div className="flex items-center gap-3">
                {shortDramaResults[0]?.poster && (
                  <img
                    src={shortDramaResults[0].poster}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-14 w-10 rounded object-cover"
                  />
                )}
                <div>
                  <div className="text-sm font-bold text-white">
                    Short Drama Matches ({shortDramaResults.length})
                  </div>
                  <div className="text-xs text-zinc-400">
                    Open matching ShortMax vertical dramas
                  </div>
                </div>
              </div>
              <ChevronRight size={18} className="text-zinc-400" />
            </button>
          )}

          {loading && results.length === 0 ? (
            <div
              aria-label="Searching catalog"
              className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            >
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-white/[0.06]" />
              ))}
            </div>
          ) : error ? (
            <div role="alert" className="glass-surface rounded-xl border-red-500/30 p-5 text-sm text-red-300">
              {error}
            </div>
          ) : filteredResults.length > 0 ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between text-xs text-zinc-400 tabular-nums">
                <span>
                  Showing {filteredResults.length} results for “{activeQuery}”
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {filteredResults.map((item, idx) => (
                  <PosterCard
                    key={`${item.media_type || 'm'}-${item.id}-${idx}`}
                    item={item}
                    onSelect={onSelectMedia}
                  />
                ))}
              </div>
              {hasMore && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={onLoadMore}
                    disabled={loadingMore}
                    className="glass-control rounded-lg px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {loadingMore ? 'Loading more…' : 'Load More Results'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="glass-surface rounded-2xl p-10 text-center">
              <p className="text-base font-semibold text-zinc-200">
                No movie or series matches for “{activeQuery}”
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                Try adjusting your filters or searching a different keyword.
              </p>
            </div>
          )}

          {/* YouTube Video Matches */}
          {(youtubeLoading || youtubeResults.length > 0 || youtubeMusicResults.length > 0 || youtubeClipResults.length > 0) && (
            <section className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  Related Videos & Trailers
                </h2>
                {youtubeError && <span className="text-xs text-zinc-400">{youtubeError}</span>}
              </div>
              {youtubeLoading && !youtubeResults.length ? (
                <p className="text-sm text-zinc-400">Loading video results…</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {[...youtubeResults, ...youtubeClipResults, ...youtubeMusicResults]
                    .slice(0, 9)
                    .map((video, idx, arr) => (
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
                            youtubeQueue: arr,
                            youtubeIndex: idx,
                          })
                        }
                        className="glass-surface flex items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:border-white/20"
                      >
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          referrerPolicy="no-referrer"
                          className="h-16 w-28 shrink-0 rounded-lg object-cover bg-zinc-900"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="line-clamp-2 text-xs font-semibold text-white">
                            {video.title}
                          </div>
                          <div className="mt-1 truncate text-[11px] text-zinc-400">
                            {video.channel} · {video.duration || 'Video'}
                          </div>
                        </div>
                        <Play size={15} className="shrink-0 text-red-400" />
                      </button>
                    ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
};

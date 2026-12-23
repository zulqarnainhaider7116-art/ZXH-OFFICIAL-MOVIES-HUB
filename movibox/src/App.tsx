"use client";
import "./index.css";
import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AppPage,
  MediaItem,
  PlayerEntry,
  ShortDramaItem,
  YouTubeVideoItem,
} from './types/media';
import {
  buildServerList,
  dedupeMediaItems,
  imgUrl,
  isAdultContent,
  mediaTypeFor,
  parseSearchIntent,
  titleOf,
} from './lib/catalogUtils';
import { subscribeFallbackStatus, tmdbFetch } from './lib/tmdbClient';
import { CATEGORY_ITEMS, COUNTRY_OPTIONS, Navbar } from './components/Navbar';
import { type ContentMode } from './components/ContentModeControl';
import { Footer } from './components/Footer';
import { DetailsModal } from './components/DetailsModal';
import { TrailerModal } from './components/TrailerModal';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { SearchPage } from './pages/SearchPage';
import { DownloadsPage } from './pages/DownloadsPage';
import { PlayerPage } from './pages/PlayerPage';
import { ShortDramaPage } from './pages/ShortDramaPage';

const LiveTVPage = React.lazy(() =>
  import('./pages/LiveTVPage').then((m) => ({ default: m.LiveTVPage })),
);
const SportsPage = React.lazy(() =>
  import('./pages/SportsPage').then((m) => ({ default: m.SportsPage })),
);

type TmdbListResponse = { results?: MediaItem[]; total_pages?: number };

const PATH_TO_PAGE: Record<string, AppPage> = {
  '/': 'home',
  '/movies': 'movie',
  '/series': 'tv',
  '/live-tv': 'live',
  '/sports': 'sports',
  '/search': 'search',
  '/downloads': 'downloads',
  '/short-drama': 'shortdrama',
  '/my-list': 'list',
  '/history': 'history',
};

const PAGE_TO_PATH: Partial<Record<AppPage, string>> = {
  home: '/',
  movie: '/movies',
  tv: '/series',
  live: '/live-tv',
  sports: '/sports',
  search: '/search',
  downloads: '/downloads',
  shortdrama: '/short-drama',
  list: '/my-list',
  history: '/history',
};

const HASH_TO_PAGE: Record<string, AppPage> = {
  home: 'home',
  movies: 'movie',
  movie: 'movie',
  series: 'tv',
  tv: 'tv',
  live: 'live',
  'live-tv': 'live',
  sports: 'sports',
  search: 'search',
  downloads: 'downloads',
  shortdrama: 'shortdrama',
  'short-drama': 'shortdrama',
  list: 'list',
  'my-list': 'list',
  history: 'history',
};

function resolveHashPage(): AppPage | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash.replace(/^#/, '').toLowerCase();
  return HASH_TO_PAGE[hash] || null;
}

function resolveInitialPage(): AppPage {
  if (typeof window === 'undefined') return 'home';
  const hashMatch = resolveHashPage();
  if (hashMatch) return hashMatch;
  const pathMatch = PATH_TO_PAGE[window.location.pathname.toLowerCase()];
  if (pathMatch) return pathMatch;
  return 'home';
}

export default function App() {
  const [page, setPage] = useState<AppPage>(resolveInitialPage);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [fallbackBannerDismissed, setFallbackBannerDismissed] = useState(false);
  const [shortDramaEnabled, setShortDramaEnabled] = useState<boolean | null>(null);
  // Family Mode is the safe default on every fresh app session.
  const [contentMode, setContentMode] = useState<ContentMode>('family');

  // Home & Discovery State
  const [heroItems, setHeroItems] = useState<MediaItem[]>([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [movieHero, setMovieHero] = useState<MediaItem | null>(null);
  const [seriesHero, setSeriesHero] = useState<MediaItem | null>(null);
  const [shelves, setShelves] = useState<Record<string, MediaItem[]>>({});
  const [homeLoading, setHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState('');

  // Modal & Player State
  const [selectedDetail, setSelectedDetail] = useState<MediaItem | null>(null);
  const [trailerModal, setTrailerModal] = useState<{ videoId: string; title: string } | null>(
    null,
  );
  const [playerEntry, setPlayerEntry] = useState<PlayerEntry | null>(null);
  const [playerBackPage, setPlayerBackPage] = useState<AppPage>('home');
  const [actionError, setActionError] = useState('');

  // Category / Country / All Ranking State
  const [activeCategory, setActiveCategory] = useState('');
  const [categoryLabel, setCategoryLabel] = useState('Collection');
  const [categoryShelves, setCategoryShelves] = useState<Record<string, MediaItem[]>>({});
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [categoryError, setCategoryError] = useState('');

  const filterAdultItems = useCallback((items: MediaItem[]) =>
    contentMode === 'family' ? items.filter((item) => !isAdultContent(item)) : items,
  [contentMode]);
  const visibleShelves = useMemo(() => Object.fromEntries(
    Object.entries(shelves).map(([name, items]) => [name, filterAdultItems(items)]),
  ), [shelves, filterAdultItems]);
  const changeContentMode = useCallback((nextMode: ContentMode) => {
    setContentMode(nextMode);
    if (nextMode === 'family') {
      setSelectedDetail(null);
      setTrailerModal(null);
      setCategoryShelves((current) => Object.fromEntries(Object.entries(current).map(([name, items]) => [name, items.filter((item) => !isAdultContent(item))])));
      if (isAdultContent(playerEntry?.detail)) {
        setPlayerEntry(null);
        setPage('home');
      }
      if (activeCategory === 'adult') {
        setActiveCategory('');
        setPage('home');
      }
    }
  }, [activeCategory, playerEntry]);

  const [countryCode, setCountryCode] = useState('PK');
  const [countryShelves, setCountryShelves] = useState<Record<string, MediaItem[]>>({});
  const [countryLoading, setCountryLoading] = useState(false);
  const [countryError, setCountryError] = useState('');

  const [allCollection, setAllCollection] = useState<{
    title: string;
    items: MediaItem[];
    loading: boolean;
    error: string;
    page: number;
    totalPages: number;
    path: string;
    params: Record<string, string>;
  }>({
    title: '',
    items: [],
    loading: false,
    error: '',
    page: 0,
    totalPages: 1,
    path: '',
    params: {},
  });

  // Search State
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MediaItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchPage, setSearchPage] = useState(1);
  const [searchTotalPages, setSearchTotalPages] = useState(1);
  const [searchMoreLoading, setSearchMoreLoading] = useState(false);
  const [shortDramaSearchResults, setShortDramaSearchResults] = useState<ShortDramaItem[]>([]);
  const [shortDramaSearchLoading, setShortDramaSearchLoading] = useState(false);
  const [shortDramaCollection, setShortDramaCollection] = useState<ShortDramaItem[]>([]);
  const [youtubeSearchResults, setYoutubeSearchResults] = useState<YouTubeVideoItem[]>([]);
  const [youtubeMusicResults, setYoutubeMusicResults] = useState<YouTubeVideoItem[]>([]);
  const [youtubeClipResults, setYoutubeClipResults] = useState<YouTubeVideoItem[]>([]);
  const [youtubeSearchLoading, setYoutubeSearchLoading] = useState(false);
  const [youtubeSearchError, setYoutubeSearchError] = useState('');
  const [exploreMusic, setExploreMusic] = useState<YouTubeVideoItem[]>([]);
  const [exploreSports, setExploreSports] = useState<YouTubeVideoItem[]>([]);
  const [exploreLoading, setExploreLoading] = useState(false);

  // Persisted Lists
  const [watchlist, setWatchlist] = useState<MediaItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('zxh-watchlist') || '[]');
    } catch {
      return [];
    }
  });
  const [history, setHistory] = useState<MediaItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('zxh-history') || '[]');
    } catch {
      return [];
    }
  });
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('zxh-recent-searches') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => subscribeFallbackStatus(setFallbackActive), []);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { shortDramaConfigured?: boolean } | null) => {
        if (typeof d?.shortDramaConfigured === 'boolean') {
          setShortDramaEnabled(d.shortDramaConfigured);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const isSaved = useCallback(
    (id: number) => watchlist.some((item) => item.id === id),
    [watchlist],
  );

  const toggleWatchlist = useCallback(
    (item: MediaItem) => {
      const next = watchlist.some((x) => x.id === item.id)
        ? watchlist.filter((x) => x.id !== item.id)
        : [item, ...watchlist];
      setWatchlist(next);
      try {
        localStorage.setItem('zxh-watchlist', JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
    },
    [watchlist],
  );

  const addHistory = useCallback(
    (item: MediaItem) => {
      const next = [item, ...history.filter((x) => x.id !== item.id)].slice(0, 36);
      setHistory(next);
      try {
        localStorage.setItem('zxh-history', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    },
    [history],
  );

  const navigateTo = useCallback(
    (nextPage: AppPage) => {
      const url = PAGE_TO_PATH[nextPage] || `/#${nextPage}`;
      window.history.pushState({ zxhPage: nextPage }, '', url);
      setPage(nextPage);
      setDrawerOpen(false);
      setSelectedDetail(null);
      if (nextPage !== 'player') setPlayerEntry(null);
      if (nextPage !== 'category') setActiveCategory('');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [],
  );

  useEffect(() => {
    if (!window.history.state?.zxhPage) {
      window.history.replaceState({ zxhPage: page }, '', window.location.pathname + window.location.search);
    }
    const onPop = (event: PopStateEvent) => {
      const target =
        resolveHashPage() ||
        (event.state?.zxhPage as AppPage) ||
        PATH_TO_PAGE[window.location.pathname.toLowerCase()] ||
        'home';
      setPage(target);
      if (target !== 'player') setPlayerEntry(null);
      setSelectedDetail(null);
      setDrawerOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    const onHash = () => {
      const hashTarget = resolveHashPage();
      if (!hashTarget) return;
      setPage(hashTarget);
      if (hashTarget !== 'player') setPlayerEntry(null);
      setSelectedDetail(null);
      setDrawerOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  // Load Homepage & Core Discovery Shelves
  const loadHomeCatalog = useCallback(async () => {
    setHomeLoading(true);
    setHomeError('');
    try {
      const [
        trendingAll,
        popularMovies,
        topMovies,
        nowPlaying,
        trendingMovies,
        popularTV,
        onTheAir,
        trendingTV,
      ] = await Promise.all([
        tmdbFetch<TmdbListResponse>('/trending/all/week'),
        tmdbFetch<TmdbListResponse>('/movie/popular', { region: 'US' }),
        tmdbFetch<TmdbListResponse>('/movie/top_rated', { region: 'US' }),
        tmdbFetch<TmdbListResponse>('/movie/now_playing', { region: 'US' }),
        tmdbFetch<TmdbListResponse>('/trending/movie/week'),
        tmdbFetch<TmdbListResponse>('/tv/popular'),
        tmdbFetch<TmdbListResponse>('/tv/on_the_air'),
        tmdbFetch<TmdbListResponse>('/trending/tv/week'),
      ]);

      const genreSettled = await Promise.allSettled([
        tmdbFetch<TmdbListResponse>('/discover/movie', {
          with_genres: '28,12',
          sort_by: 'popularity.desc',
        }),
        tmdbFetch<TmdbListResponse>('/discover/movie', {
          with_genres: '35',
          sort_by: 'popularity.desc',
        }),
        tmdbFetch<TmdbListResponse>('/discover/movie', {
          with_genres: '27',
          sort_by: 'popularity.desc',
        }),
        tmdbFetch<TmdbListResponse>('/discover/movie', {
          with_genres: '10749',
          sort_by: 'popularity.desc',
        }),
        tmdbFetch<TmdbListResponse>('/discover/movie', {
          with_genres: '16',
          sort_by: 'popularity.desc',
        }),
        tmdbFetch<TmdbListResponse>('/tv/top_rated'),
        tmdbFetch<TmdbListResponse>('/discover/movie', {
          with_original_language: 'hi',
          region: 'IN',
          sort_by: 'popularity.desc',
        }),
        tmdbFetch<TmdbListResponse>('/discover/tv', {
          with_original_language: 'ko',
          sort_by: 'popularity.desc',
        }),
        tmdbFetch<TmdbListResponse>('/discover/tv', {
          with_original_language: 'tr',
          sort_by: 'popularity.desc',
        }),
      ]);

      const [
        actionRes,
        comedyRes,
        horrorRes,
        romanceRes,
        animationRes,
        topTvRes,
        hindiRes,
        koreanRes,
        turkishRes,
      ] = genreSettled.map((r) => (r.status === 'fulfilled' ? r.value : { results: [] }));

      const clean = (res: TmdbListResponse, fallbackType: 'movie' | 'tv' = 'movie') =>
        dedupeMediaItems(
          (res.results || [])
            .filter((x) => x.poster_path || x.poster_url)
            .map((x) => ({ ...x, media_type: mediaTypeFor(x, fallbackType) })),
        );

      const trendingList = clean(trendingAll);
      const moviesList = clean(popularMovies, 'movie');
      const tvList = clean(popularTV, 'tv');
      const featuredMovies = clean(trendingMovies, 'movie');
      const recentlyAdded = dedupeMediaItems([
        ...clean(nowPlaying, 'movie'),
        ...clean(onTheAir, 'tv'),
      ]);
      const recommendedMix = dedupeMediaItems([
        ...clean(topTvRes, 'tv').slice(0, 8),
        ...clean(trendingTV, 'tv').slice(0, 8),
        ...clean(topMovies, 'movie').slice(0, 6),
      ]);

      setHeroItems(trendingList.slice(0, 5));
      setHeroIndex(0);
      setMovieHero(
        featuredMovies.find((x) => x.backdrop_path) || moviesList[0] || trendingList[0] || null,
      );
      setSeriesHero(
        clean(trendingTV, 'tv').find((x) => x.backdrop_path) || tvList[0] || null,
      );

      setShelves({
        'Trending Now': trendingList,
        'Popular Movies': moviesList,
        'Top Rated': clean(topMovies, 'movie'),
        'Recently Added': recentlyAdded,
        'Featured Movies': featuredMovies,
        'Popular TV Series': tvList,
        'Action & Adventure': clean(actionRes, 'movie'),
        Comedy: clean(comedyRes, 'movie'),
        Horror: clean(horrorRes, 'movie'),
        Romance: clean(romanceRes, 'movie'),
        Animation: clean(animationRes, 'movie'),
        'Recommended for You': recommendedMix,
        'Hindi Movies': clean(hindiRes, 'movie'),
        'Korean Series': clean(koreanRes, 'tv'),
        'Turkish Series': clean(turkishRes, 'tv'),
      });
    } catch (err) {
      setHomeError(err instanceof Error ? err.message : 'Unable to load catalog.');
    } finally {
      setHomeLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomeCatalog();
  }, [loadHomeCatalog]);

  // Rotate Hero Slides every 7s on Home
  useEffect(() => {
    if (page !== 'home' || heroItems.length < 2 || selectedDetail || trailerModal) return;
    const timer = window.setInterval(() => {
      setHeroIndex((idx) => (idx + 1) % Math.min(5, heroItems.length));
    }, 7000);
    return () => window.clearInterval(timer);
  }, [page, heroItems.length, selectedDetail, trailerModal]);

  // Load Explore Feed on Search Page when no active query
  useEffect(() => {
    if (page !== 'search' || activeQuery) return;
    let alive = true;
    setExploreLoading(true);
    const searchYt = async (term: string) => {
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(term)}`);
      const payload = (await res.json().catch(() => ({}))) as {
        results?: YouTubeVideoItem[];
      };
      return Array.isArray(payload.results) ? payload.results : [];
    };

    Promise.allSettled([
      searchYt('latest official music videos'),
      searchYt('official sports football cricket UFC highlights'),
    ])
      .then(([musicRes, sportsRes]) => {
        if (!alive) return;
        setExploreMusic(musicRes.status === 'fulfilled' ? musicRes.value : []);
        setExploreSports(sportsRes.status === 'fulfilled' ? sportsRes.value : []);
      })
      .finally(() => {
        if (alive) setExploreLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [page, activeQuery]);

  const openDetails = useCallback(
    async (item: MediaItem) => {
      if (contentMode === 'family' && isAdultContent(item)) return;
      setActionError('');
      const type = mediaTypeFor(item);
      try {
        const data = await tmdbFetch<MediaItem>(`/${type}/${item.id}`, {
          append_to_response: 'credits,videos,recommendations',
        });
        const enriched: MediaItem = {
          ...data,
          media_type: type,
          recommendations: data.recommendations ? {
            ...data.recommendations,
            results: filterAdultItems(data.recommendations.results || []),
          } : data.recommendations,
        };
        if (contentMode === 'family' && isAdultContent(enriched)) return;
        addHistory(enriched);
        setSelectedDetail(enriched);
      } catch {
        addHistory({ ...item, media_type: type });
        setSelectedDetail({ ...item, media_type: type });
      }
    },
    [addHistory, contentMode, filterAdultItems],
  );

  const openPlayer = useCallback(
    (entry: PlayerEntry) => {
      if (contentMode === 'family' && isAdultContent(entry.detail)) return;
      setPlayerBackPage((cur) => (page === 'player' ? cur : page));
      window.history.pushState({ zxhPage: 'player' }, '', '#player');
      setPlayerEntry(entry);
      setSelectedDetail(null);
      setPage('player');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [page, contentMode],
  );

  const watchDirectFromItem = useCallback(
    async (item: MediaItem) => {
      if (contentMode === 'family' && isAdultContent(item)) return;
      const type = mediaTypeFor(item);
      try {
        const data = await tmdbFetch<MediaItem>(`/${type}/${item.id}`, {
          append_to_response: 'credits,videos,recommendations',
        });
        let imdbId = data.imdb_id || '';
        try {
          const ext = await tmdbFetch<{ imdb_id?: string }>(`/${type}/${item.id}/external_ids`);
          imdbId = ext.imdb_id || imdbId;
        } catch {
          // Optional
        }
        const servers = buildServerList(imdbId);
        const seasons = (data.seasons || [])
          .filter((s) => Number.isInteger(s.season_number) && s.season_number >= 0)
          .map((s) => ({ number: s.season_number, name: s.name }));
        const season = Number(seasons.find((s) => s.number > 0)?.number || 1);
        addHistory({ ...data, media_type: type });
        openPlayer({
          kind: 'stream',
          source: 'direct-servers',
          serverIndex: 0,
          servers,
          tmdbId: data.id,
          imdbId,
          mediaType: type,
          vertical: Boolean(item.shortTv),
          detail: { ...data, media_type: type },
          season,
          episode: 1,
          seasons,
          title: titleOf(data),
          poster: imgUrl(data, 'w780'),
          description: data.overview || '',
        });
      } catch {
        setActionError('Unable to start playback for this title.');
      }
    },
    [addHistory, openPlayer, contentMode],
  );

  const openHeroTrailer = useCallback(async (item: MediaItem) => {
    if (contentMode === 'family' && isAdultContent(item)) return;
    setActionError('');
    const type = mediaTypeFor(item);
    try {
      const detail = await tmdbFetch<MediaItem>(`/${type}/${item.id}`, {
        append_to_response: 'videos',
      });
      if (contentMode === 'family' && isAdultContent(detail)) return;
      const video =
        detail.videos?.results?.find(
          (v) => v.site === 'YouTube' && v.type === 'Trailer' && v.key,
        ) ||
        detail.videos?.results?.find(
          (v) => v.site === 'YouTube' && v.type === 'Teaser' && v.key,
        );
      if (video?.key) {
        setTrailerModal({ videoId: video.key, title: titleOf(item) });
      } else {
        // Fallback to YouTube trailer search when TMDB trailer key isn't attached
        const res = await fetch(
          `/api/youtube/search?q=${encodeURIComponent(`${titleOf(item)} official trailer`)}`,
        );
        const payload = (await res.json().catch(() => ({}))) as {
          results?: YouTubeVideoItem[];
        };
        const first = payload.results?.[0];
        if (first?.id) {
          setTrailerModal({ videoId: first.id, title: titleOf(item) });
        } else {
          setActionError('Official trailer is unavailable for this title.');
        }
      }
    } catch {
      setActionError('Could not load trailer.');
    }
  }, [contentMode]);

  const openViewAll = useCallback(
    async (title: string, seedItems: MediaItem[]) => {
      window.history.pushState({ zxhPage: 'ranking' }, '', '#ranking');
      setPage('ranking');
      window.scrollTo({ top: 0, behavior: 'auto' });

      const configMap: Record<string, [string, Record<string, string>]> = {
        'Trending Now': ['/trending/all/week', {}],
        'Popular Movies': ['/movie/popular', {}],
        'Top Rated': ['/movie/top_rated', {}],
        'Recently Added': ['/movie/now_playing', {}],
        'Featured Movies': ['/trending/movie/week', {}],
        'Popular TV Series': ['/tv/popular', {}],
        'Action & Adventure': ['/discover/movie', { with_genres: '28,12' }],
        Comedy: ['/discover/movie', { with_genres: '35' }],
        Horror: ['/discover/movie', { with_genres: '27' }],
        Romance: ['/discover/movie', { with_genres: '10749' }],
        Animation: ['/discover/movie', { with_genres: '16' }],
        'Recommended for You': ['/tv/top_rated', {}],
        'Hindi Movies': ['/discover/movie', { with_original_language: 'hi', region: 'IN' }],
        'Korean Series': ['/discover/tv', { with_original_language: 'ko' }],
        'Turkish Series': ['/discover/tv', { with_original_language: 'tr' }],
        'Trending Adult Movies · 18+': ['/discover/movie', { include_adult: 'true', sort_by: 'popularity.desc' }],
        'Popular Adult Movies · 18+': ['/discover/movie', { include_adult: 'true', sort_by: 'vote_count.desc' }],
        'Top Rated Adult Movies · 18+': ['/discover/movie', { include_adult: 'true', sort_by: 'vote_average.desc', 'vote_count.gte': '10' }],
        'Trending Adult Series · 18+': ['/discover/tv', { include_adult: 'true', sort_by: 'popularity.desc' }],
        'Popular Adult Series · 18+': ['/discover/tv', { include_adult: 'true', sort_by: 'vote_count.desc' }],
        'Top Rated Adult Series · 18+': ['/discover/tv', { include_adult: 'true', sort_by: 'vote_average.desc', 'vote_count.gte': '10' }],
      };

      const cfg = configMap[title] || ['/trending/all/week', {}];
      const adultCollection = title.includes('Adult · 18+');
      const visibleSeedItems = adultCollection ? seedItems.filter((item) => isAdultContent(item)) : filterAdultItems(seedItems);
      setAllCollection({
        title,
        items: visibleSeedItems,
        loading: true,
        error: '',
        page: 1,
        totalPages: 1,
        path: cfg[0],
        params: cfg[1],
      });

      try {
        const pages = await Promise.all(
          [1, 2, 3].map((p) =>
            tmdbFetch<TmdbListResponse>(cfg[0], { ...cfg[1], page: String(p) }),
          ),
        );
        const combined = dedupeMediaItems(
          pages
            .flatMap((p) => p.results || [])
            .filter((x) => (x.poster_path || x.poster_url) && (adultCollection ? isAdultContent(x) : contentMode === 'private' || !isAdultContent(x)))
            .map((x) => ({
              ...x,
              media_type: mediaTypeFor(x, cfg[0].includes('/tv') ? 'tv' : 'movie'),
            })),
        );
        const totalPages = Math.min(
          500,
          Math.max(1, ...pages.map((p) => Number(p.total_pages || 1))),
        );
        setAllCollection((cur) => ({
          ...cur,
          items: combined.length ? combined : visibleSeedItems,
          loading: false,
          page: Math.min(3, totalPages),
          totalPages,
        }));
      } catch (err) {
        setAllCollection((cur) => ({
          ...cur,
          loading: false,
          error: err instanceof Error ? err.message : 'Unable to load collection.',
        }));
      }
    },
    [contentMode, filterAdultItems],
  );

  const loadMoreRanking = useCallback(async () => {
    if (allCollection.loading || allCollection.page >= allCollection.totalPages) return;
    const nextPage = allCollection.page + 1;
    setAllCollection((cur) => ({ ...cur, loading: true }));
    try {
      const data = await tmdbFetch<TmdbListResponse>(allCollection.path, {
        ...allCollection.params,
        page: String(nextPage),
      });
      const adultCollection = allCollection.title.includes('Adult · 18+');
      const more = (data.results || [])
        .filter((x) => (x.poster_path || x.poster_url) && (adultCollection ? isAdultContent(x) : contentMode === 'private' || !isAdultContent(x)))
        .map((x) => ({
          ...x,
          media_type: mediaTypeFor(
            x,
            allCollection.path.includes('/tv') ? 'tv' : 'movie',
          ),
        }));
      setAllCollection((cur) => ({
        ...cur,
        items: dedupeMediaItems([...cur.items, ...more]),
        page: nextPage,
        loading: false,
      }));
    } catch {
      setAllCollection((cur) => ({ ...cur, loading: false }));
    }
  }, [allCollection, contentMode]);

  const selectCategory = useCallback(
    async (key: string, label: string) => {
      if (key === 'adult' && contentMode !== 'private') return;
      if (key === 'shortdrama') {
        setShortDramaCollection([]);
        navigateTo('shortdrama');
        return;
      }
      window.history.pushState({ zxhPage: 'category' }, '', '#category');
      setActiveCategory(key);
      setCategoryLabel(label);
      setPage('category');
      setCategoryLoading(true);
      setCategoryError('');
      setCategoryShelves({});
      window.scrollTo({ top: 0, behavior: 'auto' });

      try {
        let path = '/discover/movie';
        let type: 'movie' | 'tv' = 'movie';
        let params: Record<string, string> = {};
        if (key === 'trending') path = '/trending/all/week';
        else if (key === 'movies') path = '/discover/movie';
        else if (key === 'series') {
          path = '/discover/tv';
          type = 'tv';
        } else if (key === 'anime') {
          path = '/discover/tv';
          type = 'tv';
          params = { with_genres: '16', with_original_language: 'ja' };
        } else if (key === 'bollywood') {
          params = { with_original_language: 'hi', region: 'IN' };
        } else if (key === 'hollywood') {
          params = { with_original_language: 'en', region: 'US' };
        } else if (key === 'pakistani') {
          params = { with_original_language: 'ur' };
        } else if (key === 'korean') {
          path = '/discover/tv';
          type = 'tv';
          params = { with_original_language: 'ko' };
        } else if (key === 'turkish') {
          path = '/discover/tv';
          type = 'tv';
          params = { with_original_language: 'tr' };
        } else if (key === 'midnight') {
          params = { with_genres: '27,53,9648' };
        } else if (key === 'adult') {
          params = { include_adult: 'true', sort_by: 'popularity.desc' };
        } else {
          const gMap: Record<string, string> = {
            action: '28',
            comedy: '35',
            horror: '27',
          };
          params = { with_genres: gMap[key] || '28' };
        }

        const clean = (res: TmdbListResponse, fallbackType: 'movie' | 'tv') =>
          dedupeMediaItems(
            (res.results || [])
              .filter((x) => (x.poster_path || x.poster_url) && (key === 'adult' ? isAdultContent(x) : contentMode === 'private' || !isAdultContent(x)))
              .map((x) => ({ ...x, media_type: mediaTypeFor(x, fallbackType) })),
          );

        if (key === 'adult') {
          const adultFeeds: Array<{ title: string; path: string; type: 'movie' | 'tv'; sort: string; extra?: Record<string, string> }> = [
            { title: 'Trending Adult Movies · 18+', path: '/discover/movie', type: 'movie', sort: 'popularity.desc' },
            { title: 'Popular Adult Movies · 18+', path: '/discover/movie', type: 'movie', sort: 'vote_count.desc' },
            { title: 'Top Rated Adult Movies · 18+', path: '/discover/movie', type: 'movie', sort: 'vote_average.desc', extra: { 'vote_count.gte': '10' } },
            { title: 'Trending Adult Series · 18+', path: '/discover/tv', type: 'tv', sort: 'popularity.desc' },
            { title: 'Popular Adult Series · 18+', path: '/discover/tv', type: 'tv', sort: 'vote_count.desc' },
            { title: 'Top Rated Adult Series · 18+', path: '/discover/tv', type: 'tv', sort: 'vote_average.desc', extra: { 'vote_count.gte': '10' } },
          ];
          const feeds = await Promise.all(adultFeeds.map(async (feed) => {
            const pages = await Promise.all([1, 2, 3].map((pageNumber) =>
              tmdbFetch<TmdbListResponse>(feed.path, {
                include_adult: 'true',
                sort_by: feed.sort,
                ...(feed.extra || {}),
                page: String(pageNumber),
              }),
            ));
            return [feed.title, dedupeMediaItems(pages.flatMap((response) => clean(response, feed.type)))] as const;
          }));
          setCategoryShelves(Object.fromEntries(feeds));
        } else {
          const [trending, popular, topRated] = await Promise.all([
            tmdbFetch<TmdbListResponse>(path, { ...params, sort_by: 'popularity.desc' }),
            tmdbFetch<TmdbListResponse>(path, { ...params, sort_by: 'vote_count.desc' }),
            tmdbFetch<TmdbListResponse>(path, {
              ...params,
              sort_by: 'vote_average.desc',
              'vote_count.gte': '40',
            }),
          ]);
          setCategoryShelves({
            [`Trending in ${label}`]: clean(trending, type),
            [`Popular ${label}`]: clean(popular, type),
            [`Top Rated ${label}`]: clean(topRated, type),
          });
        }
      } catch (err) {
        setCategoryError(
          err instanceof Error ? err.message : 'Unable to load category.',
        );
      } finally {
        setCategoryLoading(false);
      }
    },
    [navigateTo, contentMode],
  );

  const selectCountry = useCallback(async (code: string) => {
    window.history.pushState({ zxhPage: 'country' }, '', '#country');
    setCountryCode(code);
    setPage('country');
    setCountryLoading(true);
    setCountryError('');
    setCountryShelves({});
    window.scrollTo({ top: 0, behavior: 'auto' });

    try {
      const [movies, action, horror, series] = await Promise.all([
        tmdbFetch<TmdbListResponse>('/discover/movie', {
          region: code,
          sort_by: 'popularity.desc',
        }),
        tmdbFetch<TmdbListResponse>('/discover/movie', {
          region: code,
          with_genres: '28',
          sort_by: 'popularity.desc',
        }),
        tmdbFetch<TmdbListResponse>('/discover/movie', {
          region: code,
          with_genres: '27',
          sort_by: 'popularity.desc',
        }),
        tmdbFetch<TmdbListResponse>('/discover/tv', {
          with_origin_country: code,
          sort_by: 'popularity.desc',
        }),
      ]);

      const clean = (res: TmdbListResponse, type: 'movie' | 'tv') =>
        dedupeMediaItems(
          (res.results || [])
            .filter((x) => x.poster_path || x.poster_url)
            .map((x) => ({ ...x, media_type: type })),
        );

      const name = COUNTRY_OPTIONS.find((x) => x[0] === code)?.[1] || code;
      setCountryShelves({
        [`${name} Popular Movies`]: clean(movies, 'movie'),
        [`${name} Action`]: clean(action, 'movie'),
        [`${name} Horror`]: clean(horror, 'movie'),
        [`${name} TV Series`]: clean(series, 'tv'),
      });
    } catch (err) {
      setCountryError(
        err instanceof Error ? err.message : 'Unable to load country collection.',
      );
    } finally {
      setCountryLoading(false);
    }
  }, [contentMode]);

  const handleSubmitSearch = useCallback(
    async (e?: React.FormEvent, explicitValue?: string) => {
      e?.preventDefault();
      const q = (explicitValue ?? searchInput).trim();
      if (!q) return;

      setRecentSearches((cur) => {
        const next = [q, ...cur.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(
          0,
          8,
        );
        try {
          localStorage.setItem('zxh-recent-searches', JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      if (page !== 'search') {
        window.history.pushState({ zxhPage: 'search' }, '', '/search');
      }
      setSearchInput(q);
      setActiveQuery(q);
      setPage('search');
      setSearchLoading(true);
      setSearchError('');
      setSearchResults([]);
      setSearchPage(1);
      setSearchTotalPages(1);

      // Short Drama Search (only if ShortMax API key is configured)
      setShortDramaSearchResults([]);
      if (shortDramaEnabled !== false) {
        setShortDramaSearchLoading(true);
        fetch(`/api/shortdrama?op=search&q=${encodeURIComponent(q)}&lang=en`, {
          cache: 'no-store',
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((payload) => {
            const arr = Array.isArray(payload?.data)
              ? payload.data
              : Array.isArray(payload?.results)
                ? payload.results
                : [];
            const mapped = arr
              .map((item: Record<string, unknown>) => ({
                id: String(item.id || item.showId || item.bookId || ''),
                title: String(item.title || item.name || item.showName || 'Drama'),
                poster: String(item.poster || item.cover || item.coverUrl || ''),
              }))
              .filter((x: ShortDramaItem) => Boolean(x.id));
            setShortDramaSearchResults(mapped);
          })
          .catch(() => setShortDramaSearchResults([]))
          .finally(() => setShortDramaSearchLoading(false));
      } else {
        setShortDramaSearchLoading(false);
      }

      // YouTube Search
      setYoutubeSearchLoading(true);
      setYoutubeSearchError('');
      setYoutubeSearchResults([]);
      setYoutubeMusicResults([]);
      setYoutubeClipResults([]);

      const intent = parseSearchIntent(q);
      if (!intent) {
        const fetchYt = async (term: string, official = false) => {
          const res = await fetch(
            `/api/youtube/search?q=${encodeURIComponent(term)}${official ? '&official=1' : ''}`,
          );
          const payload = (await res.json().catch(() => ({}))) as {
            results?: YouTubeVideoItem[];
          };
          return Array.isArray(payload.results) ? payload.results : [];
        };

        Promise.allSettled([
          fetchYt(q, true),
          fetchYt(`${q} official soundtrack`),
          fetchYt(`${q} official trailer clips`),
        ])
          .then(([mainYt, musicYt, clipYt]) => {
            setYoutubeSearchResults(
              mainYt.status === 'fulfilled' ? mainYt.value : [],
            );
            setYoutubeMusicResults(
              musicYt.status === 'fulfilled' ? musicYt.value : [],
            );
            setYoutubeClipResults(clipYt.status === 'fulfilled' ? clipYt.value : []);
          })
          .catch(() => setYoutubeSearchError('Video search unavailable.'))
          .finally(() => setYoutubeSearchLoading(false));
      } else {
        setYoutubeSearchLoading(false);
      }

      // TMDB Search
      try {
        if (intent) {
          const responses = await Promise.all(
            intent.requests.map(([path, params]) =>
              tmdbFetch<TmdbListResponse>(path, params),
            ),
          );
          const merged = dedupeMediaItems(
            responses.flatMap((res, idx) =>
              (res.results || [])
                .filter((x) => (x.poster_path || x.poster_url) && (contentMode === 'private' || !isAdultContent(x)))
                .map((x) => ({
                  ...x,
                  media_type: mediaTypeFor(
                    x,
                    intent.requests[idx][0].includes('/tv') ? 'tv' : 'movie',
                  ),
                })),
            ),
          );
          setSearchResults(merged);
          setSearchTotalPages(1);
        } else {
          const data = await tmdbFetch<TmdbListResponse>('/search/multi', {
            query: q,
            include_adult: contentMode === 'private' ? 'true' : 'false',
            page: '1',
          });
          const list = dedupeMediaItems(
            (data.results || [])
              .filter(
                (x) =>
                  (x.media_type === 'movie' || x.media_type === 'tv') &&
                  (x.poster_path || x.poster_url) &&
                  (contentMode === 'private' || !isAdultContent(x)),
              ),
          );
          setSearchResults(list);
          setSearchTotalPages(Math.min(Number(data.total_pages || 1), 500));
        }
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'Search failed.');
      } finally {
        setSearchLoading(false);
      }
    },
    [searchInput, page, shortDramaEnabled, contentMode],
  );

  const loadMoreSearch = useCallback(async () => {
    if (searchMoreLoading || searchPage >= searchTotalPages || !activeQuery) return;
    const next = searchPage + 1;
    setSearchMoreLoading(true);
    try {
      const data = await tmdbFetch<TmdbListResponse>('/search/multi', {
        query: activeQuery,
        include_adult: contentMode === 'private' ? 'true' : 'false',
        page: String(next),
      });
      const more = (data.results || []).filter(
        (x) =>
          (x.media_type === 'movie' || x.media_type === 'tv') &&
          (x.poster_path || x.poster_url) &&
          (contentMode === 'private' || !isAdultContent(x)),
      );
      setSearchResults((cur) => dedupeMediaItems([...cur, ...more]));
      setSearchPage(next);
    } catch {
      // Ignore pagination failure
    } finally {
      setSearchMoreLoading(false);
    }
  }, [searchMoreLoading, searchPage, searchTotalPages, activeQuery, contentMode]);

  const handlePlayShortDrama = useCallback(
    async (drama: ShortDramaItem) => {
      try {
        const locale = drama.locale || 'en';
        const [detailRes, epsRes] = await Promise.all([
          fetch(`/api/shortdrama?op=detail&id=${encodeURIComponent(drama.id)}&lang=${locale}`).then(
            (r) => r.json(),
          ),
          fetch(
            `/api/shortdrama?op=episodes&id=${encodeURIComponent(drama.id)}&lang=${locale}`,
          ).then((r) => r.json()),
        ]);
        const epsRaw = Array.isArray(epsRes?.data)
          ? epsRes.data
          : Array.isArray(epsRes?.result)
            ? epsRes.result
            : [];
        const episodes = epsRaw.map((ep: Record<string, unknown>, idx: number) => ({
          id: String(ep.id || idx + 1),
          number: Number(ep.episode || ep.ep || ep.number || idx + 1),
          url: String(ep.url || ep.playUrl || ep.videoUrl || ''),
        }));
        openPlayer({
          kind: 'shortdrama',
          source: 'shortdrama',
          title: String(detailRes?.data?.title || drama.title),
          poster: String(detailRes?.data?.poster || drama.poster || ''),
          description: String(detailRes?.data?.description || drama.description || ''),
          showId: drama.id,
          episodes,
          streamUrl: episodes[0]?.url || '',
          locale,
        });
      } catch {
        setActionError('Unable to open this Short Drama.');
      }
    },
    [openPlayer],
  );

  // Movie & Series Filtered Shelves
  const movieShelves = useMemo(() => {
    const keys = [
      'Featured Movies',
      'Popular Movies',
      'Top Rated',
      'Action & Adventure',
      'Comedy',
      'Horror',
      'Romance',
      'Animation',
      'Hindi Movies',
    ];
    const out: Record<string, MediaItem[]> = {};
    for (const k of keys) {
      const safeItems = filterAdultItems(shelves[k] || []);
      if (safeItems.length) out[k] = safeItems;
    }
    return out;
  }, [shelves, filterAdultItems]);

  const seriesShelves = useMemo(() => {
    const keys = ['Popular TV Series', 'Korean Series', 'Turkish Series', 'Recommended for You'];
    const out: Record<string, MediaItem[]> = {};
    for (const k of keys) {
      const safeItems = filterAdultItems(shelves[k] || []);
      if (safeItems.length) out[k] = safeItems;
    }
    return out;
  }, [shelves, filterAdultItems]);

  const recommendationsList = useMemo(
    () => filterAdultItems(shelves['Recommended for You'] || shelves['Trending Now'] || []),
    [shelves, filterAdultItems],
  );

  return (
    <div className="min-h-screen bg-[#07080b] text-zinc-100 flex flex-col">
      {page !== 'player' && (
        <Navbar
          page={page}
          activeCategory={activeCategory}
          contentMode={contentMode}
          onContentModeChange={changeContentMode}
          countryCode={countryCode}
          drawerOpen={drawerOpen}
          setDrawerOpen={setDrawerOpen}
          onNavigate={navigateTo}
          onSelectCategory={selectCategory}
          onSelectCountry={selectCountry}
        />
      )}

      {fallbackActive && !fallbackBannerDismissed && page !== 'player' && (
        <div
          role="status"
          className="border-b border-amber-500/20 bg-amber-950/30 px-4 py-2 text-center text-xs text-amber-200"
        >
          <span>
            Showing preview catalog because <code>TMDB_API_KEY</code> is not configured in server
            Secrets. Live TV, Sports, YouTube, Archive, and 11 streaming servers remain active.
          </span>
          <button
            type="button"
            onClick={() => setFallbackBannerDismissed(true)}
            className="ml-3 underline hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mx-auto mt-4 flex max-w-2xl items-center justify-between gap-4 rounded-xl border border-red-500/30 bg-red-950/60 px-4 py-3 text-xs text-red-200"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="font-semibold underline"
          >
            Close
          </button>
        </div>
      )}

      <div className="flex-1">
        {page === 'home' && (
          <HomePage
            heroItems={filterAdultItems(heroItems)}
            heroIndex={heroIndex}
            setHeroIndex={setHeroIndex}
            shelves={visibleShelves}
            loading={homeLoading}
            error={homeError}
            onSelectItem={openDetails}
            onWatchItem={watchDirectFromItem}
            onTrailerItem={openHeroTrailer}
            isSaved={isSaved}
            onToggleWatchlist={toggleWatchlist}
            onViewAll={openViewAll}
            onRetry={loadHomeCatalog}
          />
        )}

        {page === 'movie' && (
          <CatalogPage
            mode="movie"
            title="Movies"
            subtitle="Blockbusters, acclaimed dramas, horror, comedy, and international cinema."
            heroItem={movieHero && filterAdultItems([movieHero])[0] || null}
            shelves={movieShelves}
            loading={homeLoading}
            error={homeError}
            onSelectItem={openDetails}
            onWatchItem={watchDirectFromItem}
            onTrailerItem={openHeroTrailer}
            isSaved={isSaved}
            onToggleWatchlist={toggleWatchlist}
            onViewAll={openViewAll}
          />
        )}

        {page === 'tv' && (
          <CatalogPage
            mode="tv"
            title="TV Series"
            subtitle="Binge-worthy television, web series, K-dramas, Turkish dramas, and anime."
            heroItem={seriesHero && filterAdultItems([seriesHero])[0] || null}
            shelves={seriesShelves}
            loading={homeLoading}
            error={homeError}
            onSelectItem={openDetails}
            onWatchItem={watchDirectFromItem}
            onTrailerItem={openHeroTrailer}
            isSaved={isSaved}
            onToggleWatchlist={toggleWatchlist}
            onViewAll={openViewAll}
          />
        )}

        {page === 'category' && (
          <CatalogPage
            mode="category"
            title={categoryLabel}
            subtitle={`Curated trending, popular, and top-rated ${categoryLabel.toLowerCase()} titles.`}
            shelves={Object.fromEntries(Object.entries(categoryShelves).map(([name, items]) => [name, activeCategory === 'adult' ? items.filter((item) => isAdultContent(item)) : filterAdultItems(items)]))}
            loading={categoryLoading}
            error={categoryError}
            onSelectItem={openDetails}
            onWatchItem={watchDirectFromItem}
            onTrailerItem={openHeroTrailer}
            isSaved={isSaved}
            onToggleWatchlist={toggleWatchlist}
            onViewAll={openViewAll}
            onBack={() => window.history.back()}
          />
        )}

        {page === 'country' && (
          <CatalogPage
            mode="country"
            title={COUNTRY_OPTIONS.find((c) => c[0] === countryCode)?.[1] || countryCode}
            subtitle="Regional cinema, genres, and television series."
            shelves={Object.fromEntries(Object.entries(countryShelves).map(([name, items]) => [name, filterAdultItems(items)]))}
            loading={countryLoading}
            error={countryError}
            onSelectItem={openDetails}
            onWatchItem={watchDirectFromItem}
            onTrailerItem={openHeroTrailer}
            isSaved={isSaved}
            onToggleWatchlist={toggleWatchlist}
            onViewAll={openViewAll}
            onBack={() => window.history.back()}
          />
        )}

        {page === 'ranking' && (
          <CatalogPage
            mode="ranking"
            title={allCollection.title || 'Collection'}
            subtitle={`${allCollection.items.length} titles ranked`}
            shelves={{}}
            flatItems={allCollection.title.includes('Adult · 18+') ? (contentMode === 'private' ? allCollection.items.filter((item) => isAdultContent(item)) : []) : filterAdultItems(allCollection.items)}
            loading={allCollection.loading}
            error={allCollection.error}
            canLoadMore={allCollection.page < allCollection.totalPages}
            onLoadMore={loadMoreRanking}
            onSelectItem={openDetails}
            onWatchItem={watchDirectFromItem}
            onTrailerItem={openHeroTrailer}
            isSaved={isSaved}
            onToggleWatchlist={toggleWatchlist}
            onBack={() => window.history.back()}
          />
        )}

        {page === 'list' && (
          <CatalogPage
            mode="list"
            title="My List"
            subtitle="Your saved movies and TV series."
            shelves={{}}
            flatItems={filterAdultItems(watchlist)}
            loading={false}
            error=""
            onSelectItem={openDetails}
            onWatchItem={watchDirectFromItem}
            onTrailerItem={openHeroTrailer}
            isSaved={isSaved}
            onToggleWatchlist={toggleWatchlist}
            onClearList={() => {
              setWatchlist([]);
              localStorage.setItem('zxh-watchlist', '[]');
            }}
          />
        )}

        {page === 'history' && (
          <CatalogPage
            mode="history"
            title="Watch History"
            subtitle="Titles you recently explored or streamed."
            shelves={{}}
            flatItems={filterAdultItems(history)}
            loading={false}
            error=""
            onSelectItem={openDetails}
            onWatchItem={watchDirectFromItem}
            onTrailerItem={openHeroTrailer}
            isSaved={isSaved}
            onToggleWatchlist={toggleWatchlist}
            onClearList={() => {
              setHistory([]);
              localStorage.setItem('zxh-history', '[]');
            }}
          />
        )}

        {page === 'search' && (
          <SearchPage
            searchInput={searchInput}
            setSearchInput={setSearchInput}
            activeQuery={activeQuery}
            onSubmitSearch={handleSubmitSearch}
            onClearSearch={() => {
              setSearchInput('');
              setActiveQuery('');
              setSearchResults([]);
            }}
            recentSearches={recentSearches}
            onClearRecent={() => {
              setRecentSearches([]);
              localStorage.setItem('zxh-recent-searches', '[]');
            }}
            results={filterAdultItems(searchResults)}
            loading={searchLoading}
            error={searchError}
            hasMore={searchPage < searchTotalPages}
            loadingMore={searchMoreLoading}
            onLoadMore={loadMoreSearch}
            shortDramaResults={shortDramaSearchResults}
            shortDramaLoading={shortDramaSearchLoading}
            youtubeResults={youtubeSearchResults}
            youtubeMusicResults={youtubeMusicResults}
            youtubeClipResults={youtubeClipResults}
            youtubeLoading={youtubeSearchLoading}
            youtubeError={youtubeSearchError}
            browseTrendingMovies={filterAdultItems(shelves['Popular Movies'] || shelves['Trending Now'] || [])}
            browseTrendingSeries={filterAdultItems(shelves['Popular TV Series'] || [])}
            exploreMusic={exploreMusic}
            exploreSportsClips={exploreSports}
            exploreLoading={exploreLoading}
            onSelectMedia={openDetails}
            onOpenPlayer={openPlayer}
            onOpenShortDrama={() => navigateTo('shortdrama')}
            onOpenShortDramaCollection={(items) => {
              setShortDramaCollection(items);
              navigateTo('shortdrama-collection');
            }}
          />
        )}

        {page === 'downloads' && (
          <DownloadsPage
            recommendations={recommendationsList}
            onSelectMedia={openDetails}
            onBrowseCatalog={() => navigateTo('movie')}
          />
        )}

        {page === 'live' && (
          <Suspense
            fallback={
              <div className="mx-auto max-w-[1440px] px-4 py-12 text-sm text-zinc-400">
                Loading Live TV directory…
              </div>
            }
          >
            <LiveTVPage />
          </Suspense>
        )}

        {page === 'sports' && (
          <Suspense
            fallback={
              <div className="mx-auto max-w-[1440px] px-4 py-12 text-sm text-zinc-400">
                Loading Sports hub…
              </div>
            }
          >
            <SportsPage onOpenPlayer={openPlayer} />
          </Suspense>
        )}

        {(page === 'shortdrama' || page === 'shortdrama-collection') && (
          <ShortDramaPage
            onPlayDrama={handlePlayShortDrama}
            initialCollection={
              page === 'shortdrama-collection' ? shortDramaCollection : undefined
            }
          />
        )}

        {page === 'player' && playerEntry && (
          <PlayerPage
            entry={playerEntry}
            allowAdultContent={contentMode === 'private'}
            onBack={() => {
              if (window.history.state?.zxhPage === 'player') window.history.back();
              else navigateTo(playerBackPage || 'home');
            }}
            onSelectMedia={openDetails}
          />
        )}
      </div>

      {page !== 'player' && <Footer onNavigate={navigateTo} />}

      {selectedDetail && (contentMode === 'private' || !isAdultContent(selectedDetail)) && (
        <DetailsModal
          item={selectedDetail}
          onClose={() => setSelectedDetail(null)}
          isSaved={isSaved(selectedDetail.id)}
          onToggleWatchlist={toggleWatchlist}
          onSelectSimilar={openDetails}
          onOpenPlayer={openPlayer}
        />
      )}

      {trailerModal && (
        <TrailerModal
          videoId={trailerModal.videoId}
          title={trailerModal.title}
          onClose={() => setTrailerModal(null)}
        />
      )}
    </div>
  );
}

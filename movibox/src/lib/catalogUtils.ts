import type { MediaItem, MediaType, StreamServer } from '../types/media';

export const IMG_BASE = 'https://image.tmdb.org/t/p';

export const GENRE_LABELS: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
  10759: 'Action & Adventure',
  10762: 'Kids',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
};

export const FALLBACK_POSTER_URL = '/src/assets/images/poster_cinema_fallback_1796884169725.jpg';
export const FALLBACK_CINEMA_BACKDROP = '/src/assets/images/hero_cinema_backdrop_1796884168826.jpg';
export const FALLBACK_SERIES_BACKDROP = '/src/assets/images/hero_series_backdrop_1796884169682.jpg';
export const FALLBACK_SPORTS_BACKDROP = '/src/assets/images/hero_sports_backdrop_1796884170113.jpg';
export const FALLBACK_LIVETV_BACKDROP = '/src/assets/images/hero_livetv_backdrop_1796884170101.jpg';

export function imgUrl(itemOrPath?: MediaItem | string | null, size = 'w500'): string {
  if (!itemOrPath) return '';
  if (typeof itemOrPath === 'string') {
    if (/^https?:\/\/|^\/src\/|^\/assets\//i.test(itemOrPath)) return itemOrPath;
    return `${IMG_BASE}/${size}${itemOrPath}`;
  }
  if (itemOrPath.poster_url) return itemOrPath.poster_url;
  if (itemOrPath.poster_path) {
    if (/^https?:\/\/|^\/src\/|^\/assets\//i.test(itemOrPath.poster_path)) {
      return itemOrPath.poster_path;
    }
    return `${IMG_BASE}/${size}${itemOrPath.poster_path}`;
  }
  return '';
}

export function backdropUrl(itemOrPath?: MediaItem | string | null, size = 'original'): string {
  if (!itemOrPath) return '';
  if (typeof itemOrPath === 'string') {
    if (/^https?:\/\/|^\/src\/|^\/assets\//i.test(itemOrPath)) return itemOrPath;
    return `${IMG_BASE}/${size}${itemOrPath}`;
  }
  if (itemOrPath.backdrop_url) return itemOrPath.backdrop_url;
  if (itemOrPath.backdrop_path) {
    if (/^https?:\/\/|^\/src\/|^\/assets\//i.test(itemOrPath.backdrop_path)) {
      return itemOrPath.backdrop_path;
    }
    return `${IMG_BASE}/${size}${itemOrPath.backdrop_path}`;
  }
  return imgUrl(itemOrPath, 'w780');
}

export function titleOf(item?: Partial<MediaItem> | null): string {
  return (
    item?.title ||
    item?.name ||
    item?.original_title ||
    item?.original_name ||
    'Untitled'
  );
}

export function yearOf(item?: Partial<MediaItem> | null): string {
  return (item?.release_date || item?.first_air_date || '').slice(0, 4);
}

export function scoreOf(item?: Partial<MediaItem> | null): string {
  return Number(item?.vote_average || 0).toFixed(1);
}

export function mediaTypeFor(item?: Partial<MediaItem> | null, fallback: MediaType = 'movie'): MediaType {
  if (item?.media_type === 'tv' || item?.media_type === 'movie') return item.media_type;
  return item?.first_air_date ? 'tv' : fallback;
}

export function genreLabelOf(item?: Partial<MediaItem> | null): string {
  if (Array.isArray(item?.genres) && item.genres.length > 0) {
    return item.genres[0].name;
  }
  const ids = Array.isArray(item?.genre_ids) ? item.genre_ids : [];
  if (ids.length > 0 && GENRE_LABELS[ids[0]]) return GENRE_LABELS[ids[0]];
  return mediaTypeFor(item) === 'tv' ? 'TV Series' : 'Movie';
}

export function genreNamesOf(item?: Partial<MediaItem> | null, limit = 3): string[] {
  if (Array.isArray(item?.genres) && item.genres.length > 0) {
    return item.genres.slice(0, limit).map((g) => g.name);
  }
  const ids = Array.isArray(item?.genre_ids) ? item.genre_ids : [];
  return ids
    .map((id) => GENRE_LABELS[id])
    .filter(Boolean)
    .slice(0, limit);
}


/** Normalize TMDB/API adult flags so boolean, string, and numeric representations are handled consistently. */
export function isAdultContent(item?: Partial<MediaItem> | null): boolean {
  const value: unknown = item?.adult;
  return value === true || value === 1 || value === '1' || (typeof value === 'string' && value.trim().toLowerCase() === 'true');
}

export function dedupeMediaItems(items: MediaItem[]): MediaItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (!item || !item.id) return false;
    const type = mediaTypeFor(item);
    const key = `${type}:${item.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function buildServerList(imdbId = ''): StreamServer[] {
  return [
    {
      id: '1',
      name: 'SERVER 1',
      movie: (id) => `https://vidlink.pro/movie/${id}`,
      tv: (id, s, e) => `https://vidlink.pro/tv/${id}/${s}/${e}`,
    },
    {
      id: '2',
      name: 'SERVER 2',
      movie: (id) => `https://player.vidzee.wtf/embed/movie/${id}`,
      tv: (id, s, e) => `https://player.vidzee.wtf/embed/tv/${id}/${s}/${e}`,
    },
    {
      id: '3',
      name: 'SERVER 3',
      movie: (id) => `https://vidrock.net/embed/movie/${id}`,
      tv: (id, s, e) => `https://vidrock.net/embed/tv/${id}/${s}/${e}`,
    },
    {
      id: '4',
      name: 'SERVER 4',
      movie: (id) => `https://vidnest.fun/movie/${id}`,
      tv: (id, s, e) => `https://vidnest.fun/tv/${id}/${s}/${e}`,
    },
    {
      id: '5',
      name: 'SERVER 5',
      movie: (id) => `https://cinesrc.st/embed/movie/${id}`,
      tv: (id, s, e) => `https://cinesrc.st/embed/tv/${id}?s=${s}&e=${e}`,
    },
    {
      id: '6',
      name: 'SERVER 6',
      movie: (id) => `https://anyplay.stream/embed/movie/68ca4cf7203ee8afe6ee44cf/${id}`,
      tv: (id, s, e) =>
        `https://anyplay.stream/embed/tv/68ca4cf7203ee8afe6ee44cf/${id}/${s}/${e}`,
    },
    {
      id: '7',
      name: 'SERVER 7',
      dynamic: true,
      movie: () => '',
      tv: () => '',
    },
    {
      id: '8',
      name: 'SERVER 8',
      movie: (id) => `https://multiembed.mov/?video_id=${id}&tmdb=1`,
      tv: (id, s, e) => `https://multiembed.mov/?video_id=${id}&tmdb=1&s=${s}&e=${e}`,
    },
    {
      id: '9',
      name: 'SERVER 9',
      movie: (id) => `https://vidsrcme.su/embed/movie/${id}`,
      tv: (id, s, e) => `https://vidsrcme.su/embed/tv/${id}/${s}/${e}`,
    },
    {
      id: '10',
      name: 'SERVER 10',
      movie: (id) => (imdbId ? `https://autoembed.co/movie/imdb/${imdbId}` : `https://autoembed.co/movie/tmdb/${id}`),
      tv: (id, s, e) =>
        imdbId
          ? `https://autoembed.co/tv/imdb/${imdbId}-${s}-${e}`
          : `https://autoembed.co/tv/tmdb/${id}-${s}-${e}`,
    },
    {
      id: '11',
      name: 'SERVER 11',
      movie: (id) => (imdbId ? `https://www.2embed.cc/embed/${imdbId}` : `https://www.2embed.cc/embed/${id}`),
      tv: (id, s, e) =>
        imdbId
          ? `https://www.2embed.cc/embedtv/${imdbId}&s=${s}&e=${e}`
          : `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}`,
    },
    {
      id: '12',
      name: 'SERVER 12',
      movie: (id) => `https://vidbolt.pro/movie/${id}`,
      tv: (id, s, e) => `https://vidbolt.pro/tv/${id}/${s}/${e}`,
    },
    {
      id: '13',
      name: 'SERVER 13',
      movie: (id) => `https://vidly.pro/movie/${id}`,
      tv: (id, s, e) => `https://vidly.pro/tv/${id}/${s}/${e}`,
    },
    {
      id: '14',
      name: 'SERVER 14',
      movie: (id) => `https://anyembed.xyz/embed/tmdb-movie-${id}`,
      tv: (id, s, e) => `https://anyembed.xyz/embed/tmdb-tv-${id}-${s}-${e}`,
    },
  ];
}

export interface SearchFilterOptions {
  mediaType?: 'all' | 'movie' | 'tv';
  genreId?: string;
  year?: string;
  minRating?: number;
  sortBy?: 'relevance' | 'popularity' | 'rating' | 'newest';
}

export function filterAndSortSearchResults(
  items: MediaItem[],
  options: SearchFilterOptions,
): MediaItem[] {
  const {
    mediaType = 'all',
    genreId = 'all',
    year = 'all',
    minRating = 0,
    sortBy = 'relevance',
  } = options;

  const filtered = items.filter((item) => {
    const type = mediaTypeFor(item);
    if (mediaType !== 'all' && type !== mediaType) return false;
    if (genreId !== 'all') {
      const targetGenre = Number(genreId);
      const ids = Array.isArray(item.genre_ids)
        ? item.genre_ids
        : (item.genres || []).map((g) => g.id);
      if (!ids.includes(targetGenre)) return false;
    }
    if (year !== 'all') {
      const itemYear = Number(yearOf(item));
      if (year === '2020s' && (itemYear < 2020 || itemYear > 2029)) return false;
      else if (year === '2010s' && (itemYear < 2010 || itemYear > 2019)) return false;
      else if (year === 'classic' && itemYear >= 2010) return false;
      else if (/^\d{4}$/.test(year) && String(itemYear) !== year) return false;
    }
    if (minRating > 0 && Number(item.vote_average || 0) < minRating) return false;
    return true;
  });

  if (sortBy === 'popularity') {
    return [...filtered].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  }
  if (sortBy === 'rating') {
    return [...filtered].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
  }
  if (sortBy === 'newest') {
    return [...filtered].sort((a, b) => Number(yearOf(b) || 0) - Number(yearOf(a) || 0));
  }
  return filtered;
}

export interface CategoryIntent {
  label: string;
  requests: Array<[string, Record<string, string>]>;
}

export function parseSearchIntent(rawQuery: string): CategoryIntent | null {
  const normalized = rawQuery
    .toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return null;

  const movieOnly = /\bmovies?\b/.test(normalized);
  const seriesOnly = /\b(series|shows?|dramas?|kdrama|k-drama)\b/.test(normalized);

  const pair = (
    label: string,
    code: string,
    moviePath = '/discover/movie',
    tvPath = '/discover/tv',
    extra: Record<string, string> = {},
  ): CategoryIntent => {
    const movie: [string, Record<string, string>] = [
      moviePath,
      { ...extra, with_original_language: code, sort_by: 'popularity.desc' },
    ];
    const tv: [string, Record<string, string>] = [
      tvPath,
      { ...extra, with_original_language: code, sort_by: 'popularity.desc' },
    ];
    return {
      label,
      requests: seriesOnly && !movieOnly ? [tv] : movieOnly ? [movie] : [movie, tv],
    };
  };

  if (/\b(korean|korea|k\s*drama|kdrama|k-drama)\b/.test(normalized)) return pair('Korean', 'ko');
  if (/\b(hollywood|american)\b/.test(normalized)) {
    return pair('Hollywood', 'en', '/discover/movie', '/discover/tv', {
      region: 'US',
      with_origin_country: 'US',
    });
  }
  if (/\b(bollywood|hindi)\b/.test(normalized)) {
    return pair('Hindi', 'hi', '/discover/movie', '/discover/tv', { region: 'IN' });
  }
  if (/\b(pakistani|pakistan)\b/.test(normalized)) return pair('Pakistani', 'ur');
  if (/\b(turkish|turkey)\b/.test(normalized)) return pair('Turkish', 'tr');
  if (/\b(anime|japanese)\b/.test(normalized)) {
    return {
      label: 'Anime',
      requests: [
        ['/discover/movie', { with_genres: '16', with_original_language: 'ja', sort_by: 'popularity.desc' }],
        ['/discover/tv', { with_genres: '16', with_original_language: 'ja', sort_by: 'popularity.desc' }],
      ],
    };
  }

  const genres: Record<string, string> = {
    action: '28',
    comedy: '35',
    horror: '27',
    romance: '10749',
    thriller: '53',
    animation: '16',
    documentary: '99',
    crime: '80',
    fantasy: '14',
    'sci-fi': '878',
  };
  const genre = Object.keys(genres).find((name) => normalized.split(' ').includes(name));
  if (genre) {
    const movie: [string, Record<string, string>] = [
      '/discover/movie',
      { with_genres: genres[genre], sort_by: 'popularity.desc' },
    ];
    const tv: [string, Record<string, string>] = [
      '/discover/tv',
      { with_genres: genres[genre], sort_by: 'popularity.desc' },
    ];
    return {
      label: genre[0].toUpperCase() + genre.slice(1),
      requests: seriesOnly && !movieOnly ? [tv] : movieOnly ? [movie] : [movie, tv],
    };
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Unknown size';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index++;
  }
  return `${value.toFixed(index ? 1 : 0)} ${units[index]}`;
}

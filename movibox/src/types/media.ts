export type MediaType = 'movie' | 'tv';

export interface GenreItem {
  id: number;
  name: string;
}

export interface CastMember {
  id: number;
  name: string;
  character?: string;
  known_for_department?: string;
  profile_path?: string | null;
}

export interface VideoAsset {
  id?: string;
  key: string;
  name?: string;
  site: string;
  type: string;
}

export interface SeasonSummary {
  season_number: number;
  name?: string;
  episode_count?: number;
}

export interface EpisodeSummary {
  id?: number;
  episode_number: number;
  name?: string;
  overview?: string;
  still_path?: string | null;
  runtime?: number | null;
}

export interface MediaItem {
  id: number;
  media_type?: MediaType;
  adult?: boolean;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  poster_url?: string;
  backdrop_url?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  genre_ids?: number[];
  genres?: GenreItem[];
  runtime?: number | null;
  number_of_seasons?: number;
  number_of_episodes?: number;
  original_language?: string;
  origin_country?: string[];
  production_countries?: Array<{ iso_3166_1?: string; name: string }>;
  imdb_id?: string;
  seasons?: SeasonSummary[];
  credits?: { cast?: CastMember[] };
  videos?: { results?: VideoAsset[] };
  recommendations?: { results?: MediaItem[] };
  shortTv?: boolean;
  streams?: Array<{ name?: string; url: string }>;
  downloads?: Array<{ url: string; filename?: string; label?: string }>;
  poster?: string;
}

export interface StreamServer {
  id: string;
  name: string;
  dynamic?: boolean;
  movie: (id: number | string) => string;
  tv: (id: number | string, season: number, episode: number) => string;
}

export interface YouTubeVideoItem {
  id: string;
  title: string;
  description: string;
  channel: string;
  channelUrl?: string;
  thumbnail: string;
  duration: string;
}

export interface ArchiveStreamItem {
  id: string;
  title: string;
  format: string;
  license: string;
  poster: string;
  url: string;
}

export interface ShortDramaItem {
  id: string;
  title: string;
  poster: string;
  logo?: string;
  description?: string;
  locale?: string;
  episodes?: number;
}

export interface PlayerEntry {
  kind: 'stream' | 'youtube' | 'archive' | 'shortdrama';
  source: 'direct-servers' | 'youtube' | 'archive' | 'shortdrama';
  title: string;
  poster?: string;
  description?: string;
  tmdbId?: number;
  id?: string | number;
  imdbId?: string;
  mediaType?: MediaType;
  vertical?: boolean;
  serverIndex?: number;
  servers?: StreamServer[];
  detail?: MediaItem;
  season?: number;
  episode?: number;
  seasons?: Array<{ number: number; name?: string }>;
  year?: string;
  genre?: string;
  rating?: number | string;
  youtubeId?: string;
  channel?: string;
  duration?: string;
  youtubeQueue?: YouTubeVideoItem[];
  youtubeIndex?: number;
  streamUrl?: string;
  format?: string;
  license?: string;
  showId?: string;
  episodeNumber?: number;
  episodes?: Array<{ id?: string; number: number; url: string }>;
  logo?: string;
  locale?: string;
  embedUrl?: string;
}

export interface DownloadQueueItem {
  id: string;
  title: string;
  poster?: string;
  url: string;
  filename?: string;
  label?: string;
  mediaType?: string;
  addedAt: number;
}

export type AppPage =
  | 'home'
  | 'movie'
  | 'tv'
  | 'live'
  | 'sports'
  | 'search'
  | 'downloads'
  | 'list'
  | 'history'
  | 'category'
  | 'country'
  | 'ranking'
  | 'shortdrama'
  | 'shortdrama-collection'
  | 'player';

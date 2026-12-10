import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildServerList,
  dedupeMediaItems,
  filterAndSortSearchResults,
  formatFileSize,
  genreLabelOf,
  parseSearchIntent,
  titleOf,
  yearOf,
} from './catalogUtils';
import type { MediaItem } from '../types/media';

test('titleOf, yearOf, and genreLabelOf resolve movie and tv fields cleanly', () => {
  const movie: MediaItem = {
    id: 1,
    title: 'Inception',
    release_date: '2010-07-16',
    genre_ids: [878, 28],
    media_type: 'movie',
  };
  const series: MediaItem = {
    id: 2,
    name: 'Dark',
    first_air_date: '2017-12-01',
    genre_ids: [9648],
  };

  assert.equal(titleOf(movie), 'Inception');
  assert.equal(yearOf(movie), '2010');
  assert.equal(genreLabelOf(movie), 'Sci-Fi');
  assert.equal(titleOf(series), 'Dark');
  assert.equal(yearOf(series), '2017');
  assert.equal(genreLabelOf(series), 'Mystery');
});

test('filterAndSortSearchResults filters by type, genre, minRating, year and sorts properly', () => {
  const items: MediaItem[] = [
    {
      id: 1,
      title: 'Alpha Movie',
      media_type: 'movie',
      genre_ids: [28],
      release_date: '2024-05-01',
      vote_average: 8.5,
      popularity: 120,
    },
    {
      id: 2,
      name: 'Beta Series',
      media_type: 'tv',
      genre_ids: [35],
      first_air_date: '2021-02-10',
      vote_average: 7.1,
      popularity: 250,
    },
    {
      id: 3,
      title: 'Classic Action',
      media_type: 'movie',
      genre_ids: [28],
      release_date: '2005-08-12',
      vote_average: 9.0,
      popularity: 80,
    },
  ];

  const actionMovies = filterAndSortSearchResults(items, {
    mediaType: 'movie',
    genreId: '28',
    sortBy: 'rating',
  });
  assert.equal(actionMovies.length, 2);
  assert.equal(actionMovies[0].id, 3);

  const recentHighRated = filterAndSortSearchResults(items, {
    year: '2020s',
    minRating: 8.0,
  });
  assert.deepEqual(
    recentHighRated.map((x) => x.id),
    [1],
  );
});

test('parseSearchIntent detects regional and genre queries accurately', () => {
  const kdrama = parseSearchIntent('Korean drama');
  assert.equal(kdrama?.label, 'Korean');
  assert.equal(kdrama?.requests[0][0], '/discover/tv');

  const actionMovies = parseSearchIntent('Action movies');
  assert.equal(actionMovies?.label, 'Action');
  assert.equal(actionMovies?.requests[0][0], '/discover/movie');

  assert.equal(parseSearchIntent('Interstellar'), null);
});

test('buildServerList preserves all 11 servers and builds valid URLs', () => {
  const servers = buildServerList('tt1375666');
  assert.equal(servers.length, 11);
  assert.equal(servers[0].movie(27205), 'https://vidlink.pro/movie/27205');
  assert.equal(servers[0].tv(1396, 2, 5), 'https://vidlink.pro/tv/1396/2/5');
  assert.equal(servers[6].id, '7');
  assert.equal(servers[6].dynamic, true);
  assert.equal(servers[9].movie(27205), 'https://autoembed.co/movie/imdb/tt1375666');
});

test('dedupeMediaItems and formatFileSize handle edge cases', () => {
  const deduped = dedupeMediaItems([
    { id: 10, media_type: 'movie', title: 'One' },
    { id: 10, media_type: 'movie', title: 'One duplicate' },
    { id: 10, media_type: 'tv', name: 'One TV' },
  ]);
  assert.equal(deduped.length, 2);
  assert.equal(formatFileSize(1536), '1.5 KB');
  assert.equal(formatFileSize(0), 'Unknown size');
});

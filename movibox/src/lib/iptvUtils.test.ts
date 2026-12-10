import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChannelDirectory,
  classifySportDivision,
  filterChannels,
  type IptvCatalog,
} from './iptvUtils';

const sampleCatalog: IptvCatalog = {
  countries: [
    { name: 'Pakistan', code: 'PK' },
    { name: 'United Kingdom', code: 'GB' },
  ],
  channels: [
    {
      id: 'ptvsports.pk',
      name: 'PTV Sports',
      country: 'PK',
      categories: ['sports'],
      network: 'PTV',
    },
    {
      id: 'geonews.pk',
      name: 'Geo News',
      country: 'PK',
      categories: ['news'],
    },
    {
      id: 'skysports.uk',
      name: 'Sky Sports Football',
      country: 'GB',
      categories: ['sports'],
    },
    {
      id: 'blocked.pk',
      name: 'Blocked Sports',
      country: 'PK',
      categories: ['sports'],
    },
    {
      id: 'adult.uk',
      name: 'Adult Channel',
      country: 'GB',
      categories: ['general'],
      is_nsfw: true,
    },
  ],
  streams: [
    { channel: 'ptvsports.pk', url: 'https://cdn.example.com/ptv/live.m3u8', quality: '720p' },
    { channel: 'geonews.pk', url: 'https://cdn.example.com/geo/live.m3u8', quality: '1080p' },
    { channel: 'skysports.uk', url: 'https://cdn.example.com/sky/live.m3u8', quality: '1080p' },
    {
      channel: 'blocked.pk',
      url: 'https://cdn.example.com/blocked/live.m3u8',
      flags: ['geo-blocked'],
    },
    { channel: 'geonews.pk', url: 'http://insecure.example.com/geo.mp4' },
  ],
  logos: [{ channel: 'ptvsports.pk', url: 'https://img.example.com/ptv.png', in_use: true }],
};

test('buildChannelDirectory filters HTTPS HLS streams, excludes geo-blocked and NSFW', () => {
  const pkChannels = buildChannelDirectory(sampleCatalog, { country: 'PK' });
  assert.equal(pkChannels.length, 2);
  assert.equal(pkChannels[0].logo, 'https://img.example.com/ptv.png');

  const globalSports = buildChannelDirectory(sampleCatalog, {
    country: 'ALL',
    requiredCategory: 'sports',
  });
  assert.deepEqual(
    globalSports.map((c) => c.id),
    ['ptvsports.pk', 'skysports.uk'],
  );
});

test('classifySportDivision and filterChannels categorize sports channels accurately', () => {
  const globalSports = buildChannelDirectory(sampleCatalog, {
    country: 'ALL',
    requiredCategory: 'sports',
  });
  assert.equal(classifySportDivision(globalSports[0]), 'cricket');
  assert.equal(classifySportDivision(globalSports[1]), 'football');

  const footballOnly = filterChannels(globalSports, { sportDivision: 'football' });
  assert.equal(footballOnly.length, 1);
  assert.equal(footballOnly[0].id, 'skysports.uk');

  const searchPtv = filterChannels(globalSports, { query: 'ptv' });
  assert.equal(searchPtv.length, 1);
});

export interface IptvCountry {
  name: string;
  code: string;
  flag?: string;
}

export interface IptvChannelRaw {
  id: string;
  name: string;
  alt_names?: string[];
  network?: string;
  country: string;
  categories?: string[];
  is_nsfw?: boolean;
  closed?: string | null;
  website?: string;
}

export interface IptvStreamRaw {
  channel: string;
  url: string;
  title?: string;
  quality?: string;
  status?: string;
  feed?: string;
  flags?: string[];
}

export interface IptvLogoRaw {
  channel: string;
  url: string;
  in_use?: boolean;
}

export interface IptvCatalog {
  countries: IptvCountry[];
  channels: IptvChannelRaw[];
  streams: IptvStreamRaw[];
  logos: IptvLogoRaw[];
}

export interface LiveChannelEntry extends IptvChannelRaw {
  logo: string;
  streams: IptvStreamRaw[];
}

export type SportDivision =
  | 'all'
  | 'football'
  | 'cricket'
  | 'combat'
  | 'motorsport'
  | 'other';

export function buildChannelDirectory(
  catalog: IptvCatalog,
  options: { country?: string; requiredCategory?: string } = {},
): LiveChannelEntry[] {
  const { country = 'ALL', requiredCategory } = options;
  const logoMap = new Map<string, string>();
  for (const logo of catalog.logos || []) {
    if (logo.in_use !== false && logo.channel && !logoMap.has(logo.channel)) {
      logoMap.set(logo.channel, logo.url);
    }
  }

  const streamsByChannel = new Map<string, IptvStreamRaw[]>();
  for (const stream of catalog.streams || []) {
    if (!stream?.channel || !stream.url?.startsWith('https://')) continue;
    if (stream.status === 'error') continue;
    if ((stream.flags || []).some((flag) => /geo-blocked|not 24\/7/i.test(flag))) continue;
    if (!/\.m3u8(?:$|[?#])/i.test(stream.url)) continue;
    const list = streamsByChannel.get(stream.channel) || [];
    list.push(stream);
    streamsByChannel.set(stream.channel, list);
  }

  return (catalog.channels || [])
    .filter((ch) => {
      if (ch.is_nsfw === true || ch.closed) return false;
      if (country !== 'ALL' && ch.country !== country) return false;
      if (requiredCategory && !(ch.categories || []).includes(requiredCategory)) return false;
      return streamsByChannel.has(ch.id);
    })
    .map((ch) => ({
      ...ch,
      logo: logoMap.get(ch.id) || '',
      streams: streamsByChannel.get(ch.id) || [],
    }));
}

export function classifySportDivision(channel: Pick<IptvChannelRaw, 'name' | 'network' | 'alt_names'>): SportDivision {
  const text = `${channel.name} ${channel.network || ''} ${(channel.alt_names || []).join(' ')}`.toLowerCase();
  if (/\b(football|soccer|premier|liga|uefa|fifa|bein|chelsea|real madrid|barca|bundesliga|serie a)\b/.test(text)) {
    return 'football';
  }
  if (/\b(cricket|ptv sports|ten sports|a sports|willow|icc|ipl|psl)\b/.test(text)) {
    return 'cricket';
  }
  if (/\b(ufc|wwe|wrestling|boxing|fight|mma|combat|bellator)\b/.test(text)) {
    return 'combat';
  }
  if (/\b(f1|formula|moto|motorsport|racing|nascar|rally)\b/.test(text)) {
    return 'motorsport';
  }
  return 'other';
}

export function filterChannels(
  channels: LiveChannelEntry[],
  options: { category?: string; query?: string; sportDivision?: SportDivision } = {},
): LiveChannelEntry[] {
  const category = options.category || 'all';
  const query = (options.query || '').trim().toLowerCase();
  const sportDivision = options.sportDivision || 'all';

  return channels.filter((ch) => {
    if (category !== 'all' && !(ch.categories || []).includes(category)) return false;
    if (sportDivision !== 'all' && classifySportDivision(ch) !== sportDivision) return false;
    if (!query) return true;
    const searchable = `${ch.name} ${(ch.alt_names || []).join(' ')} ${ch.network || ''} ${ch.country || ''}`.toLowerCase();
    return searchable.includes(query);
  });
}

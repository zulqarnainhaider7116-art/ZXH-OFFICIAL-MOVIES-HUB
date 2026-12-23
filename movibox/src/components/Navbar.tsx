import React, { useEffect } from 'react';
import {
  Clock3,
  Download,
  Film,
  Globe2,
  Heart,
  Home,
  Menu,
  Radio,
  Search,
  Sparkles,
  Trophy,
  Tv,
  X,
} from 'lucide-react';
import type { AppPage } from '../types/media';
import { ContentModeControl, type ContentMode } from './ContentModeControl';
import type { LucideIcon } from 'lucide-react';

export const CATEGORY_ITEMS: Array<[string, string]> = [
  ['Trending', 'trending'],
  ['Movies', 'movies'],
  ['Series', 'series'],
  ['Short Drama', 'shortdrama'],
  ['Anime', 'anime'],
  ['Bollywood', 'bollywood'],
  ['Hollywood', 'hollywood'],
  ['Pakistani', 'pakistani'],
  ['Korean', 'korean'],
  ['Turkish', 'turkish'],
  ['Action', 'action'],
  ['Comedy', 'comedy'],
  ['Horror', 'horror'],
  ['Midnight', 'midnight'],
  ['Adult · 18+', 'adult'],
];

export const COUNTRY_OPTIONS: Array<[string, string]> = [
  ['PK', 'Pakistan'],
  ['US', 'United States'],
  ['GB', 'United Kingdom'],
  ['IN', 'India'],
  ['TR', 'Turkey'],
  ['KR', 'South Korea'],
  ['JP', 'Japan'],
  ['CN', 'China'],
  ['BD', 'Bangladesh'],
  ['AE', 'UAE'],
  ['SA', 'Saudi Arabia'],
  ['CA', 'Canada'],
  ['AU', 'Australia'],
  ['FR', 'France'],
  ['DE', 'Germany'],
  ['ES', 'Spain'],
  ['IT', 'Italy'],
  ['BR', 'Brazil'],
  ['MX', 'Mexico'],
];

interface NavbarProps {
  page: AppPage;
  activeCategory: string;
  countryCode: string;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  onNavigate: (page: AppPage) => void;
  onSelectCategory: (key: string, label: string) => void;
  onSelectCountry: (code: string) => void;
  contentMode: ContentMode;
  onContentModeChange: (mode: ContentMode) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  page,
  activeCategory,
  countryCode,
  drawerOpen,
  setDrawerOpen,
  onNavigate,
  onSelectCategory,
  onSelectCountry,
  contentMode,
  onContentModeChange,
}) => {
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen, setDrawerOpen]);

  const primaryLinks: Array<{ label: string; key: AppPage }> = [
    { label: 'Home', key: 'home' },
    { label: 'Movies', key: 'movie' },
    { label: 'TV Series', key: 'tv' },
    { label: 'Live TV', key: 'live' },
    { label: 'Sports', key: 'sports' },
    { label: 'Search', key: 'search' },
    { label: 'Downloads', key: 'downloads' },
  ];

  const drawerLinks: Array<{ label: string; key: AppPage; icon: LucideIcon }> = [
    { label: 'Home', key: 'home', icon: Home },
    { label: 'Movies', key: 'movie', icon: Film },
    { label: 'TV Series', key: 'tv', icon: Tv },
    { label: 'Live TV', key: 'live', icon: Radio },
    { label: 'Sports', key: 'sports', icon: Trophy },
    { label: 'Search', key: 'search', icon: Search },
    { label: 'Downloads', key: 'downloads', icon: Download },
    { label: 'Short Drama', key: 'shortdrama', icon: Sparkles },
    { label: 'My List', key: 'list', icon: Heart },
    { label: 'Watch History', key: 'history', icon: Clock3 },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-white/[0.07] bg-[#07080b]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(!drawerOpen)}
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-zinc-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-red-500 lg:hidden"
            >
              {drawerOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('home')}
              aria-label="XURVYNA Home"
              className="font-display flex items-center gap-2 whitespace-nowrap text-xl font-extrabold tracking-tight text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-red-500 sm:text-2xl shrink-0"
            >
              <span className="inline-block h-5 w-1.5 rounded-full bg-red-600" aria-hidden="true" />
              <span>XURVYNA</span>
            </button>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 lg:flex xl:gap-7"
          >
            {primaryLinks.map((item) => {
              const isActive = page === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onNavigate(item.key)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-red-500 ${
                    isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className="absolute inset-x-0 -bottom-[1px] h-0.5 rounded-full bg-red-600"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
            <button
              type="button"
              onClick={() => onNavigate('search')}
              aria-label="Search catalog"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-red-500 ${
                page === 'search'
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Search size={18} />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('list')}
              aria-label="My List"
              className={`hidden h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-red-500 sm:inline-flex ${
                page === 'list'
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Heart size={16} />
              <span className="hidden xl:inline">My List</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('history')}
              aria-label="Watch History"
              className={`hidden h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-red-500 sm:inline-flex ${
                page === 'history'
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Clock3 size={16} />
              <span className="hidden xl:inline">History</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(!drawerOpen)}
              aria-label="Browse all categories"
              className="hidden h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 text-xs font-semibold text-zinc-200 whitespace-nowrap transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-red-500 lg:inline-flex"
            >
              <Menu size={15} />
              <span>Browse</span>
            </button>
          </div>
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Close navigation drawer"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
          />
          <aside
            aria-label="Navigation drawer"
            className="glass-surface-strong relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-white/10 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="font-display flex items-center gap-2 text-lg font-extrabold tracking-tight text-white">
                <span className="inline-block h-4 w-1.5 rounded-full bg-red-600" />
                <span>XURVYNA</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
              <div>
                <p className="mb-2 px-2 text-xs font-semibold tracking-wider text-zinc-400">
                  Discover
                </p>
                <div className="space-y-1">
                  {drawerLinks.map((item) => {
                    const Icon = item.icon;
                    const active = page === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          onNavigate(item.key);
                        }}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                          active
                            ? 'bg-red-600/20 text-white border border-red-500/30'
                            : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <Icon size={17} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 px-2 text-xs font-semibold tracking-wider text-zinc-400">
                  Viewing Mode
                </p>
                <ContentModeControl mode={contentMode} onModeChange={onContentModeChange} />
              </div>

              <div>
                <p className="mb-2 px-2 text-xs font-semibold tracking-wider text-zinc-400">
                  Collections & Genres
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {CATEGORY_ITEMS.filter(([, key]) => key !== 'adult' || contentMode === 'private').map(([label, key]) => {
                    const active = page === 'category' && activeCategory === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          onSelectCategory(key, label);
                        }}
                        className={`rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                          active
                            ? 'bg-white/15 text-white'
                            : 'bg-white/[0.04] text-zinc-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 px-2 text-xs font-semibold tracking-wider text-zinc-400">
                  Explore by Country
                </p>
                <div className="flex items-center gap-2">
                  <Globe2 size={16} className="shrink-0 text-zinc-400" />
                  <select
                    aria-label="Select country"
                    value={countryCode}
                    onChange={(e) => {
                      setDrawerOpen(false);
                      onSelectCountry(e.target.value);
                    }}
                    className="w-full rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-red-500 focus:outline-none"
                  >
                    {COUNTRY_OPTIONS.map(([code, name]) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="border-t border-white/[0.08] px-5 py-4 text-xs text-zinc-400">
              <div className="font-semibold text-zinc-200">ZXH OFFICIAL</div>
              <div className="mt-0.5 text-zinc-500">Powered By ZULQARNAIN X HAIDER</div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

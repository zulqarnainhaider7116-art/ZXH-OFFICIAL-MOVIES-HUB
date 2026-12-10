import React from 'react';
import type { AppPage } from '../types/media';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const links: Array<{ label: string; page: AppPage }> = [
    { label: 'Home', page: 'home' },
    { label: 'Movies', page: 'movie' },
    { label: 'TV Series', page: 'tv' },
    { label: 'Live TV', page: 'live' },
    { label: 'Sports', page: 'sports' },
    { label: 'Search', page: 'search' },
    { label: 'Downloads', page: 'downloads' },
    { label: 'My List', page: 'list' },
  ];

  return (
    <footer className="mt-16 border-t border-white/[0.07] bg-[#060709] py-12 text-sm text-zinc-400">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="space-y-2">
          <div className="font-display flex items-center gap-2 text-lg font-extrabold tracking-tight text-white">
            <span className="inline-block h-4 w-1.5 rounded-full bg-red-600" aria-hidden="true" />
            <span>XURVYNA</span>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-zinc-400">
            Powered By ZULQARNAIN X HAIDER · ZXH OFFICIAL. Cinematic streaming for movies,
            series, live television, sports, and short dramas.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-2.5">
          {links.map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => onNavigate(item.page)}
              className="text-xs font-medium text-zinc-400 transition-colors hover:text-white"
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
    </footer>
  );
};

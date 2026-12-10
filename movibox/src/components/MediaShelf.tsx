import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MediaItem } from '../types/media';
import { PosterCard } from './PosterCard';

interface MediaShelfProps {
  title: string;
  items: MediaItem[];
  onSelect: (item: MediaItem) => void;
  onViewAll?: (title: string, items: MediaItem[]) => void;
  numbered?: boolean;
}

export const MediaShelf: React.FC<MediaShelfProps> = ({
  title,
  items,
  onSelect,
  onViewAll,
  numbered = false,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (!items || items.length === 0) return null;

  const scrollBy = (direction: -1 | 1) => {
    const node = scrollerRef.current;
    if (!node) return;
    const distance = Math.max(280, node.clientWidth * 0.78);
    node.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  return (
    <section className="group/shelf relative space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
          {title}
        </h2>
        <div className="flex items-center gap-2">
          {onViewAll && (
            <button
              type="button"
              onClick={() => onViewAll(title, items)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-400 transition-colors hover:text-white whitespace-nowrap"
            >
              <span>View all</span>
              <ChevronRight size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          aria-label={`Scroll ${title} left`}
          className="glass-surface-strong absolute top-1/3 left-1 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-white opacity-0 shadow-lg transition-opacity duration-200 hover:bg-zinc-800 group-hover/shelf:opacity-100 md:inline-flex"
        >
          <ChevronLeft size={18} />
        </button>

        <div
          ref={scrollerRef}
          className="no-scrollbar flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 sm:gap-4"
        >
          {items.map((item, idx) => (
            <div
              key={`${item.media_type || 'm'}-${item.id}-${idx}`}
              className="w-[142px] shrink-0 snap-start sm:w-[164px] md:w-[180px] lg:w-[192px]"
            >
              <PosterCard
                item={item}
                onSelect={onSelect}
                rank={numbered ? idx + 1 : undefined}
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollBy(1)}
          aria-label={`Scroll ${title} right`}
          className="glass-surface-strong absolute top-1/3 right-1 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-white opacity-0 shadow-lg transition-opacity duration-200 hover:bg-zinc-800 group-hover/shelf:opacity-100 md:inline-flex"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
};

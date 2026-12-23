import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { ArticleCard, type NewsArticle } from './article-card';

interface NewsTickerProps {
  articles: NewsArticle[];
  autoScroll?: boolean;
  scrollSpeed?: number; // pixels per second (default: 25 for slow)
  isConnected?: boolean;
  className?: string;
}

export function NewsTicker({
  articles,
  autoScroll = true,
  scrollSpeed = 25, // Slow scroll: 25px/sec
  isConnected = true,
  className = '',
}: NewsTickerProps) {
  const [isPaused, setIsPaused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll effect with seamless looping
  useEffect(() => {
    if (!autoScroll || isPaused || !containerRef.current || articles.length === 0) return;

    const container = containerRef.current;
    const pixelsPerFrame = scrollSpeed / 50; // 50 frames per second

    const interval = setInterval(() => {
      container.scrollLeft += pixelsPerFrame;

      // Seamless loop: when we've scrolled past the original set of articles,
      // jump back to the start (the duplicate set makes this invisible)
      const singleSetWidth = (320 + 16) * articles.length; // card width + gap
      if (container.scrollLeft >= singleSetWidth) {
        container.scrollLeft = 0;
      }
    }, 20); // Run at 50fps

    return () => clearInterval(interval);
  }, [autoScroll, isPaused, scrollSpeed, articles.length]);

  const handleManualScroll = (direction: 'left' | 'right') => {
    if (!containerRef.current) return;

    const scrollAmount = 336; // Scroll one card width (320px) + gap (16px)
    containerRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header with controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Title */}
          <h2 className="text-xl font-bold tracking-tight uppercase text-zinc-100">
            Space News Feed
          </h2>

          {/* Connection status */}
          <div
            className="flex items-center gap-2"
            role="status"
            aria-live="polite"
            aria-label={`Feed connection status: ${isConnected ? 'Live' : 'Offline'}`}
          >
            <div
              className={`h-2 w-2 rounded-full ${
                isConnected
                  ? 'bg-cyan-500 animate-pulse'
                  : 'bg-zinc-500'
              }`}
            />
            <span className="text-xs uppercase tracking-wider text-zinc-400">
              {isConnected ? 'LIVE' : 'OFFLINE'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleManualScroll('left')}
            className="p-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-100 transition-colors"
            aria-label="Scroll left"
            type="button"
          >
            <ChevronLeft size={16} />
          </button>

          <button
            onClick={() => setIsPaused(!isPaused)}
            className="p-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-100 transition-colors"
            aria-label={isPaused ? 'Resume auto-scroll' : 'Pause auto-scroll'}
            aria-pressed={isPaused}
            type="button"
          >
            {isPaused ? <Play size={16} /> : <Pause size={16} />}
          </button>

          <button
            onClick={() => handleManualScroll('right')}
            className="p-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-100 transition-colors"
            aria-label="Scroll right"
            type="button"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Ticker container */}
      <div
        ref={containerRef}
        className="flex gap-4 overflow-x-auto scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-zinc-900 pb-2 scroll-smooth px-1"
        role="feed"
        aria-label="Space news articles feed"
        onMouseEnter={() => autoScroll && setIsPaused(true)}
        onMouseLeave={() => autoScroll && setIsPaused(false)}
      >
        {/* Render articles twice for seamless infinite scroll */}
        {articles.length > 0 ? (
          <>
            {articles.map((article) => (
              <ArticleCard key={`original-${article.id}`} article={article} />
            ))}
            {/* Duplicate set for seamless looping */}
            {articles.map((article) => (
              <ArticleCard key={`duplicate-${article.id}`} article={article} />
            ))}
          </>
        ) : (
          /* Show empty state if no articles */
          <div className="flex items-center justify-center w-full h-40 text-zinc-500">
            <p>No articles available</p>
          </div>
        )}
      </div>
    </div>
  );
}

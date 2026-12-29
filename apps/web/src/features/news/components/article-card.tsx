import { formatDistanceToNow } from 'date-fns';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';

export interface NewsArticle {
  id: string;
  title: string;
  description?: string;
  url: string;
  source: {
    name: string;
    logoUrl?: string;
  };
  publishedAt: string;
  category: 'asteroid' | 'launch' | 'mission' | 'discovery' | 'general';
  tags: string[];
}

interface ArticleCardProps {
  article: NewsArticle;
  className?: string;
}

/**
 * Get initials from source name for fallback avatar
 * Example: "NASA JPL" → "NJ", "SpaceNews" → "SN"
 */
function getInitials(name: string): string {
  const words = name.split(' ');
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

/**
 * Category badge color mapping
 */
const categoryColors = {
  asteroid: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  launch: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  mission: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  discovery: 'bg-green-500/10 text-green-400 border-green-500/20',
  general: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',
} as const;

export function ArticleCard({ article, className = '' }: ArticleCardProps) {
  const [imageError, setImageError] = useState(false);
  const categoryColor = categoryColors[article.category];

  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`
        group relative flex flex-col
        w-[320px] min-w-[320px] h-[160px]
        bg-zinc-900 border border-zinc-800 rounded-lg
        hover:border-cyan-500/50 hover:shadow-lg hover:shadow-cyan-500/10
        transition-all duration-300
        p-4
        ${className}
      `}
      role="article"
      aria-label={`Article: ${article.title} from ${article.source.name}, published ${formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true })}`}
    >
      {/* Header: Avatar + Source + Category Badge */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="h-10 w-10 rounded-full bg-zinc-800 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {article.source.logoUrl && !imageError ? (
              <img
                src={article.source.logoUrl}
                alt={article.source.name}
                className="h-full w-full object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <span className="text-sm font-bold text-zinc-400">
                {getInitials(article.source.name)}
              </span>
            )}
          </div>

          {/* Source Name + Timestamp */}
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-zinc-100 leading-tight">
              {article.source.name}
            </span>
            <time
              className="text-xs font-mono uppercase text-zinc-500 tracking-wider"
              dateTime={article.publishedAt}
            >
              {formatDistanceToNow(new Date(article.publishedAt), {
                addSuffix: true,
              })}
            </time>
          </div>
        </div>

        {/* Category Badge + External Link Icon */}
        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-1 rounded text-[10px] font-bold uppercase border ${categoryColor}`}
          >
            {article.category}
          </span>
          <ExternalLink
            size={16}
            className="text-zinc-600 group-hover:text-cyan-400 transition-colors flex-shrink-0"
          />
        </div>
      </div>

      {/* Title - Regular body text like a tweet */}
      <p className="text-[15px] font-normal text-zinc-100 group-hover:text-cyan-400 transition-colors leading-normal line-clamp-4 my-4 flex-1">
        {article.title}
      </p>

      {/* Tags */}
      {article.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {article.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 text-xs"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </a>
  );
}

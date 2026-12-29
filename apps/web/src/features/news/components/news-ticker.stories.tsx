import type { Meta, StoryObj } from '@storybook/react-vite';

import type { NewsArticle } from './article-card';
import { NewsTicker } from './news-ticker';

const meta = {
  title: 'Features/News/NewsTicker',
  component: NewsTicker,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#18181b' },
        { name: 'light', value: '#ffffff' },
      ],
    },
  },
  argTypes: {
    autoScroll: {
      control: 'boolean',
      description: 'Enable automatic horizontal scrolling',
      table: {
        defaultValue: { summary: 'true' },
      },
    },
    scrollSpeed: {
      control: { type: 'range', min: 10, max: 100, step: 5 },
      description: 'Scroll speed in pixels per second (25 = slow, 50 = medium, 75 = fast)',
      table: {
        defaultValue: { summary: '25' },
      },
    },
    isConnected: {
      control: 'boolean',
      description: 'Connection status indicator',
      table: {
        defaultValue: { summary: 'true' },
      },
    },
  },
} satisfies Meta<typeof NewsTicker>;

export default meta;
type Story = StoryObj<typeof meta>;

// Real articles fetched from RSS feeds (Space.com, NASA, SpaceNews - Nov 7, 2025)
const sampleArticles: NewsArticle[] = [
  {
    id: 'space.com-1',
    title: 'Nemesis board game review',
    url: 'https://www.space.com/entertainment/nemesis-board-game-review',
    source: {
      name: 'Space.com',
    },
    publishedAt: 'Fri, 07 Nov 2025 19:00:00 +0000',
    category: 'general',
    tags: [],
  },
  {
    id: 'space.com-2',
    title: 'Heat leaking from Saturn\'s ocean moon Enceladus bolsters its case as an abode for life',
    url: 'https://www.space.com/space-exploration/search-for-life/heat-leaking-from-saturns-moon-enceladus-strengthens-case-for-its-habitability',
    source: {
      name: 'Space.com',
    },
    publishedAt: 'Fri, 07 Nov 2025 19:00:00 +0000',
    category: 'discovery',
    tags: ['moon'],
  },
  {
    id: 'space.com-3',
    title: 'FAA restricts commercial rocket launches indefinitely due to air traffic risks from government shutdown',
    url: 'https://www.space.com/space-exploration/launches-spacecraft/faa-restricts-commercial-rocket-launches-indefinitely-due-to-air-traffic-risks-from-government-shutdown',
    source: {
      name: 'Space.com',
    },
    publishedAt: 'Fri, 07 Nov 2025 18:04:24 +0000',
    category: 'launch',
    tags: [],
  },
  {
    id: 'nasa-1',
    title: 'October\'s Night Sky Notes: Let\'s Go, LIGO!',
    url: 'https://science.nasa.gov/solar-system/skywatching/night-sky-network/octobers-night-sky-notes-lets-go-ligo/',
    source: {
      name: 'NASA',
    },
    publishedAt: 'Wed, 01 Oct 2025 02:22:25 +0000',
    category: 'discovery',
    tags: [],
  },
  {
    id: 'nasa-2',
    title: 'NASA, Blue Origin Invite Media to Attend Mars Mission Launch',
    url: 'https://www.nasa.gov/news-release/nasa-blue-origin-invite-media-to-attend-mars-mission-launch/',
    source: {
      name: 'NASA',
    },
    publishedAt: 'Tue, 30 Sep 2025 22:00:25 +0000',
    category: 'launch',
    tags: ['nasa', 'mars', 'iss'],
  },
  {
    id: 'nasa-3',
    title: 'NASA, International Partners Deepen Commitment to Artemis Accords',
    url: 'https://www.nasa.gov/news-release/nasa-international-partners-deepen-commitment-to-artemis-accords/',
    source: {
      name: 'NASA',
    },
    publishedAt: 'Tue, 30 Sep 2025 21:23:31 +0000',
    category: 'general',
    tags: ['nasa', 'mars', 'moon'],
  },
  {
    id: 'spacenews-1',
    title: 'Europe\'s lead in hyperspectral Earth observation depends on public–private partnerships',
    url: 'https://spacenews.com/europes-lead-in-hyperspectral-earth-observation-depends-on-public-private-partnerships/',
    source: {
      name: 'SpaceNews',
    },
    publishedAt: 'Fri, 07 Nov 2025 14:00:00 +0000',
    category: 'general',
    tags: [],
  },
  {
    id: 'spacenews-2',
    title: 'GHGSat continues to expand its methane-monitoring constellation',
    url: 'https://spacenews.com/ghgsat-continues-to-expand-its-methane-monitoring-constellation/',
    source: {
      name: 'SpaceNews',
    },
    publishedAt: 'Fri, 07 Nov 2025 13:00:00 +0000',
    category: 'general',
    tags: [],
  },
  {
    id: 'spacenews-3',
    title: 'Space is key to the Army\'s long march to a connected force',
    url: 'https://spacenews.com/space-is-key-to-the-armys-long-march-to-a-connected-force/',
    source: {
      name: 'SpaceNews',
    },
    publishedAt: 'Fri, 07 Nov 2025 13:00:00 +0000',
    category: 'general',
    tags: [],
  },
];

/**
 * Default ticker with all features
 * Auto-scrolls slowly (25px/sec), shows live indicator, pause on hover
 */
export const Default: Story = {
  args: {
    articles: sampleArticles,
    autoScroll: true,
    scrollSpeed: 25,
    isConnected: true,
  },
};

/**
 * Slow scroll speed (25px/sec)
 * Comfortable reading pace, good for detailed article cards
 */
export const SlowScroll: Story = {
  args: {
    articles: sampleArticles,
    autoScroll: true,
    scrollSpeed: 25,
    isConnected: true,
  },
};

/**
 * Medium scroll speed (50px/sec)
 * Balanced between readability and movement
 */
export const MediumScroll: Story = {
  args: {
    articles: sampleArticles,
    autoScroll: true,
    scrollSpeed: 50,
    isConnected: true,
  },
};

/**
 * Fast scroll speed (75px/sec)
 * Quick movement for many articles
 */
export const FastScroll: Story = {
  args: {
    articles: sampleArticles,
    autoScroll: true,
    scrollSpeed: 75,
    isConnected: true,
  },
};

/**
 * Auto-scroll disabled
 * Users must manually scroll or use controls
 */
export const ManualScrollOnly: Story = {
  args: {
    articles: sampleArticles,
    autoScroll: false,
    scrollSpeed: 25,
    isConnected: true,
  },
};

/**
 * Disconnected state
 * Shows offline indicator, still functional but no live updates
 */
export const Disconnected: Story = {
  args: {
    articles: sampleArticles,
    autoScroll: true,
    scrollSpeed: 25,
    isConnected: false,
  },
};

/**
 * Few articles (3)
 * Tests layout with minimal content
 */
export const FewArticles: Story = {
  args: {
    articles: sampleArticles.slice(0, 3),
    autoScroll: true,
    scrollSpeed: 25,
    isConnected: true,
  },
};

/**
 * Many articles (12+)
 * Tests scrolling performance with lots of content
 */
export const ManyArticles: Story = {
  args: {
    articles: [
      ...sampleArticles,
      ...sampleArticles.map((a) => ({ ...a, id: `${a.id}-duplicate` })),
    ],
    autoScroll: true,
    scrollSpeed: 25,
    isConnected: true,
  },
};

/**
 * Empty state
 * No articles available
 */
export const EmptyState: Story = {
  args: {
    articles: [],
    autoScroll: false,
    scrollSpeed: 25,
    isConnected: true,
  },
};

/**
 * Single article
 * Tests minimum viable content
 */
export const SingleArticle: Story = {
  args: {
    articles: [sampleArticles[0]],
    autoScroll: false,
    scrollSpeed: 25,
    isConnected: true,
  },
};

/**
 * All asteroid articles
 * Tests category filtering (all orange badges)
 */
export const AsteroidOnly: Story = {
  args: {
    articles: sampleArticles.filter((a) => a.category === 'asteroid'),
    autoScroll: true,
    scrollSpeed: 25,
    isConnected: true,
  },
};

/**
 * All launch articles
 * Tests category filtering (all blue badges)
 */
export const LaunchesOnly: Story = {
  args: {
    articles: sampleArticles.filter((a) => a.category === 'launch'),
    autoScroll: true,
    scrollSpeed: 25,
    isConnected: true,
  },
};

/**
 * Mixed categories
 * Shows variety of colored badges
 */
export const MixedCategories: Story = {
  args: {
    articles: sampleArticles,
    autoScroll: true,
    scrollSpeed: 25,
    isConnected: true,
  },
};

/**
 * With padding
 * Shows ticker integrated into page layout
 */
export const WithPadding: Story = {
  args: {
    articles: sampleArticles,
    autoScroll: true,
    scrollSpeed: 25,
    isConnected: true,
    className: 'p-8',
  },
};

/**
 * In dashboard context
 * Shows how ticker would appear in actual dashboard
 */
export const InDashboardContext: Story = {
  render: (args) => (
    <div className="min-h-screen bg-zinc-950 p-8">
      {/* Fake dashboard header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-100">NEO Dashboard</h1>
        <p className="text-sm text-zinc-400">November 7, 2025</p>
      </div>

      {/* Fake special event banner */}
      <div className="mb-8 p-4 bg-orange-500/10 border border-orange-500/20 rounded-lg">
        <p className="text-sm text-orange-400">
          ⚠️ Special Event: Comet 31P approaching at 1.8 AU
        </p>
      </div>

      {/* News Ticker */}
      <div className="border-t border-zinc-800 pt-8">
        <NewsTicker {...args} />
      </div>

      {/* Fake dashboard content below */}
      <div className="mt-8 grid grid-cols-3 gap-4">
        <div className="h-32 bg-zinc-900 rounded-lg border border-zinc-800" />
        <div className="h-32 bg-zinc-900 rounded-lg border border-zinc-800" />
        <div className="h-32 bg-zinc-900 rounded-lg border border-zinc-800" />
      </div>
    </div>
  ),
  args: {
    articles: sampleArticles,
    autoScroll: true,
    scrollSpeed: 25,
    isConnected: true,
  },
};

import type { Meta, StoryObj } from '@storybook/react-vite';

import { ArticleCard } from './article-card';
import type { NewsArticle } from './article-card';

const meta = {
  title: 'Features/News/ArticleCard',
  component: ArticleCard,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#18181b' },
        { name: 'light', value: '#ffffff' },
      ],
    },
  },
} satisfies Meta<typeof ArticleCard>;

export default meta;
type Story = StoryObj<typeof meta>;

// Helper to create timestamps relative to now
const hoursAgo = (hours: number): string =>
  new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

/**
 * Asteroid article with NASA JPL as source
 * Shows initials fallback (no logo URL provided)
 */
export const AsteroidArticle: Story = {
  args: {
    article: {
      id: '1',
      title: 'NASA Discovers New Potentially Hazardous Asteroid Approaching Earth in 2025',
      description:
        "Scientists at NASA's Jet Propulsion Laboratory have identified a new near-Earth object that will make a close approach to our planet next year. The asteroid, designated 2024 QX14, poses no immediate threat but will be closely monitored.",
      url: 'https://www.nasa.gov/asteroid-2024',
      source: {
        name: 'NASA JPL',
        // No logoUrl - will show "NJ" initials
      },
      publishedAt: hoursAgo(2),
      category: 'asteroid',
      tags: ['asteroid', 'neo', 'potentially-hazardous'],
    },
  },
};

/**
 * Asteroid article with logo
 * This one has a source logo URL
 */
export const AsteroidWithLogo: Story = {
  args: {
    article: {
      id: '2',
      title: 'Newly Discovered Asteroid to Pass Within Moon\'s Orbit Next Week',
      description:
        'Astronomers have detected a small asteroid, designated 2025 AB, that will safely pass between Earth and the Moon on Tuesday, marking one of the closest approaches this year without posing any danger.',
      url: 'https://www.nasa.gov/asteroid-close-approach',
      source: {
        name: 'NASA JPL',
        logoUrl: 'https://www.nasa.gov/wp-content/themes/nasa/assets/images/nasa-logo.svg',
      },
      publishedAt: hoursAgo(3),
      category: 'asteroid',
      tags: ['asteroid', 'close-approach', 'neo'],
    },
  },
};

/**
 * SpaceX launch article
 * Shows blue "LAUNCH" category badge
 */
export const SpaceXLaunch: Story = {
  args: {
    article: {
      id: '3',
      title: 'SpaceX Successfully Launches 23 Starlink Satellites from Cape Canaveral',
      description:
        "A Falcon 9 rocket lifted off from Florida's Space Coast carrying another batch of internet satellites into low Earth orbit. The first stage booster successfully landed on a drone ship in the Atlantic Ocean.",
      url: 'https://www.spacex.com/launches',
      source: {
        name: 'SpaceNews',
        // No logo - will show "SN" initials
      },
      publishedAt: hoursAgo(1),
      category: 'launch',
      tags: ['spacex', 'starlink', 'falcon9'],
    },
  },
};

/**
 * ESA mission article
 * Shows purple "MISSION" category badge
 */
export const ESAMission: Story = {
  args: {
    article: {
      id: '4',
      title: 'European Space Agency Confirms Juice Mission On Track for Jupiter',
      description:
        "ESA's Jupiter Icy Moons Explorer (Juice) has completed a critical trajectory correction burn and remains on course for its 2031 arrival at the gas giant. The spacecraft will study Jupiter's three large ocean-bearing moons.",
      url: 'https://www.esa.int/juice',
      source: {
        name: 'ESA',
      },
      publishedAt: hoursAgo(5),
      category: 'mission',
      tags: ['juice', 'jupiter', 'esa'],
    },
  },
};

/**
 * Discovery article
 * Shows green "DISCOVERY" category badge
 */
export const NewDiscovery: Story = {
  args: {
    article: {
      id: '5',
      title: 'James Webb Telescope Detects Water Vapor on Distant Exoplanet',
      description:
        'NASA\'s James Webb Space Telescope has detected definitive signs of water vapor in the atmosphere of exoplanet K2-18b, located 120 light-years away. This marks a significant step in the search for potentially habitable worlds.',
      url: 'https://www.nasa.gov/webb-discovery',
      source: {
        name: 'NASA',
      },
      publishedAt: hoursAgo(4),
      category: 'discovery',
      tags: ['jwst', 'exoplanet', 'water'],
    },
  },
};

/**
 * General space news
 * Shows gray "GENERAL" category badge
 */
export const GeneralNews: Story = {
  args: {
    article: {
      id: '6',
      title: 'International Space Station Receives New Crew Members via Crew Dragon',
      description:
        'Four astronauts arrived at the International Space Station aboard a SpaceX Crew Dragon spacecraft, bringing the orbital laboratory\'s crew to its full complement of seven members. The crew will conduct hundreds of experiments during their six-month stay.',
      url: 'https://www.space.com/iss-crew',
      source: {
        name: 'Space.com',
      },
      publishedAt: hoursAgo(6),
      category: 'general',
      tags: ['iss', 'crew-dragon', 'astronauts'],
    },
  },
};

/**
 * Long title that needs truncation
 * Tests line-clamp-2 on title
 */
export const LongTitle: Story = {
  args: {
    article: {
      id: '7',
      title:
        'NASA and ESA Announce Collaborative Mission to Study Potentially Hazardous Near-Earth Asteroids with Advanced Detection Systems and International Cooperation Framework',
      description:
        'This article has a very long title that should be truncated to two lines with an ellipsis. The description should also show properly below it.',
      url: 'https://www.nasa.gov/long-title',
      source: {
        name: 'NASA',
      },
      publishedAt: hoursAgo(1),
      category: 'asteroid',
      tags: ['nasa', 'esa', 'collaboration'],
    },
  },
};

/**
 * No description provided
 * Tests layout without excerpt text
 */
export const NoDescription: Story = {
  args: {
    article: {
      id: '8',
      title: 'Breaking: Meteor Shower Peaks Tonight Over North America',
      url: 'https://www.space.com/meteor-shower',
      source: {
        name: 'Space.com',
      },
      publishedAt: hoursAgo(0.5),
      category: 'general',
      tags: ['meteor-shower', 'perseids'],
    },
  },
};

/**
 * No tags provided
 * Tests layout without tag section
 */
export const NoTags: Story = {
  args: {
    article: {
      id: '9',
      title: 'Hubble Telescope Captures Stunning Image of Distant Galaxy',
      description:
        'The Hubble Space Telescope has captured a breathtaking new image of a spiral galaxy located 50 million light-years away, revealing intricate details of its structure and star-forming regions.',
      url: 'https://www.nasa.gov/hubble',
      source: {
        name: 'NASA',
      },
      publishedAt: hoursAgo(8),
      category: 'discovery',
      tags: [],
    },
  },
};

/**
 * Many tags (only shows first 3)
 * Tests tag limit
 */
export const ManyTags: Story = {
  args: {
    article: {
      id: '10',
      title: 'Comprehensive Study of Near-Earth Objects Released',
      description:
        'A new comprehensive study analyzing decades of asteroid data has been published, providing insights into the composition, trajectories, and potential threats of near-Earth objects.',
      url: 'https://www.nasa.gov/neo-study',
      source: {
        name: 'NASA JPL',
      },
      publishedAt: hoursAgo(12),
      category: 'asteroid',
      tags: [
        'asteroid',
        'neo',
        'study',
        'research',
        'composition',
        'trajectory',
        'threat-assessment',
      ],
    },
  },
};

/**
 * Just published (< 1 hour)
 * Shows "X minutes ago" instead of hours
 */
export const JustPublished: Story = {
  args: {
    article: {
      id: '11',
      title: 'BREAKING: Unexpected Solar Flare Detected by NASA Satellites',
      description:
        'NASA\'s Solar Dynamics Observatory has detected an unexpected X-class solar flare erupting from the Sun. Authorities are monitoring potential impacts on Earth\'s magnetic field and satellite communications.',
      url: 'https://www.nasa.gov/solar-flare',
      source: {
        name: 'NASA',
      },
      publishedAt: hoursAgo(0.25), // 15 minutes ago
      category: 'general',
      tags: ['solar-flare', 'space-weather', 'sun'],
    },
  },
};

/**
 * Old article (24+ hours)
 * Shows "X days ago"
 */
export const OldArticle: Story = {
  args: {
    article: {
      id: '12',
      title: 'Historic Mars Rover Discovery from Last Week',
      description:
        'Last week, NASA\'s Perseverance rover made a significant discovery on Mars, finding organic molecules in ancient rock samples that could indicate past microbial life.',
      url: 'https://www.nasa.gov/mars-rover',
      source: {
        name: 'NASA JPL',
      },
      publishedAt: hoursAgo(168), // 7 days ago
      category: 'discovery',
      tags: ['mars', 'perseverance', 'astrobiology'],
    },
  },
};

/**
 * Source with failed logo image
 * Tests image error fallback to initials
 */
export const BrokenLogoFallback: Story = {
  args: {
    article: {
      id: '13',
      title: 'Testing Image Error Handling with Invalid Logo URL',
      description:
        'This article has an invalid logo URL to test the fallback behavior. It should show initials "MC" for "Minor Planet Center" instead of a broken image.',
      url: 'https://www.example.com',
      source: {
        name: 'Minor Planet Center',
        logoUrl: 'https://invalid-url-that-will-fail.com/logo.png',
      },
      publishedAt: hoursAgo(2),
      category: 'asteroid',
      tags: ['testing', 'fallback'],
    },
  },
};

/**
 * Multiple cards in a row
 * Shows how cards look side-by-side in ticker
 */
export const MultipleCards: Story = {
  render: () => (
    <div className="flex gap-4 overflow-x-auto pb-4">
      <ArticleCard article={(AsteroidArticle.args as any).article} />
      <ArticleCard article={(SpaceXLaunch.args as any).article} />
      <ArticleCard article={(ESAMission.args as any).article} />
      <ArticleCard article={(NewDiscovery.args as any).article} />
    </div>
  ),
};

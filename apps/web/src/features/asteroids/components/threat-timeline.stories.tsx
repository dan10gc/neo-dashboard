import type { Meta, StoryObj } from '@storybook/react-vite';

import { ThreatTimeline } from './threat-timeline';
import type { ThreatEvent } from './threat-timeline';

const meta = {
  title: 'Features/Asteroids/ThreatTimeline',
  component: ThreatTimeline,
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
} satisfies Meta<typeof ThreatTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

// Helper to generate dates relative to today
const daysFromNow = (days: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
};

/**
 * Realistic historical and future events
 * Based on actual NEO approaches
 */
const realisticEvents: ThreatEvent[] = [
  // Past events (historical)
  {
    id: '1',
    asteroidName: '2023 BU',
    date: daysFromNow(-287), // ~9.5 months ago
    missDistance: { value: 3600, unit: 'km' },
    size: { min: 3.5, max: 8.5, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'monitor',
  },
  {
    id: '2',
    asteroidName: '2024 MK',
    date: daysFromNow(-155), // ~5 months ago
    missDistance: { value: 290000, unit: 'km' },
    size: { min: 120, max: 260, unit: 'meters' },
    isPotentiallyHazardous: true,
    threatLevel: 'concern',
  },
  {
    id: '3',
    asteroidName: '2024 ON',
    date: daysFromNow(-90), // ~3 months ago
    missDistance: { value: 620000, unit: 'km' },
    size: { min: 200, max: 450, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'monitor',
  },
  {
    id: '4',
    asteroidName: '2024 PT5',
    date: daysFromNow(-60), // ~2 months ago
    missDistance: { value: 4.5, unit: 'LD' },
    size: { min: 10, max: 20, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'safe',
  },
  {
    id: '5',
    asteroidName: '2025 RR2',
    date: daysFromNow(-30), // ~1 month ago
    missDistance: { value: 185000, unit: 'km' },
    size: { min: 67, max: 150, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'monitor',
  },
  {
    id: '6',
    asteroidName: '2025 AB1',
    date: daysFromNow(-7), // 1 week ago
    missDistance: { value: 12, unit: 'LD' },
    size: { min: 30, max: 70, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'safe',
  },

  // Recent past
  {
    id: '7',
    asteroidName: '2025 CD3',
    date: daysFromNow(-3),
    missDistance: { value: 420000, unit: 'km' },
    size: { min: 45, max: 100, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'safe',
  },

  // Near future
  {
    id: '8',
    asteroidName: '2025 DF7',
    date: daysFromNow(5),
    missDistance: { value: 6.8, unit: 'LD' },
    size: { min: 25, max: 55, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'safe',
  },
  {
    id: '9',
    asteroidName: '2025 EK',
    date: daysFromNow(12),
    missDistance: { value: 145000, unit: 'km' },
    size: { min: 88, max: 195, unit: 'meters' },
    isPotentiallyHazardous: true,
    threatLevel: 'concern',
  },
  {
    id: '10',
    asteroidName: '2025 FG2',
    date: daysFromNow(25),
    missDistance: { value: 15, unit: 'LD' },
    size: { min: 12, max: 28, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'safe',
  },

  // Future events (1-6 months out)
  {
    id: '11',
    asteroidName: '2025 GH1',
    date: daysFromNow(45),
    missDistance: { value: 350000, unit: 'km' },
    size: { min: 155, max: 340, unit: 'meters' },
    isPotentiallyHazardous: true,
    threatLevel: 'warning',
  },
  {
    id: '12',
    asteroidName: '2025 HJ5',
    date: daysFromNow(70),
    missDistance: { value: 22, unit: 'LD' },
    size: { min: 40, max: 90, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'safe',
  },
  {
    id: '13',
    asteroidName: '2025 IK3',
    date: daysFromNow(105),
    missDistance: { value: 580000, unit: 'km' },
    size: { min: 210, max: 470, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'monitor',
  },
  {
    id: '14',
    asteroidName: '2025 JL9',
    date: daysFromNow(130),
    missDistance: { value: 95000, unit: 'km' },
    size: { min: 110, max: 250, unit: 'meters' },
    isPotentiallyHazardous: true,
    threatLevel: 'warning',
  },
  {
    id: '15',
    asteroidName: '2025 KM2',
    date: daysFromNow(165),
    missDistance: { value: 32, unit: 'LD' },
    size: { min: 18, max: 40, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'safe',
  },

  // Far future (6+ months)
  {
    id: '16',
    asteroidName: '2026 LN4',
    date: daysFromNow(210),
    missDistance: { value: 425000, unit: 'km' },
    size: { min: 190, max: 420, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'monitor',
  },
  {
    id: '17',
    asteroidName: '2026 MO8',
    date: daysFromNow(255),
    missDistance: { value: 0.08, unit: 'AU' },
    size: { min: 75, max: 165, unit: 'meters' },
    isPotentiallyHazardous: false,
    threatLevel: 'safe',
  },
  {
    id: '18',
    asteroidName: 'Apophis',
    date: daysFromNow(1252), // April 13, 2029
    missDistance: { value: 31600, unit: 'km' },
    size: { min: 310, max: 340, unit: 'meters' },
    isPotentiallyHazardous: true,
    threatLevel: 'critical',
  },
];

/**
 * Default view - Shows realistic timeline with past and future events
 */
export const Default: Story = {
  args: {
    events: realisticEvents,
    initialZoom: 'year',
  },
};

/**
 * Month view - Better for seeing detail over shorter periods
 */
export const MonthView: Story = {
  args: {
    events: realisticEvents,
    initialZoom: 'month',
  },
};

/**
 * Week view - Detailed view of nearby events
 */
export const WeekView: Story = {
  args: {
    events: realisticEvents.filter(e => {
      const date = new Date(e.date);
      const today = new Date();
      const diffDays = Math.abs((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays <= 60; // Only show events within 2 months
    }),
    initialZoom: 'week',
  },
};

/**
 * Day view - Maximum zoom for precise viewing
 */
export const DayView: Story = {
  args: {
    events: realisticEvents.filter(e => {
      const date = new Date(e.date);
      const today = new Date();
      const diffDays = Math.abs((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays <= 30; // Only show events within 1 month
    }),
    initialZoom: 'day',
  },
};

/**
 * Critical events only - High threat asteroids
 */
export const CriticalEventsOnly: Story = {
  args: {
    events: [
      {
        id: 'c1',
        asteroidName: 'Apophis',
        date: daysFromNow(1252), // April 13, 2029
        missDistance: { value: 31600, unit: 'km' },
        size: { min: 310, max: 340, unit: 'meters' },
        isPotentiallyHazardous: true,
        threatLevel: 'critical',
      },
      {
        id: 'c2',
        asteroidName: '2025 XT1',
        date: daysFromNow(180),
        missDistance: { value: 42000, unit: 'km' },
        size: { min: 280, max: 620, unit: 'meters' },
        isPotentiallyHazardous: true,
        threatLevel: 'critical',
      },
      {
        id: 'c3',
        asteroidName: '2026 YR3',
        date: daysFromNow(420),
        missDistance: { value: 55000, unit: 'km' },
        size: { min: 450, max: 980, unit: 'meters' },
        isPotentiallyHazardous: true,
        threatLevel: 'critical',
      },
    ],
    initialZoom: 'year',
  },
};

/**
 * Busy period - Many events clustered together
 */
export const BusyPeriod: Story = {
  args: {
    events: [
      {
        id: 'b1',
        asteroidName: '2025 AA1',
        date: daysFromNow(10),
        missDistance: { value: 8, unit: 'LD' },
        size: { min: 15, max: 35, unit: 'meters' },
        isPotentiallyHazardous: false,
        threatLevel: 'safe',
      },
      {
        id: 'b2',
        asteroidName: '2025 AB2',
        date: daysFromNow(12),
        missDistance: { value: 12, unit: 'LD' },
        size: { min: 22, max: 48, unit: 'meters' },
        isPotentiallyHazardous: false,
        threatLevel: 'safe',
      },
      {
        id: 'b3',
        asteroidName: '2025 AC3',
        date: daysFromNow(13),
        missDistance: { value: 180000, unit: 'km' },
        size: { min: 88, max: 195, unit: 'meters' },
        isPotentiallyHazardous: true,
        threatLevel: 'concern',
      },
      {
        id: 'b4',
        asteroidName: '2025 AD4',
        date: daysFromNow(15),
        missDistance: { value: 5, unit: 'LD' },
        size: { min: 10, max: 22, unit: 'meters' },
        isPotentiallyHazardous: false,
        threatLevel: 'safe',
      },
      {
        id: 'b5',
        asteroidName: '2025 AE5',
        date: daysFromNow(17),
        missDistance: { value: 350000, unit: 'km' },
        size: { min: 145, max: 320, unit: 'meters' },
        isPotentiallyHazardous: true,
        threatLevel: 'warning',
      },
      {
        id: 'b6',
        asteroidName: '2025 AF6',
        date: daysFromNow(18),
        missDistance: { value: 18, unit: 'LD' },
        size: { min: 28, max: 62, unit: 'meters' },
        isPotentiallyHazardous: false,
        threatLevel: 'safe',
      },
      {
        id: 'b7',
        asteroidName: '2025 AG7',
        date: daysFromNow(20),
        missDistance: { value: 9, unit: 'LD' },
        size: { min: 18, max: 40, unit: 'meters' },
        isPotentiallyHazardous: false,
        threatLevel: 'safe',
      },
    ],
    initialZoom: 'week',
  },
};

/**
 * Empty state - No events
 */
export const EmptyState: Story = {
  args: {
    events: [],
    initialZoom: 'year',
  },
};

/**
 * Single event - Minimal example
 */
export const SingleEvent: Story = {
  args: {
    events: [
      {
        id: 's1',
        asteroidName: '2025 Demo',
        date: daysFromNow(30),
        missDistance: { value: 0.15, unit: 'AU' },
        size: { min: 125, max: 280, unit: 'meters' },
        isPotentiallyHazardous: false,
        threatLevel: 'monitor',
      },
    ],
    initialZoom: 'month',
  },
};

/**
 * Historical view - Events from the past year
 */
export const HistoricalView: Story = {
  args: {
    events: realisticEvents.filter(e => new Date(e.date) < new Date()),
    initialZoom: 'year',
  },
};

/**
 * Future view - Upcoming events only
 */
export const FutureView: Story = {
  args: {
    events: realisticEvents.filter(e => new Date(e.date) > new Date()),
    initialZoom: 'year',
  },
};

/**
 * All threat levels - Shows variety of threat classifications
 */
export const AllThreatLevels: Story = {
  args: {
    events: [
      {
        id: 't1',
        asteroidName: 'Safe Example',
        date: daysFromNow(10),
        missDistance: { value: 45, unit: 'LD' },
        size: { min: 8, max: 18, unit: 'meters' },
        isPotentiallyHazardous: false,
        threatLevel: 'safe',
      },
      {
        id: 't2',
        asteroidName: 'Monitor Example',
        date: daysFromNow(30),
        missDistance: { value: 650000, unit: 'km' },
        size: { min: 125, max: 280, unit: 'meters' },
        isPotentiallyHazardous: false,
        threatLevel: 'monitor',
      },
      {
        id: 't3',
        asteroidName: 'Concern Example',
        date: daysFromNow(60),
        missDistance: { value: 250000, unit: 'km' },
        size: { min: 165, max: 370, unit: 'meters' },
        isPotentiallyHazardous: true,
        threatLevel: 'concern',
      },
      {
        id: 't4',
        asteroidName: 'Warning Example',
        date: daysFromNow(90),
        missDistance: { value: 85000, unit: 'km' },
        size: { min: 220, max: 490, unit: 'meters' },
        isPotentiallyHazardous: true,
        threatLevel: 'warning',
      },
      {
        id: 't5',
        asteroidName: 'Critical Example',
        date: daysFromNow(120),
        missDistance: { value: 38000, unit: 'km' },
        size: { min: 340, max: 750, unit: 'meters' },
        isPotentiallyHazardous: true,
        threatLevel: 'critical',
      },
    ],
    initialZoom: 'year',
  },
};

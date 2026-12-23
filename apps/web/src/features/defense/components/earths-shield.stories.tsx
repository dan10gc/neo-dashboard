import type { Meta, StoryObj } from '@storybook/react-vite';

import { EarthsShield } from './earths-shield';
import type { DefenseMission, DefenseStats, DetectionFacility } from './earths-shield';

const meta = {
  title: 'Features/Defense/EarthsShield',
  component: EarthsShield,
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
} satisfies Meta<typeof EarthsShield>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Real detection facilities from around the world
 */
const realFacilities: DetectionFacility[] = [
  {
    id: '1',
    name: 'Pan-STARRS',
    location: 'Haleakala Observatory, Hawaii',
    coordinates: { lat: 20.7081, lng: -156.2571 },
    type: 'survey',
    status: 'active',
    discoveries: 1500,
    description:
      'Panoramic Survey Telescope and Rapid Response System. One of the most productive NEO discovery systems, using wide-field telescopes to scan the sky nightly.',
    website: 'https://panstarrs.stsci.edu/',
  },
  {
    id: '2',
    name: 'ATLAS',
    location: 'Multiple sites, Hawaii & South Africa',
    coordinates: { lat: 19.5429, lng: -155.5762 },
    type: 'survey',
    status: 'active',
    discoveries: 800,
    description:
      'Asteroid Terrestrial-impact Last Alert System. Designed to provide early warning of asteroid impacts, scanning the entire sky every 24 hours.',
    website: 'https://fallingstar.com/',
  },
  {
    id: '3',
    name: 'Catalina Sky Survey',
    location: 'Mount Lemmon, Arizona',
    coordinates: { lat: 32.4427, lng: -110.7892 },
    type: 'survey',
    status: 'active',
    discoveries: 7000,
    description:
      'One of the most successful NEO discovery programs. Has discovered more Near-Earth Objects than any other survey project, including many potentially hazardous asteroids.',
    website: 'https://catalina.lpl.arizona.edu/',
  },
  {
    id: '4',
    name: 'Goldstone Solar System Radar',
    location: 'Mojave Desert, California',
    coordinates: { lat: 35.2265, lng: -116.8896 },
    type: 'radar',
    status: 'active',
    discoveries: 350,
    description:
      'NASA\'s Deep Space Network radar facility. Provides high-precision measurements of asteroid sizes, shapes, and orbits, crucial for impact risk assessment.',
    website: 'https://gssr.jpl.nasa.gov/',
  },
  {
    id: '5',
    name: 'Arecibo Observatory',
    location: 'Arecibo, Puerto Rico',
    coordinates: { lat: 18.3464, lng: -66.7528 },
    type: 'radar',
    status: 'inactive',
    discoveries: 1200,
    description:
      'Once the world\'s most powerful planetary radar system. Collapsed in December 2020. Made crucial contributions to asteroid characterization and planetary defense.',
    website: 'https://www.naic.edu/',
  },
  {
    id: '6',
    name: 'NEO Surveyor',
    location: 'Space-based (planned)',
    coordinates: { lat: 0, lng: 0 },
    type: 'telescope',
    status: 'maintenance',
    discoveries: 0,
    description:
      'NASA\'s next-generation space-based infrared telescope dedicated to discovering potentially hazardous asteroids. Planned launch in 2027. Expected to find 90% of NEOs larger than 140 meters.',
    website: 'https://www.jpl.nasa.gov/missions/neo-surveyor/',
  },
  {
    id: '7',
    name: 'Vera C. Rubin Observatory',
    location: 'Cerro Pachón, Chile',
    coordinates: { lat: -30.2444, lng: -70.7494 },
    type: 'survey',
    status: 'maintenance',
    discoveries: 0,
    description:
      'Large Synoptic Survey Telescope (LSST). Expected to revolutionize NEO discovery when operational in 2025, with capacity to detect thousands of new objects weekly.',
    website: 'https://rubinobservatory.org/',
  },
];

/**
 * Real planetary defense missions
 */
const realMissions: DefenseMission[] = [
  {
    id: '1',
    name: 'DART',
    agency: 'NASA',
    launchDate: '2021-11-24',
    status: 'completed',
    target: 'Dimorphos',
    objective: 'Kinetic impactor test',
    description:
      'Double Asteroid Redirection Test. Successfully impacted the asteroid moon Dimorphos on September 26, 2022, demonstrating the kinetic impactor technique for planetary defense. Changed the orbital period by 33 minutes, proving we can deflect asteroids.',
    website: 'https://dart.jhuapl.edu/',
  },
  {
    id: '2',
    name: 'Hera',
    agency: 'ESA',
    launchDate: '2024-10-07',
    status: 'in-progress',
    target: 'Dimorphos',
    objective: 'Post-impact assessment',
    description:
      'European Space Agency follow-up mission to DART. Will conduct detailed study of the Didymos binary system and measure the crater left by DART impact. Expected to arrive in 2026 to provide crucial data for future deflection missions.',
    website: 'https://www.esa.int/Safety_Security/Hera',
  },
  {
    id: '3',
    name: 'OSIRIS-REx',
    agency: 'NASA',
    launchDate: '2016-09-08',
    status: 'completed',
    target: 'Bennu',
    objective: 'Sample return',
    description:
      'Origins, Spectral Interpretation, Resource Identification, and Security–Regolith Explorer. Successfully returned samples from asteroid Bennu in September 2023. Provided crucial data about asteroid composition and structure for planetary defense planning.',
    website: 'https://science.nasa.gov/mission/osiris-rex/',
  },
  {
    id: '4',
    name: 'NEO Surveyor',
    agency: 'NASA',
    launchDate: '2027-06-01',
    status: 'planned',
    objective: 'NEO detection',
    description:
      'Space-based infrared telescope mission dedicated to discovering and characterizing potentially hazardous Near-Earth Objects. Will significantly accelerate the discovery of NEOs larger than 140 meters, meeting Congressional mandate to find 90% of such objects.',
    website: 'https://www.jpl.nasa.gov/missions/neo-surveyor/',
  },
  {
    id: '5',
    name: 'Apophis Reconnaissance',
    agency: 'NASA (proposed)',
    launchDate: '2028-04-01',
    status: 'planned',
    target: 'Apophis',
    objective: 'Close flyby observation',
    description:
      'Proposed mission to study asteroid Apophis during its historic close approach to Earth in April 2029. Would provide unprecedented data on how Earth\'s gravity affects asteroid structure and orbit, crucial for planetary defense planning.',
  },
  {
    id: '6',
    name: 'Deep Impact',
    agency: 'NASA',
    launchDate: '2005-01-12',
    status: 'completed',
    target: 'Tempel 1 (comet)',
    objective: 'Impact experiment',
    description:
      'Successfully impacted comet Tempel 1 in 2005, demonstrating the ability to hit a small celestial body with a high-speed projectile. Provided valuable data on impact dynamics and comet composition relevant to planetary defense.',
    website: 'https://solarsystem.nasa.gov/missions/deep-impact/',
  },
];

/**
 * Current stats
 */
const currentStats: DefenseStats = {
  totalDiscoveries: 34000, // Approximate number of known NEOs as of 2024
  activeFacilities: 5,
  activeMissions: 3,
  daysWithoutImpact: 4383, // Days since Chelyabinsk meteor (Feb 15, 2013)
  lastDetection: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(), // 12 hours ago
};

/**
 * Default view with all real data
 */
export const Default: Story = {
  args: {
    facilities: realFacilities,
    missions: realMissions,
    stats: currentStats,
  },
};

/**
 * Stats view only
 */
export const StatsView: Story = {
  args: {
    facilities: realFacilities,
    missions: realMissions,
    stats: currentStats,
  },
};

/**
 * Active facilities only
 */
export const ActiveFacilitiesOnly: Story = {
  args: {
    facilities: realFacilities.filter(f => f.status === 'active'),
    missions: realMissions,
    stats: {
      ...currentStats,
      activeFacilities: realFacilities.filter(f => f.status === 'active').length,
    },
  },
};

/**
 * Active missions only
 */
export const ActiveMissionsOnly: Story = {
  args: {
    facilities: realFacilities,
    missions: realMissions.filter(m => m.status === 'in-progress' || m.status === 'planned'),
    stats: {
      ...currentStats,
      activeMissions: realMissions.filter(m => m.status === 'in-progress' || m.status === 'planned').length,
    },
  },
};

/**
 * Space-based systems
 */
export const SpaceBasedSystems: Story = {
  args: {
    facilities: realFacilities.filter(f => f.location.includes('Space') || f.name.includes('Surveyor') || f.name.includes('Rubin')),
    missions: realMissions.filter(m => m.objective.includes('detection') || m.target),
    stats: currentStats,
  },
};

/**
 * Radar systems only
 */
export const RadarSystems: Story = {
  args: {
    facilities: realFacilities.filter(f => f.type === 'radar'),
    missions: realMissions,
    stats: {
      ...currentStats,
      activeFacilities: realFacilities.filter(f => f.type === 'radar' && f.status === 'active').length,
    },
  },
};

/**
 * Survey telescopes only
 */
export const SurveyTelescopes: Story = {
  args: {
    facilities: realFacilities.filter(f => f.type === 'survey'),
    missions: realMissions,
    stats: {
      ...currentStats,
      activeFacilities: realFacilities.filter(f => f.type === 'survey' && f.status === 'active').length,
    },
  },
};

/**
 * Completed missions
 */
export const CompletedMissions: Story = {
  args: {
    facilities: realFacilities,
    missions: realMissions.filter(m => m.status === 'completed'),
    stats: currentStats,
  },
};

/**
 * Future planned missions
 */
export const PlannedMissions: Story = {
  args: {
    facilities: realFacilities.filter(f => f.status === 'maintenance' || f.discoveries === 0),
    missions: realMissions.filter(m => m.status === 'planned'),
    stats: {
      ...currentStats,
      activeMissions: realMissions.filter(m => m.status === 'planned').length,
    },
  },
};

/**
 * Critical infrastructure (active only)
 */
export const CriticalInfrastructure: Story = {
  args: {
    facilities: realFacilities.filter(f => f.status === 'active' && f.discoveries > 500),
    missions: realMissions.filter(m => m.status === 'in-progress'),
    stats: {
      ...currentStats,
      activeFacilities: realFacilities.filter(f => f.status === 'active' && f.discoveries > 500).length,
      activeMissions: realMissions.filter(m => m.status === 'in-progress').length,
    },
  },
};

/**
 * Empty state - No data
 */
export const EmptyState: Story = {
  args: {
    facilities: [],
    missions: [],
    stats: {
      totalDiscoveries: 0,
      activeFacilities: 0,
      activeMissions: 0,
      daysWithoutImpact: 0,
      lastDetection: new Date().toISOString(),
    },
  },
};

/**
 * High alert scenario
 */
export const HighAlertScenario: Story = {
  args: {
    facilities: realFacilities,
    missions: realMissions,
    stats: {
      totalDiscoveries: 34000,
      activeFacilities: 7,
      activeMissions: 5,
      daysWithoutImpact: 4383,
      lastDetection: new Date(Date.now() - 1000 * 60 * 5).toISOString(), // 5 minutes ago
    },
  },
};

/**
 * Historical (inactive systems)
 */
export const HistoricalSystems: Story = {
  args: {
    facilities: realFacilities.filter(f => f.status === 'inactive'),
    missions: realMissions.filter(m => m.status === 'completed'),
    stats: {
      totalDiscoveries: 1200,
      activeFacilities: 0,
      activeMissions: 0,
      daysWithoutImpact: 4383,
      lastDetection: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(), // 30 days ago
    },
  },
};

import type { Meta, StoryObj } from '@storybook/react-vite';

import { MissionsTimeline } from './missions-timeline';
import type { DefenseMission } from './missions-timeline';

const meta = {
  title: 'Features/Defense/MissionsTimeline',
  component: MissionsTimeline,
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
} satisfies Meta<typeof MissionsTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Real planetary defense missions with actual updates
 */
const realMissions: DefenseMission[] = [
  {
    id: '1',
    name: 'Deep Impact',
    agency: 'NASA',
    launchDate: '2005-01-12',
    endDate: '2013-09-20',
    status: 'completed',
    target: 'Tempel 1 (comet)',
    objective: 'Impact experiment',
    description:
      'Successfully impacted comet Tempel 1 in 2005, demonstrating the ability to hit a small celestial body with a high-speed projectile. Provided valuable data on impact dynamics and comet composition relevant to planetary defense.',
    website: 'https://solarsystem.nasa.gov/missions/deep-impact/',
    updates: [
      {
        id: 'di-1',
        date: '2005-07-04',
        type: 'milestone',
        title: 'Successful Impact on Tempel 1',
        description: 'Impactor successfully struck comet Tempel 1, creating a crater and releasing subsurface material for analysis.',
        source: 'NASA JPL',
      },
      {
        id: 'di-2',
        date: '2005-07-05',
        type: 'news',
        title: 'Mission Declared a Success',
        description: 'NASA declares Deep Impact mission a complete success after analyzing impact data and imagery.',
        source: 'NASA',
      },
      {
        id: 'di-3',
        date: '2007-07-03',
        type: 'status-change',
        title: 'Extended Mission Approved',
        description: 'Mission extended to study other comets under the name EPOXI.',
        source: 'NASA',
      },
    ],
  },
  {
    id: '2',
    name: 'OSIRIS-REx',
    agency: 'NASA',
    launchDate: '2016-09-08',
    endDate: '2023-09-24',
    status: 'completed',
    target: 'Bennu',
    objective: 'Sample return',
    description:
      'Origins, Spectral Interpretation, Resource Identification, and Security–Regolith Explorer. Successfully returned samples from asteroid Bennu in September 2023. Provided crucial data about asteroid composition and structure for planetary defense planning.',
    website: 'https://science.nasa.gov/mission/osiris-rex/',
    updates: [
      {
        id: 'or-1',
        date: '2018-12-03',
        type: 'milestone',
        title: 'Arrived at Bennu',
        description: 'OSIRIS-REx successfully entered orbit around asteroid Bennu after 2-year journey.',
        source: 'NASA',
      },
      {
        id: 'or-2',
        date: '2020-10-20',
        type: 'milestone',
        title: 'Sample Collection Success',
        description: 'Successfully performed TAG (Touch-And-Go) maneuver, collecting over 60 grams of asteroid material.',
        source: 'NASA JPL',
      },
      {
        id: 'or-3',
        date: '2021-05-10',
        type: 'status-change',
        title: 'Departure from Bennu',
        description: 'Spacecraft departed Bennu, beginning 2.5-year journey back to Earth.',
        source: 'NASA',
      },
      {
        id: 'or-4',
        date: '2023-09-24',
        type: 'milestone',
        title: 'Sample Capsule Returns to Earth',
        description: 'Sample capsule successfully landed in Utah desert, marking mission completion. Largest asteroid sample ever returned to Earth.',
        source: 'NASA',
        url: 'https://www.nasa.gov/osiris-rex',
      },
      {
        id: 'or-5',
        date: '2023-10-11',
        type: 'news',
        title: 'Sample Analysis Begins',
        description: 'Scientists begin detailed analysis of Bennu samples, revealing insights into asteroid composition and early solar system.',
        source: 'NASA',
      },
    ],
  },
  {
    id: '3',
    name: 'DART',
    agency: 'NASA',
    launchDate: '2021-11-24',
    endDate: '2022-09-26',
    status: 'completed',
    target: 'Dimorphos',
    objective: 'Kinetic impactor test',
    description:
      'Double Asteroid Redirection Test. Successfully impacted the asteroid moon Dimorphos on September 26, 2022, demonstrating the kinetic impactor technique for planetary defense. Changed the orbital period by 33 minutes, proving we can deflect asteroids.',
    website: 'https://dart.jhuapl.edu/',
    updates: [
      {
        id: 'dart-1',
        date: '2021-11-24',
        type: 'milestone',
        title: 'Launch Success',
        description: 'DART spacecraft successfully launched aboard SpaceX Falcon 9 rocket from Vandenberg Space Force Base.',
        source: 'NASA',
      },
      {
        id: 'dart-2',
        date: '2022-09-26',
        type: 'milestone',
        title: 'Impact with Dimorphos',
        description: 'DART successfully impacted Dimorphos at 14,000 mph, marking first-ever test of planetary defense technology.',
        source: 'NASA JPL',
        url: 'https://www.nasa.gov/dart',
      },
      {
        id: 'dart-3',
        date: '2022-10-11',
        type: 'news',
        title: 'Mission Exceeded Expectations',
        description: 'Initial analysis shows DART changed Dimorphos orbital period by 32 minutes, far exceeding the 73-second minimum requirement.',
        source: 'NASA',
      },
      {
        id: 'dart-4',
        date: '2023-03-01',
        type: 'news',
        title: 'Final Results Published',
        description: 'Peer-reviewed study confirms DART impact changed Dimorphos orbit by 33 minutes, validating kinetic impactor technique.',
        source: 'Nature',
        url: 'https://www.nature.com/articles/s41586-023-05805-2',
      },
      {
        id: 'dart-5',
        date: '2024-02-28',
        type: 'news',
        title: 'Long-term Observations Continue',
        description: 'Ground-based telescopes continue monitoring Dimorphos system, tracking debris cloud evolution and orbital dynamics.',
        source: 'ESA',
      },
    ],
  },
  {
    id: '4',
    name: 'Hera',
    agency: 'ESA',
    launchDate: '2024-10-07',
    status: 'in-progress',
    target: 'Dimorphos',
    objective: 'Post-impact assessment',
    description:
      'European Space Agency follow-up mission to DART. Will conduct detailed study of the Didymos binary system and measure the crater left by DART impact. Expected to arrive in 2026 to provide crucial data for future deflection missions.',
    website: 'https://www.esa.int/Safety_Security/Hera',
    updates: [
      {
        id: 'hera-1',
        date: '2024-10-07',
        type: 'milestone',
        title: 'Launch Success',
        description: 'Hera successfully launched aboard SpaceX Falcon 9, beginning its journey to the Didymos system.',
        source: 'ESA',
      },
      {
        id: 'hera-2',
        date: '2024-10-15',
        type: 'news',
        title: 'All Systems Nominal',
        description: 'Spacecraft completed initial checkout, all systems functioning perfectly. On course for Mars gravity assist in 2025.',
        source: 'ESA',
      },
      {
        id: 'hera-3',
        date: '2024-11-01',
        type: 'news',
        title: 'First Navigation Images',
        description: 'Hera\'s cameras captured first navigation images, confirming optical systems are operating as expected.',
        source: 'ESA',
      },
      {
        id: 'hera-4',
        date: '2024-12-15',
        type: 'status-change',
        title: 'Cruise Phase Update',
        description: 'Mission team reports all instruments checked out successfully. Spacecraft preparing for Mars flyby in March 2025.',
        source: 'ESA',
      },
    ],
  },
  {
    id: '5',
    name: 'NEO Surveyor',
    agency: 'NASA',
    launchDate: '2027-06-01',
    status: 'planned',
    objective: 'NEO detection',
    description:
      'Space-based infrared telescope mission dedicated to discovering and characterizing potentially hazardous Near-Earth Objects. Will significantly accelerate the discovery of NEOs larger than 140 meters, meeting Congressional mandate to find 90% of such objects.',
    website: 'https://www.jpl.nasa.gov/missions/neo-surveyor/',
    updates: [
      {
        id: 'ns-1',
        date: '2024-09-15',
        type: 'status-change',
        title: 'Mission Enters Development Phase',
        description: 'NASA approves NEO Surveyor to proceed to development phase with 2027 launch target.',
        source: 'NASA JPL',
      },
      {
        id: 'ns-2',
        date: '2024-11-20',
        type: 'news',
        title: 'Telescope Mirror Fabrication Begins',
        description: 'Primary mirror fabrication begins at Ball Aerospace. 50cm diameter mirror will enable detection of dark asteroids.',
        source: 'Ball Aerospace',
      },
      {
        id: 'ns-3',
        date: '2025-01-10',
        type: 'news',
        title: 'Design Review Completed',
        description: 'Mission passes Critical Design Review, confirming spacecraft design meets all requirements for NEO detection.',
        source: 'NASA',
      },
    ],
  },
  {
    id: '6',
    name: 'Apophis Reconnaissance Mission',
    agency: 'NASA (proposed)',
    launchDate: '2028-04-01',
    status: 'planned',
    target: 'Apophis',
    objective: 'Close flyby observation',
    description:
      'Proposed mission to study asteroid Apophis during its historic close approach to Earth in April 2029. Would provide unprecedented data on how Earth\'s gravity affects asteroid structure and orbit, crucial for planetary defense planning.',
    updates: [
      {
        id: 'apo-1',
        date: '2024-06-12',
        type: 'news',
        title: 'Mission Concept Proposed',
        description: 'Scientists propose dedicated mission to observe Apophis during 2029 close approach, within 32,000 km of Earth.',
        source: 'NASA JPL',
      },
      {
        id: 'apo-2',
        date: '2024-09-05',
        type: 'news',
        title: 'Funding Under Consideration',
        description: 'NASA evaluating mission proposal as part of planetary defense portfolio. Decision expected in 2025.',
        source: 'Planetary Society',
      },
    ],
  },
  {
    id: '7',
    name: 'Psyche',
    agency: 'NASA',
    launchDate: '2023-10-13',
    status: 'in-progress',
    target: '16 Psyche',
    objective: 'Metal asteroid study',
    description:
      'Mission to study the metal-rich asteroid 16 Psyche. While primarily a science mission, it will provide valuable data on asteroid composition and structure relevant to understanding potentially hazardous asteroids.',
    website: 'https://science.nasa.gov/mission/psyche/',
    updates: [
      {
        id: 'psy-1',
        date: '2023-10-13',
        type: 'milestone',
        title: 'Launch Success',
        description: 'Psyche successfully launched aboard SpaceX Falcon Heavy, beginning 6-year journey to metal asteroid.',
        source: 'NASA',
      },
      {
        id: 'psy-2',
        date: '2024-05-20',
        type: 'milestone',
        title: 'Mars Gravity Assist',
        description: 'Spacecraft successfully completed Mars flyby, using planet\'s gravity to adjust trajectory toward Psyche.',
        source: 'NASA JPL',
      },
      {
        id: 'psy-3',
        date: '2024-12-01',
        type: 'news',
        title: 'Deep Space Communications Test',
        description: 'Successfully tested optical communications system, achieving record data transmission rates from deep space.',
        source: 'NASA',
      },
    ],
  },
];

/**
 * Default view - All missions chronologically
 */
export const Default: Story = {
  args: {
    missions: realMissions,
  },
};

/**
 * Active missions only
 */
export const ActiveMissionsOnly: Story = {
  args: {
    missions: realMissions.filter(m => m.status === 'in-progress'),
  },
};

/**
 * Completed missions only
 */
export const CompletedMissionsOnly: Story = {
  args: {
    missions: realMissions.filter(m => m.status === 'completed'),
  },
};

/**
 * Planned missions only
 */
export const PlannedMissionsOnly: Story = {
  args: {
    missions: realMissions.filter(m => m.status === 'planned'),
  },
};

/**
 * Impact missions (DART and related)
 */
export const ImpactMissions: Story = {
  args: {
    missions: realMissions.filter(m =>
      m.name.includes('DART') || m.name.includes('Hera') || m.name.includes('Deep Impact')
    ),
  },
};

/**
 * Sample return missions
 */
export const SampleReturnMissions: Story = {
  args: {
    missions: realMissions.filter(m => m.objective.includes('Sample return')),
  },
};

/**
 * Missions with many updates
 */
export const MissionsWithManyUpdates: Story = {
  args: {
    missions: realMissions.filter(m => m.updates.length >= 4),
  },
};

/**
 * Recent missions (2020+)
 */
export const RecentMissions: Story = {
  args: {
    missions: realMissions.filter(m =>
      new Date(m.launchDate).getFullYear() >= 2020
    ),
  },
};

/**
 * Empty state
 */
export const EmptyState: Story = {
  args: {
    missions: [],
  },
};

/**
 * Single mission
 */
export const SingleMission: Story = {
  args: {
    missions: [realMissions[2]], // DART mission
  },
};

/**
 * Minimal updates
 */
export const MinimalUpdates: Story = {
  args: {
    missions: [
      {
        id: 'test-1',
        name: 'Test Mission Alpha',
        agency: 'NASA',
        launchDate: '2025-06-15',
        status: 'planned',
        objective: 'Asteroid reconnaissance',
        description: 'A test mission with minimal update history.',
        updates: [
          {
            id: 'tu-1',
            date: '2024-12-01',
            type: 'status-change',
            title: 'Mission Approved',
            description: 'Mission concept approved for development.',
            source: 'NASA',
          },
        ],
      },
    ],
  },
};

/**
 * Mixed status missions
 */
export const MixedStatusMissions: Story = {
  args: {
    missions: [
      realMissions[1], // OSIRIS-REx (completed)
      realMissions[3], // Hera (in-progress)
      realMissions[4], // NEO Surveyor (planned)
    ],
  },
};

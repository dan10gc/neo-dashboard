import { ArrowLeft, Database, ExternalLink, Globe, Telescope } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import type { OrbitalData } from '../types/orbital-data';

import { OrbitVisualization } from './orbit-visualization';
import { OrbitalDataSection } from './orbital-data-section';

export interface AsteroidDetailData {
  id: string;
  name: string;
  designation: string;
  isPotentiallyHazardous: boolean;
  diameter: number;
  velocity: number;
  missDistanceKm: number;
  missDistanceAu: number;
  closeApproachDate: string;
  absoluteMagnitude?: number;
}

interface AsteroidDetailPageProps {
  asteroid: AsteroidDetailData;
  onBack?: () => void;
  orbitalData?: OrbitalData;
  orbitalDataLoading?: boolean;
  orbitalDataError?: Error | null;
}

export const AsteroidDetailPage = ({
  asteroid,
  onBack,
  orbitalData,
  orbitalDataLoading,
  orbitalDataError,
}: AsteroidDetailPageProps) => {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-mono">
      <div className="container mx-auto px-6 py-8">
        {/* Back Button */}
        {onBack && (
          <Button
            onClick={onBack}
            variant="ghost"
            className="mb-6 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        )}

        {/* Header Section */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-zinc-100 mb-2">
                {asteroid.name}
              </h1>
              <p className="text-sm text-zinc-500 uppercase tracking-wider">
                {asteroid.designation}
              </p>
            </div>
            {asteroid.isPotentiallyHazardous && (
              <Badge
                variant="destructive"
                className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50 uppercase font-bold border font-mono text-xs tracking-wider"
              >
                ⚠ PHA
              </Badge>
            )}
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="bg-zinc-900/50 border-zinc-800 p-4">
              <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">
                Diameter
              </div>
              <div className="text-2xl font-bold text-cyan-400">
                {asteroid.diameter.toLocaleString()}
              </div>
              <div className="text-xs text-zinc-600">meters</div>
            </Card>

            <Card className="bg-zinc-900/50 border-zinc-800 p-4">
              <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">
                Velocity
              </div>
              <div className="text-2xl font-bold text-cyan-400">
                {asteroid.velocity.toLocaleString()}
              </div>
              <div className="text-xs text-zinc-600">km/h</div>
            </Card>

            <Card className="bg-zinc-900/50 border-zinc-800 p-4">
              <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">
                Miss Distance
              </div>
              <div className="text-2xl font-bold text-cyan-400">
                {asteroid.missDistanceAu.toFixed(3)}
              </div>
              <div className="text-xs text-zinc-600">AU</div>
            </Card>

            <Card className="bg-zinc-900/50 border-zinc-800 p-4">
              <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">
                Approach Date
              </div>
              <div className="text-lg font-bold text-cyan-400">
                {new Date(asteroid.closeApproachDate).toLocaleDateString()}
              </div>
              <div className="text-xs text-zinc-600">
                {new Date(asteroid.closeApproachDate).toLocaleDateString(
                  'en-US',
                  { month: 'short', year: 'numeric' }
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Overview Card */}
            <Card className="bg-zinc-900/50 border-zinc-800 p-6">
              <h2 className="text-lg font-bold text-zinc-300 uppercase tracking-wider mb-4">
                Overview
              </h2>
              <div className="space-y-4">
                <div className="flex justify-between py-2 border-b border-zinc-800">
                  <span className="text-zinc-500 text-sm uppercase tracking-wide">
                    NASA JPL ID
                  </span>
                  <span className="text-zinc-100 font-mono">{asteroid.id}</span>
                </div>
                {asteroid.absoluteMagnitude && (
                  <div className="flex justify-between py-2 border-b border-zinc-800">
                    <span className="text-zinc-500 text-sm uppercase tracking-wide">
                      Absolute Magnitude
                    </span>
                    <span className="text-zinc-100 font-mono">
                      {asteroid.absoluteMagnitude.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between py-2 border-b border-zinc-800">
                  <span className="text-zinc-500 text-sm uppercase tracking-wide">
                    Miss Distance (km)
                  </span>
                  <span className="text-zinc-100 font-mono">
                    {asteroid.missDistanceKm.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-zinc-500 text-sm uppercase tracking-wide">
                    Hazard Status
                  </span>
                  <span
                    className={`font-mono ${
                      asteroid.isPotentiallyHazardous
                        ? 'text-yellow-400'
                        : 'text-green-400'
                    }`}
                  >
                    {asteroid.isPotentiallyHazardous
                      ? 'POTENTIALLY HAZARDOUS'
                      : 'NON-HAZARDOUS'}
                  </span>
                </div>
              </div>
            </Card>

            {/* 3D Orbit Visualization */}
            {orbitalData && !orbitalDataLoading && !orbitalDataError && (
              <OrbitVisualization orbitalData={orbitalData} />
            )}

            {/* Orbital Data Section */}
            {orbitalData && (
              <OrbitalDataSection
                data={orbitalData}
                isLoading={orbitalDataLoading}
                error={orbitalDataError}
              />
            )}
            {orbitalDataLoading && !orbitalData && (
              <OrbitalDataSection
                data={{} as any}
                isLoading={true}
                error={null}
              />
            )}
          </div>

          {/* Sidebar - External Resources */}
          <div className="lg:col-span-1">
            <ExternalResourcesSection
              asteroidName={asteroid.name}
              designation={asteroid.designation}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

interface ExternalResourcesSectionProps {
  asteroidName: string;
  designation: string;
}

const ExternalResourcesSection = ({
  asteroidName,
  designation,
}: ExternalResourcesSectionProps) => {
  // Clean asteroid name for URL (remove spaces and special chars)
  const urlSafeName = asteroidName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  const resources = [
    {
      name: 'JPL Small-Body Database',
      description: 'Detailed orbital data and physical parameters',
      url: `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${encodeURIComponent(
        designation
      )}`,
      icon: Database,
      color: 'text-blue-400 border-blue-500/30 bg-blue-500/10',
    },
    {
      name: 'The Sky Live',
      description: 'Live sky position and observing data',
      url: `https://theskylive.com/${urlSafeName}-info`,
      icon: Telescope,
      color: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
    },
    {
      name: 'Minor Planet Center',
      description: 'Official IAU designation and orbit info',
      url: `https://minorplanetcenter.net/db_search/show_object?object_id=${encodeURIComponent(
        designation
      )}`,
      icon: Globe,
      color: 'text-green-400 border-green-500/30 bg-green-500/10',
    },
  ];

  return (
    <Card className="bg-zinc-900/50 border-zinc-800 p-6">
      <h2 className="text-lg font-bold text-zinc-300 uppercase tracking-wider mb-4 flex items-center gap-2">
        <ExternalLink className="h-5 w-5 text-cyan-400" />
        External Resources
      </h2>
      <div className="space-y-3">
        {resources.map((resource) => (
          <a
            key={resource.name}
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`block p-4 rounded border transition-all hover:scale-105 ${resource.color}`}
          >
            <div className="flex items-start gap-3">
              <resource.icon className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-sm mb-1">{resource.name}</div>
                <div className="text-xs opacity-80">{resource.description}</div>
              </div>
              <ExternalLink className="h-4 w-4 ml-auto shrink-0 opacity-50" />
            </div>
          </a>
        ))}
      </div>

      <div className="mt-6 pt-4 border-t border-zinc-800">
        <p className="text-xs text-zinc-600 leading-relaxed">
          These resources provide comprehensive data from authoritative sources
          including NASA JPL, IAU Minor Planet Center, and live observing
          information.
        </p>
      </div>
    </Card>
  );
};

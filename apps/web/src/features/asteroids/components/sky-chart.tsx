import { Compass } from 'lucide-react';
import { useEffect, useRef } from 'react';

export interface SkyChartProps {
  /** Asteroid position - Right Ascension in degrees (0-360) */
  asteroidRA?: number;
  /** Asteroid position - Declination in degrees (-90 to 90) */
  asteroidDec?: number;
  /** Asteroid name to display */
  asteroidName?: string;
  /** Observer latitude in degrees */
  observerLat?: number;
  /** Observer longitude in degrees */
  observerLon?: number;
  /** Show constellation lines */
  showConstellations?: boolean;
  /** Show cardinal directions */
  showCardinals?: boolean;
  /** Width of the chart */
  width?: number;
  /** Height of the chart */
  height?: number;
  /** Viewing time (default: now) */
  viewTime?: Date;
}

interface Star {
  x: number;
  y: number;
  magnitude: number;
  name?: string;
}

interface Constellation {
  name: string;
  lines: Array<[number, number]>; // Pairs of star indices
}

export function SkyChart({
  asteroidRA = 120,
  asteroidDec = 45,
  asteroidName = 'Asteroid',
  observerLat = 37.7749, // Default: San Francisco
  showConstellations = true,
  showCardinals = true,
  width = 600,
  height = 600,
  viewTime = new Date(),
}: SkyChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, width, height);

    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 2 - 40;

    // Draw horizon circle
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.stroke();

    // Draw altitude circles (30°, 60°)
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);

    [radius * 0.33, radius * 0.66].forEach((r) => {
      ctx.beginPath();
      ctx.arc(centerX, centerY, r, 0, 2 * Math.PI);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Draw cardinal directions
    if (showCardinals) {
      ctx.fillStyle = '#71717a';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const cardinals = [
        { label: 'N', angle: 0 },
        { label: 'E', angle: Math.PI / 2 },
        { label: 'S', angle: Math.PI },
        { label: 'W', angle: (3 * Math.PI) / 2 },
      ];

      cardinals.forEach(({ label, angle }) => {
        const x = centerX + Math.cos(angle - Math.PI / 2) * (radius + 25);
        const y = centerY + Math.sin(angle - Math.PI / 2) * (radius + 25);
        ctx.fillText(label, x, y);
      });
    }

    // Generate some random stars for realism
    const generateStars = (): Star[] => {
      const stars: Star[] = [];
      const numStars = 80;

      for (let i = 0; i < numStars; i++) {
        const angle = Math.random() * 2 * Math.PI;
        const distance = Math.random() * radius;
        stars.push({
          x: centerX + Math.cos(angle) * distance,
          y: centerY + Math.sin(angle) * distance,
          magnitude: Math.random() * 5,
        });
      }

      return stars;
    };

    const stars = generateStars();

    // Draw stars
    stars.forEach((star) => {
      const size = Math.max(1, 3 - star.magnitude / 2);
      const alpha = 1 - star.magnitude / 6;

      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, size, 0, 2 * Math.PI);
      ctx.fill();

      // Add star glow
      const gradient = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, size * 3);
      gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.5})`);
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(star.x, star.y, size * 3, 0, 2 * Math.PI);
      ctx.fill();
    });

    // Draw simple constellation (Big Dipper-like pattern)
    if (showConstellations) {
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.globalAlpha = 0.4;

      // Create a simple dipper pattern
      const dipperStars = [
        { x: centerX - 120, y: centerY - 80 },
        { x: centerX - 80, y: centerY - 90 },
        { x: centerX - 40, y: centerY - 85 },
        { x: centerX - 10, y: centerY - 60 },
        { x: centerX + 10, y: centerY - 40 },
        { x: centerX + 30, y: centerY - 70 },
        { x: centerX + 60, y: centerY - 75 },
      ];

      ctx.beginPath();
      dipperStars.forEach((star, i) => {
        if (i === 0) {
          ctx.moveTo(star.x, star.y);
        } else {
          ctx.lineTo(star.x, star.y);
        }
      });
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
    }

    // Calculate asteroid position on chart
    // Convert RA/Dec to alt/az (simplified - not true astronomical conversion)
    const asteroidAngle = (asteroidRA * Math.PI) / 180;
    const asteroidAlt = asteroidDec; // Simplified
    const asteroidDistance = radius * (1 - asteroidAlt / 90);

    const asteroidX = centerX + Math.cos(asteroidAngle - Math.PI / 2) * asteroidDistance;
    const asteroidY = centerY + Math.sin(asteroidAngle - Math.PI / 2) * asteroidDistance;

    // Draw asteroid with pulsing effect
    const drawAsteroid = () => {
      // Outer glow
      const gradient = ctx.createRadialGradient(asteroidX, asteroidY, 0, asteroidX, asteroidY, 20);
      gradient.addColorStop(0, 'rgba(239, 68, 68, 0.8)');
      gradient.addColorStop(0.5, 'rgba(239, 68, 68, 0.4)');
      gradient.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(asteroidX, asteroidY, 20, 0, 2 * Math.PI);
      ctx.fill();

      // Inner core
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(asteroidX, asteroidY, 6, 0, 2 * Math.PI);
      ctx.fill();

      // Crosshair
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(asteroidX - 15, asteroidY);
      ctx.lineTo(asteroidX - 8, asteroidY);
      ctx.moveTo(asteroidX + 8, asteroidY);
      ctx.lineTo(asteroidX + 15, asteroidY);
      ctx.moveTo(asteroidX, asteroidY - 15);
      ctx.lineTo(asteroidX, asteroidY - 8);
      ctx.moveTo(asteroidX, asteroidY + 8);
      ctx.lineTo(asteroidX, asteroidY + 15);
      ctx.stroke();
    };

    drawAsteroid();

    // Draw asteroid label
    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // Label background
    const labelText = `← ${asteroidName}`;
    const labelMetrics = ctx.measureText(labelText);
    const labelX = asteroidX + 25;
    const labelY = asteroidY;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(labelX - 5, labelY - 12, labelMetrics.width + 10, 24);

    ctx.fillStyle = '#fca5a5';
    ctx.fillText(labelText, labelX, labelY);

    // Draw altitude/azimuth info
    const azimuth = Math.round(((asteroidRA % 360) + 360) % 360);
    const altitude = Math.round(asteroidAlt);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Azimuth: ${azimuth}°`, 15, height - 60);
    ctx.fillText(`Altitude: ${altitude}°`, 15, height - 40);
    ctx.fillText(`Observer: ${observerLat.toFixed(2)}°N`, 15, height - 20);

  }, [asteroidRA, asteroidDec, asteroidName, observerLat, showConstellations, showCardinals, width, height, viewTime]);

  return (
    <div className="relative inline-block">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="rounded-lg border-2 border-zinc-700"
      />
      <div className="absolute top-4 right-4 flex items-center gap-2 bg-zinc-900/80 backdrop-blur px-3 py-2 rounded-lg border border-zinc-700">
        <Compass className="h-4 w-4 text-cyan-400" />
        <span className="text-xs text-zinc-300 font-mono uppercase tracking-wider">
          Sky View
        </span>
      </div>
    </div>
  );
}

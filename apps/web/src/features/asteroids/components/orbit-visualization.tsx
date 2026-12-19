import { Html, OrbitControls, Stars } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

import type { OrbitalData } from '../types/orbital-data';
import {
  calculateCurrentPosition,
  calculateEarthOrbit,
  calculateOrbitPath,
  getOptimalCameraDistance,
  getOrbitColor,
} from '../utils/orbit-math';
import type { OrbitPoint } from '../utils/orbit-math';

interface OrbitVisualizationProps {
  orbitalData: OrbitalData;
  showLabels?: boolean;
  showCurrentPosition?: boolean;
}

export const OrbitVisualization = ({
  orbitalData,
  showLabels = true,
  showCurrentPosition = true,
}: OrbitVisualizationProps) => {
  const cameraDistance = getOptimalCameraDistance(orbitalData);

  return (
    <div className="w-full h-[500px] bg-zinc-950 rounded border-2 border-zinc-800 relative">
      <Canvas
        camera={{
          position: [cameraDistance, cameraDistance * 0.5, cameraDistance * 0.8],
          fov: 50,
        }}
      >
        {/* Background stars */}
        <Stars
          radius={300}
          depth={60}
          count={3000}
          factor={4}
          saturation={0}
          fade
          speed={0.5}
        />

        {/* Lights */}
        <ambientLight intensity={0.3} />
        <pointLight position={[0, 0, 0]} intensity={2} color="#FDB813" />

        {/* Sun at center */}
        <Sun />

        {/* Earth's orbit (reference) */}
        <EarthOrbit />

        {/* Asteroid's orbit */}
        <AsteroidOrbit
          orbitalData={orbitalData}
          showLabels={showLabels}
          showCurrentPosition={showCurrentPosition}
        />

        {/* Camera controls */}
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={2}
          maxDistance={50}
        />
      </Canvas>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-zinc-900/90 border border-zinc-700 rounded p-3 text-xs font-mono">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <span className="text-zinc-300">Sun</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-0.5 bg-blue-400" />
            <span className="text-zinc-300">Earth Orbit</span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-0.5"
              style={{
                backgroundColor: getOrbitColor(orbitalData.orbitClass?.name),
              }}
            />
            <span className="text-zinc-300">
              {orbitalData.orbitClass?.name || 'Asteroid'} Orbit
            </span>
          </div>
        </div>
      </div>

      {/* Controls hint */}
      <div className="absolute top-4 right-4 bg-zinc-900/90 border border-zinc-700 rounded p-2 text-xs text-zinc-500 font-mono">
        <div>🖱️ Drag: Rotate</div>
        <div>🔍 Scroll: Zoom</div>
        <div>⌨️ Right-click: Pan</div>
      </div>
    </div>
  );
};

/**
 * Sun component - bright sphere at origin
 */
function Sun() {
  return (
    <mesh position={[0, 0, 0]}>
      <sphereGeometry args={[0.1, 32, 32]} />
      <meshBasicMaterial color="#FDB813" />
      {/* Glow effect */}
      <pointLight position={[0, 0, 0]} intensity={1.5} color="#FDB813" decay={2} distance={5} />
    </mesh>
  );
}

/**
 * Earth's orbit - thin blue ring
 */
function EarthOrbit() {
  const points = calculateEarthOrbit(100);
  const geometry = new THREE.BufferGeometry().setFromPoints(
    points.map((p) => new THREE.Vector3(p.x, p.y, p.z))
  );

  return (
    <line geometry={geometry}>
      <lineBasicMaterial color="#3b82f6" opacity={0.3} transparent />
    </line>
  );
}

/**
 * Asteroid orbit with perihelion/aphelion markers
 */
function AsteroidOrbit({
  orbitalData,
  showLabels,
  showCurrentPosition,
}: {
  orbitalData: OrbitalData;
  showLabels: boolean;
  showCurrentPosition: boolean;
}) {
  const { points, perihelion, aphelion } = calculateOrbitPath(orbitalData, 150);
  const currentPos = showCurrentPosition
    ? calculateCurrentPosition(orbitalData)
    : null;

  const geometry = new THREE.BufferGeometry().setFromPoints(
    points.map((p) => new THREE.Vector3(p.x, p.y, p.z))
  );

  const orbitColor = getOrbitColor(orbitalData.orbitClass?.name);

  return (
    <group>
      {/* Orbit path */}
      <line geometry={geometry}>
        <lineBasicMaterial color={orbitColor} linewidth={2} />
      </line>

      {/* Perihelion marker (closest to Sun) */}
      <mesh position={[perihelion.x, perihelion.y, perihelion.z]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshBasicMaterial color="#22d3ee" />
      </mesh>
      {showLabels && (
        <Html position={[perihelion.x, perihelion.y + 0.2, perihelion.z]}>
          <div className="bg-cyan-900/90 text-cyan-300 px-2 py-1 rounded text-xs font-mono whitespace-nowrap border border-cyan-700">
            Perihelion
          </div>
        </Html>
      )}

      {/* Aphelion marker (farthest from Sun) */}
      <mesh position={[aphelion.x, aphelion.y, aphelion.z]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshBasicMaterial color="#fb923c" />
      </mesh>
      {showLabels && (
        <Html position={[aphelion.x, aphelion.y + 0.2, aphelion.z]}>
          <div className="bg-orange-900/90 text-orange-300 px-2 py-1 rounded text-xs font-mono whitespace-nowrap border border-orange-700">
            Aphelion
          </div>
        </Html>
      )}

      {/* Current position (if available) */}
      {currentPos && showCurrentPosition && (
        <>
          <mesh position={[currentPos.x, currentPos.y, currentPos.z]}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshStandardMaterial
              color={orbitColor}
              emissive={orbitColor}
              emissiveIntensity={0.5}
            />
          </mesh>
          {showLabels && (
            <Html position={[currentPos.x, currentPos.y + 0.3, currentPos.z]}>
              <div
                className="px-2 py-1 rounded text-xs font-mono whitespace-nowrap border"
                style={{
                  backgroundColor: `${orbitColor}20`,
                  color: orbitColor,
                  borderColor: orbitColor,
                }}
              >
                Current Position
              </div>
            </Html>
          )}
        </>
      )}
    </group>
  );
}

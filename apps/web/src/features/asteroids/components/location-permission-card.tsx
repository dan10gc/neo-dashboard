import { AlertCircle, CheckCircle, Lock, MapPin } from 'lucide-react';

export interface LocationPermissionCardProps {
  status: 'not-requested' | 'requesting' | 'granted' | 'denied';
  onRequestPermission?: () => void;
  currentLocation?: {
    city: string;
    lat: number;
    lon: number;
  };
}

export function LocationPermissionCard({
  status,
  onRequestPermission,
  currentLocation,
}: LocationPermissionCardProps) {
  // Permission granted - show current location
  if (status === 'granted' && currentLocation) {
    return (
      <div className="flex items-center gap-3 bg-zinc-900/50 p-4 rounded-lg border border-zinc-800">
        <div className="p-2 rounded-lg bg-green-500/10 border border-green-500/30">
          <MapPin className="h-5 w-5 text-green-400" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <div className="text-xs text-zinc-500 uppercase tracking-wider">Your Location</div>
            <CheckCircle className="h-3 w-3 text-green-400" />
          </div>
          <div className="text-sm text-zinc-300 font-mono">{currentLocation.city}</div>
          <div className="text-xs text-zinc-500 font-mono mt-0.5">
            {currentLocation.lat.toFixed(4)}°N, {Math.abs(currentLocation.lon).toFixed(4)}°W
          </div>
        </div>
        <button className="text-xs text-cyan-400 hover:text-cyan-300 uppercase tracking-wider font-bold px-3 py-1.5 rounded border border-cyan-500/30 hover:border-cyan-500/50 transition-colors">
          Change
        </button>
      </div>
    );
  }

  // Permission denied
  if (status === 'denied') {
    return (
      <div className="bg-red-500/5 border-2 border-red-500/30 rounded-lg p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/30">
            <Lock className="h-5 w-5 text-red-400" />
          </div>
          <div className="flex-1">
            <h4 className="text-red-400 font-bold text-sm uppercase tracking-wider mb-1">
              Location Access Denied
            </h4>
            <p className="text-zinc-400 text-xs leading-relaxed">
              Sky Watch needs your location to show which asteroids are visible from your area.
            </p>
          </div>
        </div>

        <div className="bg-zinc-900/50 rounded p-3 mb-4">
          <div className="text-xs text-zinc-500 uppercase tracking-wider mb-2">
            To enable location:
          </div>
          <ol className="text-xs text-zinc-400 space-y-1 list-decimal list-inside">
            <li>Click the lock icon in your browser's address bar</li>
            <li>Find "Location" permissions</li>
            <li>Select "Allow"</li>
            <li>Refresh this page</li>
          </ol>
        </div>

        <div className="text-center">
          <div className="text-xs text-zinc-500 mb-2">Or enter your location manually:</div>
          <button
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-zinc-600 rounded text-zinc-300 text-xs font-bold uppercase tracking-wider transition-colors"
          >
            Enter Location Manually
          </button>
        </div>
      </div>
    );
  }

  // Requesting permission
  if (status === 'requesting') {
    return (
      <div className="bg-cyan-500/5 border-2 border-cyan-500/30 rounded-lg p-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30">
            <MapPin className="h-5 w-5 text-cyan-400 animate-pulse" />
          </div>
          <div className="flex-1">
            <h4 className="text-cyan-400 font-bold text-sm uppercase tracking-wider mb-1">
              Requesting Location...
            </h4>
            <p className="text-zinc-400 text-xs">
              Please allow location access in your browser
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Not requested - show call to action
  return (
    <div className="bg-zinc-900/50 border-2 border-zinc-700 rounded-lg p-5">
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30">
          <MapPin className="h-5 w-5 text-cyan-400" />
        </div>
        <div className="flex-1">
          <h4 className="text-cyan-400 font-bold text-sm uppercase tracking-wider mb-1">
            Enable Location for Sky Watch
          </h4>
          <p className="text-zinc-400 text-xs leading-relaxed mb-3">
            To see which asteroids are visible from your location, we need to know where you are.
          </p>
        </div>
      </div>

      {/* Why we need this */}
      <div className="bg-zinc-950/50 rounded p-3 mb-4 border border-zinc-800">
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="h-3.5 w-3.5 text-zinc-500" />
          <div className="text-xs text-zinc-500 uppercase tracking-wider font-bold">
            Why We Need This
          </div>
        </div>
        <ul className="space-y-1.5 text-xs text-zinc-400">
          <li className="flex items-start gap-2">
            <span className="text-cyan-400 mt-0.5">•</span>
            <span>Calculate which asteroids are above your horizon</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-cyan-400 mt-0.5">•</span>
            <span>Show exact viewing directions (compass bearings)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-cyan-400 mt-0.5">•</span>
            <span>Determine best observation times for your timezone</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-cyan-400 mt-0.5">•</span>
            <span>Generate accurate sky charts for your position</span>
          </li>
        </ul>
      </div>

      {/* Privacy note */}
      <div className="bg-zinc-950/50 rounded p-3 mb-4 border border-zinc-800">
        <div className="flex items-center gap-2 mb-2">
          <Lock className="h-3.5 w-3.5 text-green-400" />
          <div className="text-xs text-green-400 uppercase tracking-wider font-bold">
            Privacy & Security
          </div>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Your location is only used locally in your browser. We don't store or send it to any
          server. You can revoke access at any time.
        </p>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={onRequestPermission}
          className="flex-1 px-4 py-3 bg-cyan-500/10 hover:bg-cyan-500/20 border-2 border-cyan-500/30 hover:border-cyan-500/50 rounded-lg text-cyan-400 text-sm font-bold uppercase tracking-wider transition-colors"
        >
          <MapPin className="h-4 w-4 inline mr-2" />
          Allow Location Access
        </button>
        <button
          className="px-4 py-3 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-zinc-600 rounded-lg text-zinc-300 text-sm font-bold uppercase tracking-wider transition-colors"
        >
          Enter Manually
        </button>
      </div>
    </div>
  );
}

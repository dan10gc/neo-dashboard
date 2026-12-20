import { useCallback, useEffect, useState } from "react";

// Types
export interface ObserverLocation {
  latitude: number;
  longitude: number;
}

export type LocationState = "not-set" | "loading" | "granted" | "denied" | "error";

interface UseObserverLocationReturn {
  location: ObserverLocation | null;
  locationState: LocationState;
  error: string | null;
  requestLocation: () => Promise<void>;
  clearLocation: () => void;
}

// LocalStorage key
const LOCATION_STORAGE_KEY = "neo-dashboard-observer-location";

// Load location from localStorage
export function loadLocationFromStorage(): ObserverLocation | null {
  try {
    const stored = localStorage.getItem(LOCATION_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error("Failed to load location from localStorage:", error);
  }
  return null;
}

// Save location to localStorage
function saveLocationToStorage(location: ObserverLocation | null): void {
  try {
    if (location) {
      localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
    } else {
      localStorage.removeItem(LOCATION_STORAGE_KEY);
    }
  } catch (error) {
    console.error("Failed to save location to localStorage:", error);
  }
}

export function useObserverLocation(): UseObserverLocationReturn {
  const [location, setLocation] = useState<ObserverLocation | null>(() =>
    loadLocationFromStorage()
  );
  const [locationState, setLocationState] = useState<LocationState>(() =>
    loadLocationFromStorage() ? "granted" : "not-set"
  );
  const [error, setError] = useState<string | null>(null);

  // Request location from browser
  const requestLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser");
      setLocationState("error");
      return;
    }

    setLocationState("loading");
    setError(null);

    try {
      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0,
          });
        }
      );

      const { latitude, longitude } = position.coords;

      const newLocation: ObserverLocation = {
        latitude,
        longitude,
      };

      setLocation(newLocation);
      setLocationState("granted");
      saveLocationToStorage(newLocation);
    } catch (err) {
      const geoError = err as GeolocationPositionError;

      if (geoError.code === GeolocationPositionError.PERMISSION_DENIED) {
        setError("Location permission denied");
        setLocationState("denied");
      } else if (geoError.code === GeolocationPositionError.POSITION_UNAVAILABLE) {
        setError("Location information unavailable");
        setLocationState("error");
      } else if (geoError.code === GeolocationPositionError.TIMEOUT) {
        setError("Location request timed out");
        setLocationState("error");
      } else {
        setError("An unknown error occurred");
        setLocationState("error");
      }
    }
  }, []);

  // Clear location
  const clearLocation = useCallback(() => {
    setLocation(null);
    setLocationState("not-set");
    setError(null);
    saveLocationToStorage(null);
  }, []);

  // Sync with localStorage changes from other tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === LOCATION_STORAGE_KEY) {
        if (e.newValue) {
          try {
            const newLocation = JSON.parse(e.newValue);
            setLocation(newLocation);
            setLocationState("granted");
          } catch (error) {
            console.error("Failed to parse location from storage event:", error);
          }
        } else {
          setLocation(null);
          setLocationState("not-set");
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  return {
    location,
    locationState,
    error,
    requestLocation,
    clearLocation,
  };
}

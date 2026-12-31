import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}


/**
 * Validates and retrieves an environment variable
 * @param {string} key - key - The full environment variable key (e.g., 'VITE_PUBLIC_POSTHOG_KEY')
 * @returns {string} The environment variable value
 * @throws {Error} If the environment variable is not set
 */
export function getEnvVar(key: string): string {
  // Access env with proper typing - import.meta.env has an index signature
  const value = import.meta.env[key] as string | undefined;

  if (!value) {
    throw new Error(`Error: ${key} not provided`);
  }

  return value;
} 
/**
 * Extracts the origin (scheme://host[:port]) from a URL.
 * CORS origins must not have trailing slashes or paths.
 */
export function extractOrigin(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.origin; // Returns "https://host.com" format
  } catch {
    return url.replace(/\/+$/, ''); // Fallback: strip trailing slashes
  }
}

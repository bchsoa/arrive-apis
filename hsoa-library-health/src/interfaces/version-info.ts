/**
 * Version metadata for service identification
 */
export class VersionInfo {
  /**
   * Semantic version from package.json
   * Example: "0.0.1"
   */
  version: string;

  /**
   * Git commit SHA (injected at build time)
   * Example: "a1b2c3d4e5f6g7h8"
   */
  commit: string;

  /**
   * Build timestamp in ISO 8601 UTC format (injected at build time)
   * Example: "2026-01-05T14:30:00Z"
   */
  buildTime: string;

  /**
   * Environment where service is deployed
   * Example: "dev", "sandbox", "stage", "production"
   */
  environment: string;

  /**
   * Node.js runtime version
   * Example: "v22.0.0"
   */
  nodeVersion: string;
}
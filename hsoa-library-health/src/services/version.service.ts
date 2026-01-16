import { Injectable } from '@nestjs/common';
import { VersionInfo } from '../interfaces/version-info';

@Injectable()
export class VersionService {
  private readonly versionInfo: VersionInfo;

  constructor() {
    this.versionInfo = this.buildVersionInfo();
  }

  /**
   * Get complete version information
   */
  getVersionInfo(): VersionInfo {
    return this.versionInfo;
  }

  /**
   * Build version info from environment and package.json
   */
  private buildVersionInfo(): VersionInfo {
    const info = new VersionInfo();
    // Read build-time metadata injected via Docker
    info.version = process.env.PACKAGE_VERSION || process.env.npm_package_version || '0.0.1';
    info.commit = process.env.GIT_COMMIT || 'unknown';
    info.buildTime = process.env.BUILD_TIME || 'unknown';
    info.environment = process.env.BUILD_ENV || process.env.NODE_ENV || 'local';

    // Runtime information
    info.nodeVersion = process.version;

    return info;
  }

    /**
   * Get short version string for logging
   * Format: version+commit (e.g., "0.0.1+a1b2c3d4")
   */
  getVersionString(): string {
    const shortCommit = this.versionInfo.commit.substring(0, 8);
    return `${this.versionInfo.version}+${shortCommit}`;
  }
}
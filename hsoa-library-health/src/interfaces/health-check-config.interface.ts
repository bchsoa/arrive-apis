/**
 * Configuration for HTTP health checks
 */
export interface HttpHealthCheckConfig {
  /**
   * Name/identifier for the health check
   */
  name: string;
  /**
   * URL to ping
   */
  url: string;
  /**
   * Optional timeout in milliseconds (default: 3000)
   */
  timeout?: number;
}

/**
 * Configuration for memory health checks
 */
export interface MemoryHealthCheckConfig {
  /**
   * Memory heap size threshold in bytes
   * Alert if heap usage exceeds this value
   */
  heapUsedThreshold: number;
  /**
   * RSS memory threshold in bytes
   * Alert if RSS memory exceeds this value
   */
  rssThreshold: number;
}

/**
 * Configuration for disk health checks
 */
export interface DiskHealthCheckConfig {
  /**
   * Path to check disk space
   */
  path: string;
  /**
   * Threshold percentage (0-1)
   * Alert if disk usage exceeds this percentage
   */
  threshold: number;
}

/**
 * Configuration for database health checks
 */
export interface DatabaseHealthCheckConfig {
  /**
   * Optional timeout in milliseconds (default: 1000)
   */
  timeout?: number;
}

/**
 * Overall health check module configuration
 */
export interface HealthCheckModuleOptions {
  /**
   * Check database connectivity
   * Requires @nestjs/typeorm to be installed
   * Can be a boolean to enable/disable or an object with timeout configuration
   */
  database?: boolean | DatabaseHealthCheckConfig;
  /**
   * HTTP endpoints to check
   */
  http?: HttpHealthCheckConfig[];
  /**
   * Memory health check configuration
   */
  memory?: MemoryHealthCheckConfig;
  /**
   * Disk health check configuration
   */
  disk?: DiskHealthCheckConfig;
  /**
   * Custom health check path (default: 'health')
   */
  path?: string;
}

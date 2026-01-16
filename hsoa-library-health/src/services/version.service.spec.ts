import { Test, TestingModule } from '@nestjs/testing';
import { VersionService } from './version.service';

describe('VersionService', () => {
  let service: VersionService;

  beforeEach(async () => {
    // Mock environment variables
    process.env.PACKAGE_VERSION = '0.0.1';
    process.env.GIT_COMMIT = 'a1b2c3d4e5f6g7h8';
    process.env.BUILD_TIME = '2026-01-05T14:30:00Z';
    process.env.BUILD_ENV = 'test';

    const module: TestingModule = await Test.createTestingModule({
      providers: [VersionService],
    }).compile();

    service = module.get<VersionService>(VersionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return version info', () => {
    const versionInfo = service.getVersionInfo();

    expect(versionInfo.version).toBe('0.0.1');
    expect(versionInfo.commit).toBe('a1b2c3d4e5f6g7h8');
    expect(versionInfo.buildTime).toBe('2026-01-05T14:30:00Z');
    expect(versionInfo.environment).toBe('test');
    expect(versionInfo.nodeVersion).toBe(process.version);
  });

  it('should return version string with short commit', () => {
    const versionString = service.getVersionString();
    expect(versionString).toBe('0.0.1+a1b2c3d4');
  });

  it('should handle missing environment variables gracefully', () => {
    delete process.env.GIT_COMMIT;
    delete process.env.BUILD_TIME;

    // Create new instance to re-read env vars
    const newService = new VersionService();
    const versionInfo = newService.getVersionInfo();

    expect(versionInfo.commit).toBe('unknown');
    expect(versionInfo.buildTime).toBe('unknown');
  });
});
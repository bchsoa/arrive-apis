import { Test, TestingModule } from '@nestjs/testing';
import { HealthModule } from './health.module';
import { HealthController } from './health.controller';

describe('HealthModule', () => {
  it('should compile the module with default configuration', async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [HealthModule.forRoot()],
    }).compile();

    expect(module).toBeDefined();
  });

  it('should compile the module with memory configuration', async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        HealthModule.forRoot({
          memory: {
            heapUsedThreshold: 150 * 1024 * 1024,
            rssThreshold: 300 * 1024 * 1024,
          },
        }),
      ],
    }).compile();

    expect(module).toBeDefined();
    const controller = module.get<HealthController>(HealthController);
    expect(controller).toBeDefined();
  });

  it('should compile the module with HTTP check configuration', async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        HealthModule.forRoot({
          http: [
            {
              name: 'test-service',
              url: 'http://localhost:3000/health',
              timeout: 3000,
            },
          ],
        }),
      ],
    }).compile();

    expect(module).toBeDefined();
  });

  it('should compile the module with disk check configuration', async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        HealthModule.forRoot({
          disk: {
            path: '/',
            threshold: 0.9,
          },
        }),
      ],
    }).compile();

    expect(module).toBeDefined();
  });

  it('should compile the module with database check configuration', async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        HealthModule.forRoot({
          database: true,
        }),
      ],
    }).compile();

    expect(module).toBeDefined();
  });
});

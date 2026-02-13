import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import 'reflect-metadata';

const ENV_VAR_METADATA_KEY = 'customEnvVarMappings';
const NESTED_CONFIG_METADATA_KEY = 'customNestedConfigMetadataKey';

// utility type to mean any type that is not a function and is not an object (except arrays)
type NonCallable =
  | string
  | number
  | boolean
  | symbol
  | null
  | undefined
  | NonCallable[]
  | { call?: never };
type GetDefaultFn = (config: object) => NonCallable;

type EnvVarMapping = {
  envVarName: string;
  propertyKey: string | symbol;
  constructorName: string;
  defaultValue?: NonCallable | GetDefaultFn;
};

type NestedConfigMapping<T extends ConfigSchema = ConfigSchema> = {
  propertyKey: string | symbol;
  type: new (...args: any[]) => T;
};

/**
 * Stores environmental variable name mapping in reflect metadata for use with ConfigSchema
 *
 * @param name - The environment variable name
 * @param defaultValue - the default value or default value getter function
 * @returns Property decorator
 */
export const EnvVar = (
  name: string,
  defaultValue?: NonCallable | GetDefaultFn,
): PropertyDecorator => {
  return (target: object, propertyKey: string | symbol) => {
    const mappings = (Reflect.getMetadata(ENV_VAR_METADATA_KEY, target) ||
      []) as EnvVarMapping[];

    if (
      !mappings.find(
        (mapping) =>
          mapping.propertyKey === propertyKey &&
          mapping.constructorName == target.constructor.name,
      )
    ) {
      mappings.push({
        envVarName: name,
        propertyKey,
        constructorName: target.constructor.name,
        defaultValue,
      });
    }

    Reflect.defineMetadata(ENV_VAR_METADATA_KEY, mappings, target);
  };
};

/**
 * Stores nested configs in reflect metadata for use with ConfigSchema
 *
 * @returns Property decorator
 */
export const NestedConfig = <T extends ConfigSchema>(
  type: new (...args: any[]) => T,
): PropertyDecorator => {
  return (target: object, propertyKey: string | symbol) => {
    const nestedConfigKeys = (Reflect.getMetadata(
      NESTED_CONFIG_METADATA_KEY,
      target,
    ) || []) as NestedConfigMapping[];

    if (
      !nestedConfigKeys.find((mapping) => mapping.propertyKey == propertyKey)
    ) {
      nestedConfigKeys.push({ propertyKey, type: type });
    }

    Reflect.defineMetadata(
      NESTED_CONFIG_METADATA_KEY,
      nestedConfigKeys,
      target,
    );
  };
};

/**
 * Base class for configuration schemas
 */
export class ConfigSchema {
  /**
   * Loads class properties from environment based on names provided with @EnvVar decorator and validates constraints
   *
   * @param serviceName - the service name to be logged with errors
   * @throws {ConfigError} if the validation constraints fail
   */
  loadFromEnv(serviceName?: string): void {
    const mappings = (Reflect.getMetadata(ENV_VAR_METADATA_KEY, this) ??
      []) as EnvVarMapping[];

    // load mappings
    const filteredMappings = this.loadMappings(mappings);

    // load nested config
    this.loadNestedConfigs(serviceName);

    if (mappings.length == 0) return;

    // transform & validate
    this.transformAndValidate(filteredMappings, serviceName);
  }

  /**
   * Sets each mapping value to appropriate environmental variable value or default otherwise
   *
   * @param mappings - the env var mapping data loaded from reflect metadata
   */
  private loadMappings(mappings: EnvVarMapping[]) {
    const filteredMappings: EnvVarMapping[] = [];
    const constructorTree = getConstructorTree(this);

    for (const mapping of mappings) {
      if (!constructorTree.includes(mapping.constructorName)) {
        continue;
      }
      filteredMappings.push(mapping);
      const envValue = process.env[mapping.envVarName];
      if (envValue) {
        this[mapping.propertyKey] = envValue;
      } else if (
        mapping.defaultValue !== undefined &&
        typeof mapping.defaultValue !== 'function'
      ) {
        this[mapping.propertyKey] = mapping.defaultValue;
      }
    }

    // load defaults from functions after we have already loaded all values & primitive defaults
    for (const mapping of mappings) {
      if (
        !this[mapping.propertyKey] &&
        mapping.defaultValue &&
        typeof mapping.defaultValue === 'function'
      ) {
        this[mapping.propertyKey] = mapping.defaultValue(this);
      }
    }

    return filteredMappings;
  }

  /**
   * Loads nested configs
   *
   * @param serviceName - the service name to be logged with errors
   */
  private loadNestedConfigs(serviceName?: string) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const nestedConfigMappings: NestedConfigMapping[] =
      Reflect.getMetadata(NESTED_CONFIG_METADATA_KEY, this) ?? [];

    for (const nestedConfigMapping of nestedConfigMappings) {
      const nestedInstance = new nestedConfigMapping.type();
      nestedInstance.loadFromEnv(serviceName);
      (this[nestedConfigMapping.propertyKey as keyof this] as ConfigSchema) =
        nestedInstance;
    }
  }

  /**
   * Implicitly transforms any types needed (eg 'false' -> false) and validates against decorated constraints
   *
   * @param mappings - the env var mapping data loaded from reflect metadata
   * @param serviceName - the service name to be logged with errors
   */
  private transformAndValidate(
    mappings: EnvVarMapping[],
    serviceName?: string,
  ) {
    // transform
    const transformedInstance = plainToInstance(
      this.constructor as new () => this,
      this,
      { enableImplicitConversion: true },
    );
    Object.assign(this, transformedInstance);

    // validate
    const errors = validateSync(this);
    if (errors.length > 0) {
      const errorMessages: string[] = [];
      for (const err of errors) {
        // get the environmental variable name
        const envVariableName =
          mappings.find((mapping) => mapping.propertyKey === err.property)
            ?.envVarName ?? err.property;

        const failedConstraintMessages: string[] = [];
        for (const [key, value] of Object.entries(err.constraints as object)) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          let adjustedValue = value;
          if (typeof adjustedValue === 'string') {
            adjustedValue = adjustedValue.replaceAll(
              err.property,
              envVariableName,
            );
          }
          failedConstraintMessages.push(`${key}: ${adjustedValue}`);
        }
        errorMessages.push(
          `${envVariableName} failed to meet the following requirements: \n   - ${failedConstraintMessages.join('\n   - ')}.`,
        );
      }
      console.log(
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        `Failed to load config ${Object.getPrototypeOf(this).constructor.name} in ${serviceName ?? 'unknown'} service: \n - ${errorMessages.join('\n - ')}`,
      );
      process.exit(1);
    }
  }
}

export const getConstructorTree = (target: object) => {
  const tree: string[] = [];

  /* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access */
  let prototype = Object.getPrototypeOf(target);
  while (prototype && prototype.constructor.name !== 'Object') {
    tree.push(prototype.constructor.name);
    prototype = Object.getPrototypeOf(prototype);
  }
  /* eslint-enable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access */

  return tree;
};

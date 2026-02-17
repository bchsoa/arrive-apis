import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';

/**
 * Validates that a property equals a specific value
 *
 * @param value - The expected value
 * @param validationOptions - Optional validation options
 */
export function IsValue(value: any, validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isValue',
      target: object.constructor,
      propertyName: propertyName,
      constraints: [value],
      options: validationOptions,
      validator: {
        validate(propertyValue: any, args: ValidationArguments) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          const [expectedValue] = args.constraints;
          return propertyValue === expectedValue;
        },
        defaultMessage(args: ValidationArguments) {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          const [expectedValue] = args.constraints;
          return `${args.property} must be ${JSON.stringify(expectedValue)}`;
        },
      },
    });
  };
}

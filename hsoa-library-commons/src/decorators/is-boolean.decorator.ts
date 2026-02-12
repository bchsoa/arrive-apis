import { IsBoolean as CVIsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';

export function IsBoolean() {
  const isBooleanFn = CVIsBoolean();
  const transformFn = Transform(({ key, obj }): null | undefined | boolean => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const value = obj[key];

    return value === null || value === undefined
      ? value
      : value === ''
        ? undefined
        : `${value}` == 'true';
  });

  return function (target: object, key: string) {
    isBooleanFn(target, key);
    transformFn(target, key);
  };
}

export type IsFunction<T> = T extends (...args: any[]) => any ? true : false;

export type NonFunctionKeys<T> = {
  [K in keyof T]: IsFunction<T[K]> extends true ? never : K;
}[keyof T];

export type DataProperties<T> = Pick<T, NonFunctionKeys<T>>;

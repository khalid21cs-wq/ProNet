/** Same keys as the English file, every leaf a string. A missing Arabic key is a compile error. */
export type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };

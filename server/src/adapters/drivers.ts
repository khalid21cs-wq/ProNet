// Every adapter and the drivers it can use. The env var `<ADAPTER>_DRIVER` picks one.
// A placeholder driver lets a story be completed before the real service exists (DECISIONS #78).
// APP_MODE=production refuses to start while any placeholder driver is selected.
//
// Adapters are added by the stories that need them:
// errors (FND-08), limits + jobs (ONB-03), storage + transcode + scan (DOCV-13), push (NOTIF-05).

export const DRIVERS = {
  SMS_DRIVER: { outbox: { placeholder: true } },
  EMAIL_DRIVER: { outbox: { placeholder: true } },
} as const;

export type DriverVar = keyof typeof DRIVERS;
export type DriverName<V extends DriverVar> = keyof (typeof DRIVERS)[V] & string;

export function driverNames<V extends DriverVar>(v: V): [DriverName<V>, ...DriverName<V>[]] {
  return Object.keys(DRIVERS[v]) as [DriverName<V>, ...DriverName<V>[]];
}

export function isPlaceholder<V extends DriverVar>(v: V, name: DriverName<V>): boolean {
  const entry = (DRIVERS[v] as Record<string, { placeholder: boolean }>)[name];
  return entry?.placeholder ?? false;
}

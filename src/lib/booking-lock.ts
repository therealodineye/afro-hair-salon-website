/**
 * Application-level mutex keyed by date (YYYY-MM-DD).
 * Ensures the conflict-check + insert for a given day is atomic,
 * preventing double-bookings from concurrent requests on a single VPS instance.
 */
const locks = new Map<string, Promise<void>>();

export async function withDateLock<T>(
  dateKey: string,
  fn: () => Promise<T>
): Promise<T> {
  const existing = locks.get(dateKey) ?? Promise.resolve();

  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  locks.set(dateKey, held);

  await existing;
  try {
    return await fn();
  } finally {
    release();
    if (locks.get(dateKey) === held) locks.delete(dateKey);
  }
}

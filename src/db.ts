// DB graphs start their datascript worker asynchronously while Logseq opens
// the graph. Queries sent before that point are rejected with this message,
// even though the graph is about to become usable.
const DB_NOT_READY = 'db-worker has not been initialized';

export function errorMessage(error: unknown): string {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) return String((error as { message: unknown }).message);
  try { return JSON.stringify(error) ?? String(error); } catch { return String(error); }
}

export function isDatabaseUnavailable(error: unknown): boolean {
  return errorMessage(error).includes(DB_NOT_READY);
}

export async function retryDatabase<T>(
  task: () => Promise<T>,
  wait: (attempt: number) => Promise<void>,
  attempts = 12,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try { return await task(); }
    catch (error) {
      if (!isDatabaseUnavailable(error) || attempt >= attempts) throw error;
      await wait(attempt);
    }
  }
}

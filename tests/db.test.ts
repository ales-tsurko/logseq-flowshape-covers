import test from 'node:test';
import assert from 'node:assert/strict';
import { errorMessage, isDatabaseUnavailable, retryDatabase } from '../src/db';

test('database worker startup errors are recognized as transient', () => {
  assert.equal(isDatabaseUnavailable(new Error('db-worker has not been initialized')), true);
  assert.equal(isDatabaseUnavailable('db-worker has not been initialized'), true);
  assert.equal(isDatabaseUnavailable(new Error('Add a Cover property of type Asset to this graph first')), false);
  assert.equal(isDatabaseUnavailable(undefined), false);
  assert.equal(errorMessage(undefined), 'undefined');
});

test('database startup errors are retried, other errors are not', async () => {
  let calls = 0;
  const waits: number[] = [];
  const result = await retryDatabase(
    async () => {
      if (calls++ < 2) throw new Error('db-worker has not been initialized');
      return 'ready';
    },
    async attempt => { waits.push(attempt); },
  );
  assert.equal(result, 'ready');
  assert.deepEqual(waits, [0, 1]);

  await assert.rejects(
    retryDatabase(async () => { throw new Error('permission denied'); }, async () => { throw new Error('must not wait'); }),
    /permission denied/,
  );
});

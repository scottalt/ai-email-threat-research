import assert from 'node:assert/strict';
import test from 'node:test';
import { roomBuild } from './room-build.mjs';

for (const [environment, branch, override, enabled, officeDefault] of [
  ['production', 'master', '1', false, false],
  ['production', 'dev', '1', false, false],
  ['preview', 'dev', '0', true, true],
  ['preview', 'feat/room-cutover', undefined, true, false],
  ['preview', 'other', '1', false, false],
  ['preview', undefined, '1', false, false],
  [undefined, undefined, '1', true, false],
  [undefined, undefined, undefined, false, false],
]) {
  test([environment ?? 'local', branch, override].join(' / '), () => {
    assert.deepEqual(roomBuild({
      VERCEL_ENV: environment,
      VERCEL_GIT_COMMIT_REF: branch,
      NEXT_PUBLIC_ROOM_PREVIEW: override,
    }), { enabled, officeDefault });
  });
}

test('only an explicitly staged master build can include the office in production', () => {
  const env = { VERCEL_ENV:'production', VERCEL_GIT_COMMIT_REF:'master',
    OFFICE_PRODUCTION_BUILD:'1', OFFICE_REMOTE_ROLLOUT:'1' };
  assert.deepEqual(roomBuild(env), { enabled:true, officeDefault:false });
  for (const key of ['OFFICE_PRODUCTION_BUILD','OFFICE_REMOTE_ROLLOUT','VERCEL_GIT_COMMIT_REF']) {
    assert.deepEqual(roomBuild({...env,[key]:undefined}), { enabled:false, officeDefault:false });
  }
});

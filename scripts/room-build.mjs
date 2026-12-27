const defaultBranches = new Set([
  'perf/office-devices', 'feat/classic-first', 'feat/case06-shifts', 'dev', 'feat/dev-office-default', 'feat/office-warmup', 'feat/signin-performance',
  'feat/monitor-performance', 'feat/room-release-checks', 'feat/office-readiness', 'feat/dev-release-validation', 'feat/release-rehearsal', 'feat/office-atmosphere', 'feat/signin-motion', 'feat/stand-motion', 'feat/office-brand-notice',
]);

// Keep Vite output and the Next client/server flags on the same release policy.
export function roomBuild(env) {
  const branch = env.VERCEL_GIT_COMMIT_REF;
  // Production requires an explicit release build AND a live cohort setting.
  const staged = env.VERCEL_ENV === 'production' && branch === 'master' &&
    env.OFFICE_PRODUCTION_BUILD === '1' && env.OFFICE_REMOTE_ROLLOUT === '1';
  const officeDefault = env.VERCEL_ENV === 'preview' && defaultBranches.has(branch);
  const enabled = env.VERCEL_ENV
    ? staged || officeDefault || (env.VERCEL_ENV === 'preview' && branch === 'feat/room-cutover')
    : env.NEXT_PUBLIC_ROOM_PREVIEW === '1';
  return { enabled, officeDefault };
}

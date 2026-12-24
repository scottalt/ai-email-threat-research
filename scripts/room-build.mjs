const defaultBranches = new Set([
  'dev', 'feat/dev-office-default', 'feat/office-warmup', 'feat/signin-performance',
  'feat/monitor-performance', 'feat/room-release-checks', 'feat/office-readiness', 'feat/dev-release-validation',
]);

// Keep Vite output and the Next client/server flags on the same release policy.
export function roomBuild(env) {
  const branch = env.VERCEL_GIT_COMMIT_REF;
  const officeDefault = env.VERCEL_ENV === 'preview' && defaultBranches.has(branch);
  const enabled = env.VERCEL_ENV
    ? officeDefault || (env.VERCEL_ENV === 'preview' && branch === 'feat/room-cutover')
    : env.NEXT_PUBLIC_ROOM_PREVIEW === '1';
  return { enabled, officeDefault };
}

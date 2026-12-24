# Office default on dev

Open `/play` on the dev or feat/dev-office-default Vercel Preview. Use `/play?room=0` to force Classic without loading the office. The older feat/room-cutover Preview still requires `/play?room=1&office=1`. The office opens at the terminal. Explore Office opens the optional case picker. Classic View is remembered in this browser until Back to office is selected. The original mounted game owns authentication, unlocks, scoring, sessions and submissions. Research uses its existing game UI. The office stores clues locally and syncs signed-in case progress through the mystery endpoint. Use isolated dev test accounts only. No schema changes.

The build creates the same-origin office under `public/office` and the older desk renderer under `public/room` from `office/studio`. No fixture server or mock keys are bundled. Renderer licenses and texture credits are under `office/`. A clean production build leaves the pilot off. Revert the feature on dev for rollback. Avoid refreshing active rounds.

Preview CI runs the existing game tests plus an authenticated Freeplay round from the default desk, checking all ten answers and session completion against dev. Confirm the new test runs on the feature and dev previews. Test the first-person case separately, including a reload after picking up the printout, calling the directory, finishing a round, and making the final call. Do not use a live participant for testing.

## Rollout

Keep production on Classic. For the default entry test, build and serve with VERCEL_ENV=preview and VERCEL_GIT_COMMIT_REF=dev. Run `node scripts/room-smoke.mjs --entry --default` against the isolated local server before widening access. Verify first-time and returning player menus on a phone and desktop. Confirm that the research screen opens without a case request or an answer submission. Check that Classic View survives reload and that Back to office restores the desk.

Before any wider rollout, review existing permitted aggregate counts of research starts and completions against comparable periods. Only compare menu abandonment if existing data supports it. No new research tracking or participant assignment is part of this pilot. If participation drops, pause expansion and direct new visits to `/play?room=0`. Let active rounds finish.

## Local builds

Set NEXT_PUBLIC_ROOM_PREVIEW=1 and use npm run build before npm start. For the older desk smoke suite, run node scripts/build-office.mjs before starting the local dev server.

## Local test

Use an isolated checkout without linked environment files. In PowerShell run

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL='http://127.0.0.1:54329'
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='local-test-only'
$env:NEXT_PUBLIC_ROOM_PREVIEW='1'
npm.cmd run dev -- --hostname 127.0.0.1 --port 4361
```

Use /play?room=1 on desktop. On a portrait phone use /play?room=1&phone=1. The extra parameter enables the portrait opening. Compact devices otherwise open directly in the full CRT. This dummy backend cannot sign anyone in. In a second terminal run `node scripts/room-smoke.mjs` with Chrome installed. The script supplies a temporary profile and deck in isolated browser contexts, mocks API requests and blocks external browser traffic. It does not exercise real authentication, persistence or research collection.

## Release rehearsal

Run `node --test scripts/room-build.test.mjs` to check the shared Vite and Next build policy. Hosted Classic builds reject stale generated directories. Use a clean checkout for the rehearsal, with only the dummy Supabase values above and Chrome installed.

1. Set VERCEL_ENV=production, VERCEL_GIT_COMMIT_REF=dev and NEXT_PUBLIC_ROOM_PREVIEW=1 locally. The conflicting flags deliberately test that production wins.
2. Run npm ci, npm run build and npm run start -- --hostname 127.0.0.1 --port 4362. Run `node scripts/room-smoke.mjs --disabled` in a second shell with the same dummy settings. Expect Classic on direct entry, desk opt-in and phone office opt-in. Expect zero renderer or mystery requests.
3. Stop the server. Rebuild with VERCEL_ENV=preview and VERCEL_GIT_COMMIT_REF=dev. Serve on 4361 and run both `node scripts/room-smoke.mjs --entry --default` and `node scripts/room-smoke.mjs --modes --default`.
4. Before release, separately review migration history and permissions, real-device sign-in, returning saves, multiplayer, and rollback. Local fixtures cannot certify those services. A production release and making the office the production default require separate decisions.

## Staged office rollout

The production build gate still wins. These controls only operate on builds that already include the office. No remote rollout is enabled by default.

For a controlled preview set OFFICE_REMOTE_ROLLOUT=1 at build and runtime. The server then reads the JSON integer in app_settings under the separate key office_percent when entering /play. It does not modify feature_flags. An absent or invalid value, read failure or timeout selects Classic. Leave the switch enabled for rollback and set the percentage to 0. Removing the switch restores the normal preview default. Never change the setting in a live environment as part of a rehearsal.

New visits use a stable browser bucket. The choice is per browser, not per account. The office URL cannot override an exclusion. Active tabs retain their mounted game until navigation. Use /play?room=0 for immediate individual fallback. This is a presentation switch, not access control.

### Test before expanding

Use the isolated preview setup above and set NEXT_PUBLIC_SUPABASE_URL=https://fixture.supabase.co in both shells for the duel fixture. Run node scripts/room-smoke.mjs --default with each additional flag below.

- --duel runs two independent browsers with realtime unavailable. Verify both can accept and that a player who finishes second sees the correct reason.
- --deadlock covers five floors, 25 decisions, an unavailable shop, a dropped last transition and one finalization.
- --case starts after collecting the two physical clues and checks verification, a complete Freeplay round, the false lead, final call and closed case save.
- --soak records cold preload, renderer document count and JS heap and DOM samples over ten returns. It does not measure GPU memory.

Run node --test scripts/room-build.test.mjs scripts/office-release.test.mjs for the build, activation, entry and API checks.

Before widening access, verify the remote switch on an isolated preview, then test on physical iOS Safari and Android Chrome. Check first visit, email verification, returning saves across devices, collecting both clues from scratch, audio controls, reduced motion, keyboard navigation and a full Daily and Expert round. Use two dedicated tester accounts for a real PvP match and verify Deadlock rewards, XP, achievements, leaderboard and reconnect against the dev services. Do not enroll testers as research participants.

After separate production approval and a release that explicitly permits the office, start at 0 with the control enabled. Rehearse rollback, then consider 5, 25 and 100 percent after reviewing each stage. Use existing error logs and permitted aggregate counts of starts and completions. Stop expansion for access failures, lost progress, unexpected research changes or significant regressions against the previous baseline. Return the percentage to 0 for affected new visits and let existing rounds finish. Keep the previous deployment available.

### Rehearse the remote control locally

Use a clean preview build with the dummy browser credentials above. Set OFFICE_REMOTE_ROLLOUT=1, SUPABASE_URL=http://127.0.0.1:48330 and SUPABASE_SERVICE_ROLE_KEY=local-only at build and runtime. Serve on 127.0.0.1 port 48329. Run `node scripts/office-rollback.mjs` in another terminal. It serves only the loopback settings fixture, checks both sides of the 5% boundary, rollback with an open tab, service failure and restored entry with 150 ms latency and 3 Mbps download. An actual remote setting change requires separate authorization.

Preview CI also exercises two disposable dev players, a second sign-in, stale case saves, an unrated lobby handshake and a Deadlock checkpoint. It cancels before any rated play and abandons the test run after verifying recovery. It does not certify ranked results, rewards, cross-device rendering or a production migration.

### Tester handoff

Use a dev-only account. Test on iOS Safari, Android Chrome and desktop. Record the build, device, browser, approximate connection, time to usable sign-in, and the first action that felt slow or failed. Exclude codes, email addresses, session links and participant details.

1. Open the desk, play Freeplay, resize or rotate mid-round and confirm one result. Try Classic and return to the desk.
2. Open a new mystery, find the printout and directory, and sign in on another device. Check the notebook before continuing. Verify the message, finish a Freeplay round and resolve the final call.
3. Play against a consenting tester, check that both see the same outcome and compare progress after reconnecting. Pause Deadlock at a shop, reopen it on a second device and check inventory, score and floor.
4. Verify Daily and Expert, progress, achievements and leaderboards. Avoid Research Mode during tester sessions.
5. Review feedback after 48?72 hours. A 24-hour deployment share needs renewal for subsequent days. Record failures and retest fixes before any production decision.

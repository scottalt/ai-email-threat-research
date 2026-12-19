# Opt-in office for dev

Open `/play?room=1&office=1` on the feat/room-cutover or dev Preview after signing in and creating a callsign. Plain `/play` stays Classic. The office has Just Play and Mystery. The original mounted game owns authentication, unlocks, scoring, sessions and submissions. Research uses its existing game UI. The office stores clue flags in this browser. Use isolated dev test accounts only. No schema changes.

The build creates the same-origin office under `public/office` and the older desk renderer under `public/room` from `office/studio`. No fixture server or mock keys are bundled. Renderer licenses and texture credits are under `office/`. A clean production build leaves the pilot off. Revert the feature on dev for rollback. New visits without the two query parameters do not need the office. Avoid refreshing active rounds.

Preview CI runs the existing game tests plus an authenticated Just Play Freeplay round, checking all ten answers and session completion against dev. Confirm the new test runs on the feature and dev previews. Test the first-person case separately, including a reload after picking up the printout, calling the directory, finishing a round, and making the final call. Do not use a live participant for testing.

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

To check default-off behavior, unset NEXT_PUBLIC_ROOM_PREVIEW before building, keep the dummy Supabase variables, run npm.cmd run build and serve with npm.cmd run start -- --hostname 127.0.0.1 --port 4362. Run `node scripts/room-smoke.mjs --disabled`. Even the opt-in URL should request zero room assets.

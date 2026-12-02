# FinSight Simulator

One static site that runs the FinSight admin dashboard and the FinSight farmer app on the same synthetic data.

- `index.html`, `shell.js`, `shell.css`: the simulator page (side by side view, mobile tabs). The controls are a floating panel opened from **Show controls** in the top bar (closed by default, Esc closes it), so the two apps use the full width. The current clock time is always shown in the top bar. On phones the controls are their own tab.
- `core/sim-core.js`: the shared core. Demo clock (Live Dhaka time or Manual; play, pause, speed), scenario log, the reading formula, the status rules (Critical, Warning, Watch, Device issue, Offline), acknowledgements, admin messages and read receipts. State lives in localStorage and is announced with BroadcastChannel, so tabs and iframes stay in step.
- `core/engine.js`: the shared monitoring engine. One implementation of species limits, incidents (`INC-<pond>-<code>-<time>`), recovery confirmation (4 normal readings over 45 min), reading-gap rules and device incidents. Admin and farmer both call it, so they cannot disagree.
- `core/tokens.css`: the shared design tokens (brand primitives, status colours, botanical chart palette, 12px card radius, chart rules, motion). Both apps load it before their own CSS.
- `data/data.js`: the single shared data set (50 invented ponds, species and thresholds, messages, history). Both apps load it.
- `admin/`: the admin dashboard (from ccda/dashboard), patched to read the core.
- `farmer/index.html`: the farmer app (from v21.1), patched to read the same core. It shows ponds PD-103 and PD-142 (owner Monir Bepari).

## Tests
`python3 -m http.server 8765` then `NODE_PATH=$(npm root -g) node tests/sync.spec.js` (needs Playwright). Checks that both apps agree on status, incident IDs, acknowledgements, recovery, species pH limits, messages and persistence, share the same tokens, carry no simulator wording or fake delivery claims, and do not overflow at 320, 390 and 1440 px.

## What the prototype does not do
No real SMS, voice calls or push, no real devices, no sign-in or pond authorisation, no sync between phones (state is kept in the browser). These need a backend and field work. Species limits are drafts pending expert review, and the Bangla needs a native review.

## Changes to the two apps
- Admin: readings, status, battery, tamper, "last seen", acknowledgement, messages and the clock come from the core. Status rules are unchanged.
- Farmer: ponds and species come from data.js; the clock, readings and scenario log come from the core; acknowledgement and messages are shared. Temperature no longer raises a Watch status (the admin rules do not use it), and the wording was updated. The in-app preview tools were replaced by the simulator panel. Simulated dates now start on 26 Nov 2026 (same as the admin).
- Not changed: tokens, colours, layout, Bangla/English, light/dark.

## Demo clock
- **Live · Dhaka (default for new visitors).** The time of day is the real current time in Bangladesh (`Asia/Dhaka`, UTC+6, read with `Intl.DateTimeFormat`, so it does not depend on the viewer's time zone) and advances in real time. The shell shows it with a "Dhaka time" label. Scenarios apply at "now" as usual. The day rolls over at Dhaka midnight. The calendar date in the two apps stays the fixed demo date (26 Nov 2026 is day 0); only the time of day follows the real clock.
- **Manual.** The previous behaviour: play / pause, speed Slow / Normal / Fast, Dawn 05:10, Day 14:00 and +1 hour. Choose Manual, or press any of those controls while Live: the clock stays at the current Dhaka time and continues manually from there. Choosing Live again snaps back to Dhaka time and clamps anything recorded later than that to "now".
- State is the `live` flag (plus `liveDay`) in the existing `finsight-sim-v1` record. Every new visit (new tab or reload in a new tab) opens in Live, including for returning visitors whose saved state was Manual; Manual only lasts for the browser tab where it was chosen. "Reset the whole demo" starts a fresh state, which is Live.

## Run locally
`python3 -m http.server` in this folder, then open http://localhost:8000/. No build step.

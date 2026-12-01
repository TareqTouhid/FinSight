# FinSight Simulator

One static site that runs the FinSight admin dashboard and the FinSight farmer app on the same synthetic data.

- `index.html`, `shell.js`, `shell.css`: the simulator page (control panel, side by side view, mobile tabs).
- `core/sim-core.js`: the shared core. Demo clock (play, pause, speed), scenario log, the reading formula, the status rules (Critical, Warning, Watch, Device issue, Offline), acknowledgements, admin messages and read receipts. State lives in localStorage and is announced with BroadcastChannel, so tabs and iframes stay in step.
- `data/data.js`: the single shared data set (50 invented ponds, species and thresholds, messages, history). Both apps load it.
- `admin/`: the admin dashboard (from ccda/dashboard), patched to read the core.
- `farmer/index.html`: the farmer app (from v21.1), patched to read the same core. It shows ponds PD-103 and PD-142 (owner Monir Bepari).

## Changes to the two apps
- Admin: readings, status, battery, tamper, "last seen", acknowledgement, messages and the clock come from the core. Status rules are unchanged.
- Farmer: ponds and species come from data.js; the clock, readings and scenario log come from the core; acknowledgement and messages are shared. Temperature no longer raises a Watch status (the admin rules do not use it), and the wording was updated. The in-app preview tools were replaced by the simulator panel. Simulated dates now start on 26 Nov 2026 (same as the admin).
- Not changed: tokens, colours, layout, Bangla/English, light/dark.

## Run locally
`python3 -m http.server` in this folder, then open http://localhost:8000/. No build step.

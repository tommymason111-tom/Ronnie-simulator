# Development status

The master task list. Kept by the chief-of-staff session; agents report to it and it updates this file at each milestone.
- Background and history: `docs/wiki/` (index.md first; decisions.md is the owner's calls).
- Code map: `docs/WHERE.md` (grep it).
- Live branch: `claude/ronnie-webxr-quest-x7q4x5`.

**Last updated:** 2026-12-08. **Live:** 2.31.343.

## In progress (one agent per area; briefs are condensed in the session scratchpad: brief_*.md)
| Area | Scope | Shared dependency |
|---|---|---|
| **Weapon & item assets** | Remodel every gun, throwable and item with real materials. One config-driven asset system with named nodes (grip_R/L, muzzle, mag, eject, sight). Reference sheets and exploded views in `docs/weapons/`. Part animations, effects, LOD, a 20-player test. | Its nodes feed the first-person grips, the third-person holds and the shop preview. |
| **Weapon shop** | Redesign the S&D buy screen: the weapon is the centrepiece with studio lighting independent of the map, drag and pinch to inspect, stats from the config, EQUIP, safe areas, stops rendering when closed. | Weapon asset config; the UI manager. |
| **First person** | Per-character first-person arms built from each character's own model. Hands at least as good as Whole Squad's. Fix the long arms at the root. A real grip per weapon, kept above the buttons. Bob, sway and transitions, in every mode. | Weapon nodes. |
| **Third person** | No "jelly": body, arms and held items move as one. Walk, run and sprint cycles; upper-body holds; blends out of emotes and knockdowns; remote bodies stay coherent; 20 players. | Weapon nodes; the rig. |
| **UI / HUD / menus** | 1) Feed Ronnie over Settings (root cause). 2) Audit every element. 3) A central UI state manager, screen regions and input rules (built on main.js `layout()`). 4) The notification system. 5) The Settings redesign. 6) An overlap test across every state. | The shop registers with it. |
| **Imposter** | Cap at 2 imposters. Fix all 9 audit flaws: voice gating, per-player roles, host-handover state, a kill gap, refusal feedback, imGone, line of sight, discussion time, the small ones. | No server change without the owner. |

## Awaiting the owner
- **The Connor skin test:** shown, never released without their OK.
- **Lewis's shirt slit, Ian's BBQ intro title position, which modes to lock:** still undecided.
- **Server deploys:** always ask first. None are pending.

## Done (2026-12-08)
| Area | What |
|---|---|
| **Emote overhaul** | All 15 characters plus the shared four (2.31.313–.331). Ollie's MY HONEST REACTION kept as the ORIGINAL. Lewis's TOO TALL is the NEW one. Harry's ON A DATE is now a walk side by side (.336). Props are detached when an emote ends (.335). |
| **Character model rework** | REJECTED by the owner: keep the original models. Don't propose it again unless asked. |
| **Loading screens** | Arm lines the same for everyone, and the jitter fixed (.337). |
| **Imposter** | Up to 4 imposters (.338), now being capped back to 2. |
| **Attacks** | Attackers teleport in front of the target; the target is locked and made to watch; the attacker is hittable straight after; a small card for someone else's attack (no tagline or name chip, the name in red, crisp); 2 s of protection with a grey blink after a player hit (.339–.340). |

| **Dev mode** | Picking a dev map or OPEN TEST ROOM used to reload the page on purpose; now it starts in place, with no reload (.341, tests/deventer). |

| **Test health** | (.343) bbqmode: game bug fixed, Ian could be walled in at the grill by the garden's bed blockers and now blinks over if stuck for 2 s. attackscene, inkfilm, bubbles, impeject, modepicker, hudoverlap and crowd20: test fixes (speech bubbles and the game clock). boss and sndgunhold: flaky, pass on re-run. |

## Known issues
- **Not done:**
  - Real-phone performance with 20 players has not been tested; everything is SIMULATED in headless Chromium.
  - WebKit can't be downloaded here (cdn.playwright.dev is blocked), so Safari has only been checked as Chromium at 3x.
- **Small emote problems left:**
  - Ethan's pad and Ben's plane can clip walls.
  - Ben's wink closes both eyes.
  - Aidan W's beard is rigid.
  - TOO TALL goes through ceilings lower than 2.8 m.
- **arms test flaky:** phone:run hand speed sits right at its limit (9–12 m/s against 8/12); not a regression. The third-person agent may fix it.
- **stress20 D (smoothness) never ran:** it crashes while other agents use browsers; it needs a quiet machine.
- **Test runs:** the full suite takes 7 h or more while agents test in parallel. Run it only when the machine is quiet.

## Next
When the area agents finish:
1. Merge-check the weapon nodes with the first- and third-person grips.
2. Run the full regression suite on a quiet machine.
3. Run a 20-player stress test across the combined changes.

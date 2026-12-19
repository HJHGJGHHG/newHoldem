# Improvements Since Fork

This record covers the changes on `main` after the fork baseline at `3e1ba30`.
The baseline remains the first commit in the current remote history. The fork follow-up work contains 21 commits from 2026-12-14 through 2026-12-19, with 175 files changed, 3,350 insertions, and 429 deletions.

## Scope and release themes

- Desktop table layout was made easier to read at large viewport sizes. Action controls, player cards, pot values, countdowns, hand-strength labels, and suit colors now follow a consistent visual hierarchy.
- Poker actions and hand names were made explicit in English. Bet presets now include one-third-pot sizing, and review labels cover repeated limp and legacy all-in cases.
- The table toolbar includes a position-aware preflop range reference. The bot preflop policy now prices responses by raise size, relative position, effective stack, multiway pressure, short-stack conditions, and bot style.
- Table history and hand review traffic were reduced through incremental synchronization, review caching, compressed static assets, and lazy loading for the 3D table.
- Settings gained player feedback, safer scrolling, zero-chip rebuy validation, and a draggable chat panel. Automatic actions are limited to the current hand, and empty or all-AI tables are removed after settlement.
- Local-player action and award information is displayed above the player nameplate so it stays within the player card.

## Complete commit record

The entries below are ordered from the fork baseline toward the current tip.

| Commit | Date | Area | Improvement |
| --- | --- | --- | --- |
| `a3177f6` | 2026-12-14 | Table state | Persisted table preferences, action deadlines, and room defaults across reloads and reconnects. |
| `2b371f3` | 2026-12-14 | Desktop table | Improved desktop table placement, action layout, seat presentation, and host bot-removal handling after settlement. |
| `0edf51e` | 2026-12-14 | Action panel | Widened the desktop action panel and shortened the countdown label to keep action controls on one line. |
| `ed3cf09` | 2026-12-14 | Poker interaction | Added one-third-pot sizing, contextual English action labels such as `BET`, `RAISE`, `3-BET`, `CALL`, `LIMP CALL`, and `LIMP RAISE`, plus English hand-name rendering. |
| `74fa49c` | 2026-12-15 | Review and labels | Corrected repeated limp labels and classified legacy all-in review actions consistently. |
| `16f2ad0` | 2026-12-15 | Action feedback | Showed current hand strength while the player has available action controls. |
| `7f5f292` | 2026-12-15 | Action feedback | Positioned hand strength beside the action countdown for a compact action status row. |
| `c97d51e` | 2026-12-15 | GTO reference | Added a position-based preflop range quick-reference table to the in-game toolbar with shared range data and tests. |
| `4750a83` | 2026-12-15 | Responsive UI | Added proportional viewport scaling so the desktop table uses the available screen size more effectively on large displays. |
| `1c5f4d5` | 2026-12-15 | Card rendering | Applied four-color suit rendering across cards, hand rankings, portraits, and 3D textures. |
| `251b01c` | 2026-12-15 | Card rendering | Adjusted diamond rendering to the requested orange color. |
| `293c73d` | 2026-12-17 | Player feedback | Added an in-table feedback form in settings, server handling, SQLite persistence, and the related client flow. |
| `297eeab` | 2026-12-17 | Performance | Removed the external font dependency, added local font delivery, compressed static responses, configured asset caching, and lazy-loaded the 3D table scene. |
| `5af6a64` | 2026-12-17 | Layout precision | Aligned action, call, bet, pot, and amount typography to improve numeric readability. |
| `9b3e33c` | 2026-12-17 | Performance | Reduced table-history synchronization payloads, deferred review loading, added hand-review caching, and centralized socket send handling. |
| `34c3b88` | 2026-12-18 | Player controls | Aligned the local player's cards and added persistent `CHECK/CALL` and `CHECK/FOLD` pre-action controls with shared behavior tests. |
| `93fcdec` | 2026-12-18 | Settings and chat | Made settings content scroll to the action buttons, restricted rebuy to zero-chip states, and made the in-table chat panel draggable. |
| `beee76a` | 2026-12-18 | Table lifecycle | Removed tables with no human players after settlement and limited automatic check/call or check/fold behavior to the current hand. |
| `5dfdb80` | 2026-12-18 | Player card | Moved the local player's action result and award above the nameplate to keep the player card within its visual bounds. |
| `05bd4c7` | 2026-12-19 | Bot strategy | Added raise-size and price-aware preflop defenses that account for relative position, effective stack, and bot style. Added focused bot tests and documented the policy. |
| `dec90a1` | 2026-12-19 | Bot strategy | Expanded preflop decisions for multiway pots, short stacks, squeeze pressure, cold four-bets, and legal short all-ins. |

## Verification coverage added or updated

The change set includes or updates tests for the poker engine, hand evaluation, bet presets, action labels, pre-actions, table synchronization, review caching, socket sends, bot decisions, GTO quick-reference data, session review, and related UI support utilities.

The repository validation commands are:

```bash
npm test
npm run lint
npm run build
```

## Deployment note

The application remains a single-port Node.js service with the existing Docker and reverse-proxy configuration. This documentation commit records the already-present implementation history and does not change runtime configuration or secrets.

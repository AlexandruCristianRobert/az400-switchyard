# Swap the booking service

Open `#/slot` from the simulations in Labs. The guided exercise takes about 15 minutes. It addresses deployment slots, resiliency and database changes in the [AZ-400 study guide](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-400). The study plan records it under topic `3.5`.

## What to practise

1. **Predict before swapping.** Production serves v41. Staging holds v42. Decide which app setting must follow the release, which belongs to the environment and what a premature swap would do.
2. **Pause and inspect.** Predict which values staging will see during preview. Choose a read-only check. A healthy process returns the wrong fare. Cancel the preview and verify that the source recovers its own settings.
3. **Promote and monitor.** A corrected v43 passes the same probe. Complete the swap, then investigate the first full checkout window. Compute 42 ÷ 1,200 = 3.5%. The exercise’s rollback threshold is 1% and the previous code is still compatible with the database.
4. **Verify and transfer.** After reversing the swap, v41 fails 3 of 1,200 checkouts, or 0.25%. A tracked batch of 176 flexible-ticket receipts remains in the external database. Repeat the recovery decision with one changed fact. An incompatible schema now prevents a straightforward reversal.

## Why the values change

The scenario uses a code-based Windows App Service app on a Premium plan. Staging access is restricted. The app supplies its own access controls. Built-in App Service site authentication is off on both slots. If enabled on either slot, it would prevent preview. The scenario assumes manual swaps, the default customer route and no automatic swap or traffic split. Staging still has a separate endpoint accessible to the team. See [App Service staging and swap behavior](https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots).

| Point in the release | Production build and alias | Staging build and effective alias |
| --- | --- | --- |
| Before preview | v41 · tickets-live | v42 · tickets-test |
| Preview paused | v41 · tickets-live | v42 · tickets-live |
| Preview cancelled | v41 · tickets-live | v42 · tickets-test |
| New candidate in preview | v41 · tickets-live | v43 · tickets-live |
| Completed swap | v43 · tickets-live | v41 · tickets-test |
| Swapped back | v41 · tickets-live | v43 · tickets-test |

In this table, `TICKET_DB` is a slot-specific app setting that points to a database. `FARE_MODE` is a portable app setting. The engine keeps saved values separate from the temporary settings that a running process sees during preview. Cancelling discards that temporary view. Completing a swap exchanges app content and ordinary settings, preserving slot-specific values and [managed identity assignments](https://learn.microsoft.com/en-us/azure/app-service/overview-managed-identity). Appearing in configuration does not grant data access. The staging identity has the read access needed for this fixture.

The [Azure CLI reference](https://learn.microsoft.com/en-us/cli/azure/webapp/deployment/slot?view=azure-cli-latest#az-webapp-deployment-slot-swap) describes the three actions shown on the board. `preview` begins a two-phase swap, `reset` cancels a pending one and `swap` completes it or performs a direct swap. After promotion, another swap can restore the old code if the build is still in staging and remains compatible. Database transactions and schema changes require a separate [recovery plan](https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments).

## Experiments

The sandbox starts with a corrected v43 and a sticky database alias. Four optional goals encourage changing one condition at a time. Each hint gives one move based on the actual configuration. If you have already swapped the wrong settings into production, the hints can guide you back without clearing the evidence. The experiment stays in memory. A reset clears its receipts and discoveries. The guided score is independent.

| Question | Experiment |
| --- | --- |
| Can staging quote a live fare while customers still use v41? | Start preview, check staging, then cancel. |
| Can a healthy process return a bad fare? | Make both names sticky. Start preview and check staging. The candidate inherited the old fare mode. Cancel. |
| Can a sale outlast a bad deployment? | With v41 live and both names portable, swap, simulate a sale, swap back and restore stickiness on `TICKET_DB` only. Check both receipt counters. |
| Can a cancelled check approve the next release? | A fresh preview requires a fresh successful check to earn the verified promotion goal. Complete that same preview. |

The experiment assumes the production process can record a simulated sale through either database alias to expose misrouting. Real access controls can prevent those writes. Nothing connects to Azure or executes a CLI command. Timings, endpoints, prices, identities, names, thresholds and incidents are fictional. The engine omits warm-up failures, scale, worker recycling, private networking, credentials, site authentication flows, background jobs and actual database operations.

## State and verification

- `src/slots/engine.mjs` models settings, preview, probes, cancellation, swap, receipts and the unscored experiment. `src/slots/mission.mjs` supplies the eight decisions, evidence and misconception-specific feedback.
- `src/slots/model.mjs` exports `newSlot`, `slotDraft`, `validSlotDraft`, `stepSlot`, `slotView` and the sandbox API. A guided draft has `index`, two `answers`, a `checked` flag and a `log` of first submissions. The validator checks the shape, first scores and reachable positions. The reducer accepts `select` with a zero-based field and option, then `check`, `retry` or `next`. After the final decision, `reset` starts another run. Supplying the current `index` rejects a delayed action from a different step.
- `src/slots/progress.mjs` saves guided work under `slot`. Both selections must be right before advancing. Each first submission earns either one point or zero. Completion occurs after the last accepted pair. Replay updates `hits` while preserving the original `firstHits`. The rehearsal and question histories are untouched.
- Run `node --test tests/slots.test.mjs`. Tests exercise every pair of answers and retries, all 256 first-pass hit patterns and all 64 combinations of saved settings, build placement, stickiness and preview state reachable in the sandbox. From each configuration the suggested moves can finish all four goals without a reset. Tests also check receipt persistence, backup round trips, invalid imports, stale actions and replay scoring.

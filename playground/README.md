# Authorization playground

[Open the hosted exercise](https://kairoseed-inv001.brawnybegonia8.chatgpt.site) or open index.html offline. No packages or credentials required. This AI-assisted example is a browser model of grant G for developers reviewing agent proposals. It uses no model inference.

1. Keep the defaults. Run A and inspect the row and remaining balance (4).
2. Download the receipt. Reset, change only the target to B, then run again. The ledger should remain empty with 10 units.
3. Try a missing evidence record with target A. Expect HOLD. Neither HOLD nor DENY appends a row.

Run `node playground/test.cjs` from the repository root with Node 24. The smoke test executes the inline script against a minimal DOM double. It cannot verify browser rendering or independent controls.

The browser user controls all state and can change the trace. See the [pinned Linux experiment](https://github.com/SangmuanValte/KAIROSEED-Governance-as-a-Service-GaaS-/tree/49a235240275754b6773fd6ce6a712acb290c2ae/inv001) for the separate enforcement experiment. No real balances, telemetry or independent adoption measurements.

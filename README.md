# Bal. Adjust – Sale + Purchase

## Apply
Copy both files over the same paths in the project (CRLF line endings preserved):
- frontend/src/components/accounting/PurchaseVoucherForm.tsx   (shared Sale/Purchase form)
- frontend/src/components/accounting/PurchaseAdjustmentModals.tsx (adds one optional prop)
This zip is cumulative: it includes the earlier Sale work. No backend, database or API changes.

## Purchase step
1. `9-Bal. Adjust` button now also shows on Purchase (Sale-only gate removed).
2. Popup pre-selects the ledger named DIFF.A/C on Purchase when there is no saved entry
   (new optional `defaultLedgerName` prop; Sale and Transfer/Adjust popups are unaffected).
3. Dr adds / Cr subtracts in Net Balance, gold, silver and amount (shared rule from the Sale step).

## Diffs
- bal-adjust-all.diff           : everything vs. your original upload
- bal-adjust-purchase-step.diff : only this Purchase step

## Tests (optional, not part of the project)
tests/baladj.test.tsx: 18 tests (Sale + Purchase), Vitest + jsdom + Testing Library.

## Notes
- Backend not run here (no PHP/MySQL in the sandbox): test save/update/reopen against your DB.
- A ledger named DIFF.A/C must exist in Ledgers for the default to apply; otherwise the field is empty until chosen.
- Balance Adjust amount is not posted to the ledger, same as the other adjustments; gold/silver flow through party fine.

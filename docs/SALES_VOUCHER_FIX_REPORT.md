# Sales Voucher Fix Report

**Date:** 2026-12-22  
**Route:** `/accounting-vouchers/sale` & `/accounting-vouchers`

## 1. Original JWERP Behavior
- Sales voucher (`voucher_type = 'SALES'` in DB, `'SALE'` in UI) posts balanced double-entry (`Dr Party / Cr Silver Sales Account`), updates `ledgers.current_balance`, writes `daily_transactions`, and updates `cashbook_entries` / `daily_balances` only when Cash/Bank receipt entries are present (credit sales are excluded from Cashbook).
- Supports Create, View, Edit (reverses prior postings before reposting), Cancel/Delete (reverses postings & marks `CANCELLED`), and Prev/Next navigation.

## 2. Existing New ERP Behavior & Identified Problems
- `GET /api/accounting-vouchers` and `POST/PUT/DELETE /api/accounting-vouchers` failed with HTTP `500` (`Unknown column 'v.deleted_at'`, `v.voucher_no`, `v.net_amount`, `l.ledger_name`, `l.group_id`) because the live `rudra_silver` DB uses the JWERP schema (`vouchers.voucher_number`, `total_debit`, `total_credit`, `voucher_type = 'SALES'`, `ledgers.name`, `ledgers.code`, `ledgers.account_group_id`).
- `AccountingEngine::post()` and `reverse()` targeted legacy `ledger_postings` instead of updating `voucher_entries`, `ledgers.current_balance`, `daily_transactions`, `cashbook_entries`, and `daily_balances`.

## 3. Code Changes
- **[AccountingVoucherController.php](file:///d:/xampp/htdocs/rudra-silver/backend/controllers/AccountingVoucherController.php):** Added `usesJwerpSchema()`, `toDbVoucherType()` (`SALE` → `SALES`), and `toUiVoucherType()` (`SALES` → `SALE`) across `list()`, `view()`, `adjacent()`, `create()`, `update()`, `delete()`, `cancelInvoice()`, `nextVoucherNo()`, and `seriesList()`. Hydrated `sale_items` into `items` on `view()` when `reference_type = 'SALE'`.
- **[AccountingEngine.php](file:///d:/xampp/htdocs/rudra-silver/backend/services/AccountingEngine.php):** Added JWERP-schema `post()` and `reverse()` to atomically update `voucher_entries`, `ledgers.current_balance`, `daily_transactions`, `cashbook_entries`, and `daily_balances`.
- **[PartyLedgerSync.php](file:///d:/xampp/htdocs/rudra-silver/backend/services/PartyLedgerSync.php) & [VoucherAllocationService.php](file:///d:/xampp/htdocs/rudra-silver/backend/services/VoucherAllocationService.php):** Added JWERP schema compatibility for `getSystemLedger()` and `reverseAllocations()`.

## 4. Test Performed & Result
- `POST /api/accounting-vouchers` (`SALE`, `₹3,200.00`): HTTP `200`, Trial Balance shifted from `₹926,067.68` to `₹929,267.68` (`DR = CR`).
- `DELETE /api/accounting-vouchers/{id}`: HTTP `200`, Trial Balance returned to `₹926,067.68` (`DR = CR`).
- `GET /api/accounting-vouchers/42`: HTTP `200`, returned JWERP Sale `RS-INV-0008` with items & entries.
- **Remaining Issues:** None.

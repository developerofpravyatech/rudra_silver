# JWERP Old Software vs Rudra Silver ERP — Sales & Purchase Comparison

**Project:** Rudra Silver ERP (`d:\xampp\htdocs\rudra-silver`)  
**Legacy Reference:** `JWERP/` (`avoucher.md`, FoxPro tables, `JWERP/rudra-silver/backend`, `JWERP/rudra-silver/docs`)  
**Date:** 2026-12-22

---

## Executive Summary

Inspection of the live `rudra_silver` MySQL database revealed that the active database has **85 tables** matching the normalized **JWERP/rudra-silver** schema (`sales`, `sale_items`, `purchases`, `purchase_items`, `vouchers`, `voucher_entries`, `stock_transactions`, `daily_transactions`, `daily_balances`, `cashbook_entries`, `transaction_adjustments`, `payment_modes`, `number_series`, `ledgers`, `account_groups`, `customers`, `suppliers`, `items`, `units`, `users`), with a **perfectly balanced Trial Balance**:

- Total Debit: `₹926,067.68`
- Total Credit: `₹926,067.68`

However, the active Core PHP backend in `backend/` was written against an **older schema** (`vouchers.voucher_no`, `vouchers.deleted_at`, `vouchers.account_id`, `ledgers.ledger_code`, `ledgers.ledger_name`, `ledgers.group_id`, `items.code`, `items.name`, `users.name`, `users.hashed_password`). As a result, live endpoints returned HTTP 500:

| Endpoint | Status Before Fix | Root Cause |
|---|---|---|
| `GET /api/accounting-vouchers` | `500 Internal Server Error` | `Unknown column 'v.deleted_at'` in `AccountingVoucherController.php` |
| `GET /api/ledger/dropdown` | `500 Internal Server Error` | `Unknown column 'l.ledger_code'` / `'l.group_id'` in `Ledger.php` |
| `GET /api/ledger/dropdown?purpose=purchase` | `500 Internal Server Error` | Old `ledgers` column names in `Ledger.php` |
| `GET /api/v1/items?limit=5` | `500 Internal Server Error` | Old `items` column names in `Item.php` |
| `POST /api/v1/auth/login` | `401` (Fixed earlier) | `users.password_hash` / `full_name` / `phone` / `role_id` vs old column names |
| `POST /api/v1/auth/register` | `500` | `Unknown column 'name'` in `User::create()` |

---

## Feature-by-Feature Comparison

| Feature | Old JWERP (`JWERP/`) | Current New ERP (`rudra-silver`) | Required Action |
|---|---|---|---|
| **Sales Voucher** | Full entry (`3` in Daily Entry), `SALES`, Dr Party / Cr Sales / Cr CGST / Cr SGST, stock OUT | `/accounting-vouchers/sale` uses `JournalVoucherForm` (`voucherType='SALE'`); DB `vouchers.voucher_type` uses `'SALES'` | Map `SALE` ↔ `SALES` in backend API; keep existing UI unchanged |
| **Purchase Voucher** | Full entry (`4` in Daily Entry), `PURCHASE`, Dr Purchase / Dr Input CGST / Dr Input SGST / Cr Supplier, stock IN | `/accounting-vouchers/purchase` (`PurchaseVoucherForm.tsx`) supports items, Less popup, Preview/PDF/Print/WhatsApp, Payment/Receipt/Material/Bhav/Transfer/Balance/Commission/Final Adjust | Fix backend API compatibility with live `rudra_silver` schema so list/view/save/edit/cancel/delete work end-to-end |
| **Item Calculations** | `Net = max(0, Gross - Less)`, `WastageWt = Net * Wstg% / 100`, `Fine = (Net + WastageWt) * Tunch / 100`, `MetalAmt = (Net > 0 ? Net : Qty) * Rate`, `GST = Taxable * GST% / 100` | `PurchaseVoucherForm` computes Net, Fine, MetalAmt, Labour, Other, Row Total | Preserve formula parity; verify `JewelleryCalc.php` parity & unit preservation (`Gm`/`Kg`) |
| **Account Selection** | Party selected from eligible groups (`Sundry Creditors`, `Karigar` for Purchase; `Sundry Debtors` for Sale), displays `Group#` | `SearchablePartySelect` calls `/api/ledger/dropdown?purpose=purchase` | Fix `Ledger::getAllForDropdown()` & `getPurchasePartiesForDropdown()` for live schema (`ledgers.code`, `name`, `account_group_id`, `party_type`, `current_balance`) |
| **Previous Balance** | Shows party's prior balance (`DR`/`CR`, Gold/Silver/Amount) excluding current voucher | Calls `/api/ledger/balance?id=...&as_on=...&exclude_voucher_id=...` | Fix `Ledger::getBalance()` and `Ledger::getLedgerBook()` for live schema using `voucher_entries` + `vouchers` (`POSTED` only) |
| **Adjustment Popups** | Receipt, Payment, Adjust, Metal Receipt, Metal Paid, Gold Bhav, Silver Bhav, Transfer, Balance Adjust, Commission, Rate Book | All popups exist inside `PurchaseVoucherForm.tsx` (`PurchasePaymentModal`, `PurchaseReceiptModal`, `PurchaseMaterialEntryModal`, `PurchaseAdjustmentModals`) | Preserve all popups & persist via `transaction_adjustments` / `voucher_adjustments` without duplicate postings |
| **Ledger Posting** | Atomic double-entry (`Dr = Cr`), updates `ledgers.current_balance` | `AccountingEngine.php` targets old schema (`ledger_postings` only) | Keep `vouchers` + `voucher_entries` + `ledgers.current_balance` + `daily_transactions` + `cashbook_entries` + `daily_balances` reconciled |
| **Stock Posting** | Sale posts stock OUT, Purchase posts stock IN, Return reverses direction; Edit/Cancel reverses old movements | Live DB uses `stock_transactions` and `items.current_qty/gross/net/fine_weight` | Verify & test stock movement reversal on Edit/Cancel |
| **Cash vs Credit** | Credit invoices (`payment_mode_id = 6`, `received/paid = 0`) excluded from Cashbook & Daily Balances | Live DB `daily_balances` and `cashbook_entries` properly exclude credit invoices | Preserve this rule in all voucher postings |
| **Print / PDF / WhatsApp** | ReportBuilder print | `PurchaseVoucherForm.tsx` Preview modal (PDF / Print / WhatsApp) and `PurchaseMaterialEntryModal` (Print / PDF / WhatsApp) | Preserved unchanged |
| **Delete / Cancel** | Marks cancelled and reverses ledger, stock, cashbook & adjustments | `AccountingVoucherController::delete/cancelInvoice` failed on `v.deleted_at` | Update to use `v.status = 'CANCELLED'` and atomically reverse postings |

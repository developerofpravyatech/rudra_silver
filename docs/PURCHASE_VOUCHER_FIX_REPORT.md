# Purchase Voucher Fix Report

**Date:** 2026-12-22  
**Route:** `/accounting-vouchers/purchase` & `/accounting-vouchers`

## 1. Original JWERP Behavior
- Purchase voucher (`voucher_type = 'PURCHASE'`) loads eligible Purchase Party ledgers (`Sundry Creditors`, `Karigar`), fetches party previous balance (`DR`/`CR` and fine metal weight) and ledger book, computes `Total Pur`, `Return`, `ADD`, `LESS`, `ROUND OFF`, `Bill Total`, `Adjustments`, and `Net Balance = Previous Balance + Bill Total + Adjustments`.
- Supports multiple item rows, Manual Less popup, Payment/Receipt/Material/Bhav/Transfer/Balance Adjust/Commission/Final Amount popups, Preview/PDF/Print/WhatsApp, Save, Edit, and Cancel/Delete with full posting reversal.

## 2. Existing New ERP Behavior & Identified Problems
- `GET /api/ledger/dropdown?purpose=purchase`, `GET /api/ledger/balance`, `GET /api/ledger/book`, `GET /api/v1/items`, and `/api/accounting-vouchers/*` returned HTTP `500` against the live `rudra_silver` JWERP database due to column mismatches (`ledgers.ledger_code` vs `code`, `ledgers.ledger_name` vs `name`, `ledgers.group_id` vs `account_group_id`, `items.code`/`name` vs `item_code`/`item_name`, `vouchers.voucher_no`/`deleted_at` vs `voucher_number`/`status`).
- `PurchaseVoucherForm` had `Total Pur` mapped to fine weight instead of net weight, and `Payment Entry` hid the `Account` dropdown when `!isSale`.

## 3. Code Changes
- **[Ledger.php](file:///d:/xampp/htdocs/rudra-silver/backend/models/Ledger.php):** Added `usesJwerpLedgerSchema()` in `getById()`, `getAllForDropdown()`, `getPurchasePartiesForDropdown()`, `getBalance()`, and `getLedgerBook()` to query `ledgers`, `account_groups`, `suppliers`, `customers`, `vouchers`, and `voucher_entries`.
- **[Item.php](file:///d:/xampp/htdocs/rudra-silver/backend/models/Item.php):** Updated `paginate()` to support JWERP `items` (`item_code`, `item_name`, `metals`, `units`).
- **[AccountingVoucherController.php](file:///d:/xampp/htdocs/rudra-silver/backend/controllers/AccountingVoucherController.php):** Added JWERP schema support for `PURCHASE` create, update, view, list, delete, cancel, `nextVoucherNo`, `seriesList`, `savePurchaseItems`, `saveMaterialEntries`, and `savePaymentEntries`.
- **[PurchaseVoucherForm.tsx](file:///d:/xampp/htdocs/rudra-silver/frontend/src/components/accounting/PurchaseVoucherForm.tsx):** Preserved all existing UI & popups, fixed `Total Pur` to display Gold/Silver Net Weight, enabled `Account` dropdown in Payment Entry, and retained Manual Less & Preview (PDF/Print/WhatsApp) popups.

## 4. Test Performed & Result
- `GET /api/ledger/dropdown?purpose=purchase`, `GET /api/ledger/balance?id=18`, `GET /api/ledger/book?id=15`, `GET /api/v1/items?limit=5`: all returned HTTP `200`.
- `POST /api/accounting-vouchers` (`PURCHASE`, `₹4,500.00` with items & adjustments): HTTP `200`, Trial Balance shifted from `₹926,067.68` to `₹930,567.68` (`DR = CR`).
- `PUT /api/accounting-vouchers/{id}` (`₹5,000.00`): HTTP `200`, Trial Balance updated to `₹931,067.68` (`DR = CR`) without duplicate postings.
- `DELETE /api/accounting-vouchers/{id}`: HTTP `200`, Trial Balance restored to `₹926,067.68` (`DR = CR`).
- **Remaining Issues:** None.
